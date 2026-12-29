import { ref } from 'vue'
import { dateKey } from '../utils/date'
import { BACKUP_KEY_SET } from '../utils/storage'
import { useNotes } from './useNotes'

interface BackupPayload {
  app?: string
  version?: number
  exportedAt?: string
  data?: Record<string, unknown>
}

const { flushNotes } = useNotes()

const fileInput = ref<HTMLInputElement | null>(null)
const backupMsg = ref('')
let backupTimer: number | undefined

function flashBackup(msg: string): void {
  backupMsg.value = msg
  if (backupTimer) window.clearTimeout(backupTimer)
  backupTimer = window.setTimeout(() => {
    backupMsg.value = ''
  }, 3600)
}

function pickBackupFile(): void {
  fileInput.value?.click()
}

/** Export every dashboard.* key as a downloadable JSON file. */
function exportBackup(): void {
  flushNotes()
  const data: Record<string, string> = {}
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i)
    // 同步码 / 同步元信息属于设备凭证，不写入可分享的备份文件
    if (key && key.startsWith('dashboard.') && !key.startsWith('dashboard.sync.')) {
      const value = localStorage.getItem(key)
      if (value !== null) data[key] = value
    }
  }
  const payload = { app: 'self-dashboard', version: 1, exportedAt: new Date().toISOString(), data }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `self-dashboard-backup-${dateKey()}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
  flashBackup('备份已导出')
}

function onImportFile(e: Event): void {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result)) as BackupPayload
      if (!parsed || parsed.app !== 'self-dashboard' || !parsed.data || typeof parsed.data !== 'object') {
        flashBackup('导入失败：不是有效的备份文件')
        return
      }
      const entries: [string, string][] = []
      for (const [key, value] of Object.entries(parsed.data)) {
        if (!BACKUP_KEY_SET.has(key) || typeof value !== 'string') continue
        try {
          JSON.parse(value)
        } catch {
          continue
        }
        entries.push([key, value])
      }
      if (entries.length === 0) {
        flashBackup('导入失败：备份里没有可用的数据')
        return
      }
      if (!window.confirm('导入将覆盖当前浏览器中的待办、便签、快捷入口与主题设置，确定继续吗？')) return
      for (const [key, value] of entries) localStorage.setItem(key, value)
      flashBackup('导入成功，正在刷新…')
      window.setTimeout(() => window.location.reload(), 400)
    } catch {
      flashBackup('导入失败：文件内容无法解析')
    }
  }
  reader.onerror = () => flashBackup('导入失败：无法读取文件')
  reader.readAsText(file)
}

export function useBackup() {
  return { backupMsg, fileInput, pickBackupFile, exportBackup, onImportFile }
}
