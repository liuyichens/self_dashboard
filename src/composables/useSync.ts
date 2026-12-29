import { computed, ref } from 'vue'
import { loadJSON, saveJSON, STORAGE_KEYS } from '../utils/storage'
import { useNotes } from './useNotes'

/** 参与同步的本地数据键（主题、同步码不参与同步） */
const SYNC_DATA_KEYS = [
  STORAGE_KEYS.todos,
  STORAGE_KEYS.todoArchive,
  STORAGE_KEYS.links,
  STORAGE_KEYS.notes,
  STORAGE_KEYS.pet,
]

const CODE_KEY = 'dashboard.sync.code.v1'
const META_KEY = 'dashboard.sync.meta.v1'
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export type SyncStatus = 'off' | 'idle' | 'syncing' | 'synced' | 'error'

interface SyncMeta {
  lastRemoteUpdatedAt?: number
  lastSyncedAt?: number | null
  snapshotHash?: string
}

interface SyncPayload {
  version?: number
  updatedAt: number
  data: Record<string, string>
}

const { flushNotes } = useNotes()

function normalizeCode(input: string): string {
  return String(input || '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
}

function formatCode(raw: string): string {
  return normalizeCode(raw)
    .replace(/(.{4})/g, '$1-')
    .replace(/-$/, '')
}

function generateCode(): string {
  const bytes = new Uint8Array(20)
  crypto.getRandomValues(bytes)
  let raw = ''
  for (const b of bytes) raw += ALPHABET[b % ALPHABET.length]
  return formatCode(raw)
}

/** 轻量非加密哈希，足以判断本地快照是否变化 */
function hashText(text: string): string {
  let h = 5381
  for (let i = 0; i < text.length; i += 1) {
    h = ((h << 5) + h + text.charCodeAt(i)) | 0
  }
  return `${text.length}:${(h >>> 0).toString(36)}`
}

function snapshotData(withFlush = false): Record<string, string> {
  if (withFlush) flushNotes()
  const data: Record<string, string> = {}
  for (const key of SYNC_DATA_KEYS) {
    const raw = localStorage.getItem(key)
    if (raw === null) continue
    try {
      JSON.parse(raw)
      data[key] = raw
    } catch {
      /* 跳过损坏数据 */
    }
  }
  return data
}

function hashOfData(data: Record<string, string | undefined>): string {
  const ordered = SYNC_DATA_KEYS.map((key) => [key, data[key] ?? null])
  return hashText(JSON.stringify(ordered))
}

function loadMeta(): SyncMeta {
  const raw = loadJSON<SyncMeta>(META_KEY, {})
  return raw && typeof raw === 'object' ? raw : {}
}

function saveMeta(meta: SyncMeta): void {
  saveJSON(META_KEY, meta)
}

const initialCode = normalizeCode(loadJSON<string>(CODE_KEY, ''))
const code = ref(initialCode)
const meta = loadMeta()
const status = ref<SyncStatus>(initialCode ? 'idle' : 'off')
const message = ref('')
const lastSyncedAt = ref<number | null>(
  typeof meta.lastSyncedAt === 'number' ? meta.lastSyncedAt : null,
)
const dialogOpen = ref(false)
const busy = ref(false)

const connected = computed(() => code.value.length > 0)
const codeDisplay = computed(() => (code.value ? formatCode(code.value) : ''))
const statusLabel = computed(() => {
  switch (status.value) {
    case 'off':
      return '未开启同步'
    case 'syncing':
      return '同步中…'
    case 'synced':
      return '已同步'
    case 'error':
      return '同步失败'
    default:
      return connected.value ? '已连接' : '未开启同步'
  }
})

interface SyncError extends Error {
  status?: number
}

async function parseResponse(res: Response): Promise<any> {
  const json = await res.json().catch(() => null)
  if (!res.ok) {
    const err = new Error(json?.message || `请求失败（${res.status}）`) as SyncError
    err.status = res.status
    throw err
  }
  return json
}

async function apiPull(syncCode: string): Promise<{ exists: boolean; payload?: SyncPayload }> {
  const res = await fetch(`/api/sync?code=${encodeURIComponent(syncCode)}`, {
    cache: 'no-store',
  })
  return parseResponse(res)
}

async function apiPush(syncCode: string, payload: SyncPayload): Promise<void> {
  const res = await fetch('/api/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: syncCode, payload }),
  })
  await parseResponse(res)
}

function applyRemotePayload(payload: SyncPayload): void {
  const remoteData = payload?.data && typeof payload.data === 'object' ? payload.data : {}
  for (const key of SYNC_DATA_KEYS) {
    const value = remoteData[key]
    if (typeof value !== 'string') continue
    try {
      JSON.parse(value)
      localStorage.setItem(key, value)
    } catch {
      /* 跳过非法字段 */
    }
  }
  // 以合并后的真实本地数据计算快照哈希，避免刷新后重复拉取
  const applied: Record<string, string> = {}
  for (const key of SYNC_DATA_KEYS) {
    const raw = localStorage.getItem(key)
    if (raw !== null) applied[key] = raw
  }
  meta.lastRemoteUpdatedAt = payload.updatedAt
  meta.lastSyncedAt = Date.now()
  meta.snapshotHash = hashOfData(applied)
  saveMeta(meta)
  lastSyncedAt.value = meta.lastSyncedAt
}

function applyRemoteAndReload(payload: SyncPayload): void {
  applyRemotePayload(payload)
  window.setTimeout(() => window.location.reload(), 150)
}

async function pushNow(options: { silent?: boolean } = {}): Promise<boolean> {
  if (!code.value) return false
  if (!options.silent) busy.value = true
  status.value = 'syncing'
  const data = snapshotData(true)
  const payload: SyncPayload = { version: 1, updatedAt: Date.now(), data }
  try {
    await apiPush(code.value, payload)
    meta.lastRemoteUpdatedAt = payload.updatedAt
    meta.lastSyncedAt = Date.now()
    meta.snapshotHash = hashOfData(data)
    saveMeta(meta)
    lastSyncedAt.value = meta.lastSyncedAt
    lastObservedHash = meta.snapshotHash
    status.value = 'synced'
    message.value = options.silent ? '' : '已把本机数据推送到云端'
    return true
  } catch (e: any) {
    status.value = 'error'
    message.value = e?.message || '同步失败'
    return false
  } finally {
    if (!options.silent) busy.value = false
  }
}

async function pullNow(options: { silent?: boolean; skipConfirm?: boolean } = {}): Promise<boolean> {
  if (!code.value) return false
  if (!options.skipConfirm && !options.silent) {
    if (!window.confirm('从云端拉取会覆盖当前浏览器里的待办、便签、快捷入口与归档，确定继续吗？')) {
      return false
    }
  }
  if (!options.silent) busy.value = true
  status.value = 'syncing'
  try {
    const json = await apiPull(code.value)
    if (!json.exists || !json.payload) {
      status.value = 'idle'
      message.value = '云端还没有数据，正在上传本机数据…'
      const pushed = await pushNow({ silent: true })
      if (pushed && !options.silent) message.value = '云端暂无数据，已上传本机数据'
      return pushed
    }
    applyRemoteAndReload(json.payload)
    message.value = '已从云端同步，正在刷新…'
    status.value = 'synced'
    return true
  } catch (e: any) {
    status.value = 'error'
    message.value = e?.message || '拉取失败'
    return false
  } finally {
    if (!options.silent) busy.value = false
  }
}

async function connectWithCode(input: string): Promise<boolean> {
  const normalized = normalizeCode(input)
  if (normalized.length < 16 || normalized.length > 32) {
    status.value = 'error'
    message.value = '同步码格式无效：应为 16–32 位字母数字'
    return false
  }
  busy.value = true
  status.value = 'syncing'
  message.value = ''
  try {
    const json = await apiPull(normalized)
    if (json.exists && json.payload) {
      if (
        !window.confirm(
          '该同步码云端已有数据，连接后将用云端数据覆盖当前浏览器里的待办、便签、快捷入口与归档，确定继续吗？',
        )
      ) {
        status.value = 'idle'
        return false
      }
      code.value = normalized
      saveJSON(CODE_KEY, normalized)
      applyRemotePayload(json.payload)
      status.value = 'synced'
      message.value = '已连接并从云端同步，正在刷新…'
      window.setTimeout(() => window.location.reload(), 250)
      return true
    }
    // 云端尚无数据：连接并上传本机数据
    code.value = normalized
    saveJSON(CODE_KEY, normalized)
    meta.lastRemoteUpdatedAt = 0
    meta.snapshotHash = ''
    saveMeta(meta)
    const pushed = await pushNow({ silent: true })
    if (pushed) {
      status.value = 'synced'
      message.value = '已连接同步码并上传本机数据'
    }
    return pushed
  } catch (e: any) {
    status.value = 'error'
    message.value = e?.message || '连接失败'
    return false
  } finally {
    busy.value = false
  }
}

async function generateAndConnect(): Promise<boolean> {
  const newCode = generateCode()
  busy.value = true
  status.value = 'syncing'
  try {
    code.value = normalizeCode(newCode)
    saveJSON(CODE_KEY, code.value)
    meta.lastRemoteUpdatedAt = 0
    meta.snapshotHash = ''
    saveMeta(meta)
    const pushed = await pushNow({ silent: true })
    if (pushed) {
      status.value = 'synced'
      message.value = '已生成同步码并开启同步，请妥善保存同步码'
    }
    return pushed
  } catch (e: any) {
    status.value = 'error'
    message.value = e?.message || '生成同步码失败'
    return false
  } finally {
    busy.value = false
  }
}

function disconnectSync(): void {
  code.value = ''
  localStorage.removeItem(CODE_KEY)
  localStorage.removeItem(META_KEY)
  meta.lastRemoteUpdatedAt = 0
  meta.snapshotHash = ''
  meta.lastSyncedAt = null
  lastSyncedAt.value = null
  lastObservedHash = ''
  status.value = 'off'
  message.value = '已断开同步（云端数据仍保留）'
}

/** 手动检查云端是否有更新：本地无未推送改动时自动拉取，否则推送本机 */
async function checkRemote(): Promise<void> {
  if (!code.value || busy.value || remoteChecking) return
  remoteChecking = true
  try {
    const json = await apiPull(code.value)
    if (!json.exists || !json.payload) return
    const remoteUpdated = json.payload.updatedAt || 0
    if (remoteUpdated <= (meta.lastRemoteUpdatedAt || 0)) return
    const remoteHash = hashOfData(json.payload.data || {})
    const localHash = hashOfData(snapshotData())
    if (remoteHash === localHash) {
      meta.lastRemoteUpdatedAt = remoteUpdated
      meta.lastSyncedAt = Date.now()
      meta.snapshotHash = localHash
      saveMeta(meta)
      lastSyncedAt.value = meta.lastSyncedAt
      status.value = 'synced'
      return
    }
    if (localHash === meta.snapshotHash) {
      applyRemoteAndReload(json.payload)
    } else {
      // 两端都有改动：本机优先，推送覆盖云端
      await pushNow({ silent: true })
    }
  } catch {
    /* 自动轮询失败保持安静，不打扰用户 */
  } finally {
    remoteChecking = false
  }
}

let engineStarted = false
let lastObservedHash = ''
let pushTimer: number | undefined
let remoteChecking = false
let lastFocusCheck = 0

function schedulePush(): void {
  if (pushTimer) window.clearTimeout(pushTimer)
  pushTimer = window.setTimeout(() => {
    pushTimer = undefined
    if (code.value) void pushNow({ silent: true })
  }, 800)
}

function startEngine(): void {
  if (engineStarted || typeof window === 'undefined') return
  engineStarted = true
  lastObservedHash = code.value ? hashOfData(snapshotData()) : ''

  window.setInterval(() => {
    if (!code.value) return
    const currentHash = hashOfData(snapshotData())
    if (currentHash !== lastObservedHash) {
      lastObservedHash = currentHash
      schedulePush()
    }
  }, 1200)

  window.setInterval(() => {
    if (!code.value) return
    if (document.visibilityState === 'hidden') return
    void checkRemote()
  }, 30000)

  window.addEventListener('focus', () => {
    if (!code.value) return
    const now = Date.now()
    if (now - lastFocusCheck < 8000) return
    lastFocusCheck = now
    void checkRemote()
  })
  window.addEventListener('online', () => {
    if (code.value) void checkRemote()
  })

  if (code.value) {
    // 启动时稍等各 composable 初始化完成，再对齐云端
    window.setTimeout(async () => {
      if (!code.value) return
      try {
        const json = await apiPull(code.value)
        if (!json.exists || !json.payload) {
          await pushNow({ silent: true })
          return
        }
        const remoteHash = hashOfData(json.payload.data || {})
        const localHash = hashOfData(snapshotData())
        if (remoteHash === localHash) {
          meta.lastRemoteUpdatedAt = json.payload.updatedAt
          meta.lastSyncedAt = Date.now()
          meta.snapshotHash = localHash
          saveMeta(meta)
          lastSyncedAt.value = meta.lastSyncedAt
          lastObservedHash = localHash
          status.value = 'synced'
          return
        }
        if (meta.snapshotHash === localHash) {
          applyRemoteAndReload(json.payload)
        } else {
          await pushNow({ silent: true })
        }
      } catch (e: any) {
        status.value = 'error'
        message.value = e?.message || '同步失败'
      }
    }, 600)
  }
}

function openSyncDialog(): void {
  dialogOpen.value = true
  startEngine()
}

function closeSyncDialog(): void {
  dialogOpen.value = false
}

export function useSync() {
  startEngine()
  return {
    code,
    codeDisplay,
    connected,
    status,
    statusLabel,
    message,
    lastSyncedAt,
    dialogOpen,
    busy,
    openSyncDialog,
    closeSyncDialog,
    connectWithCode,
    generateAndConnect,
    pushNow,
    pullNow,
    disconnectSync,
    normalizeCode,
  }
}
