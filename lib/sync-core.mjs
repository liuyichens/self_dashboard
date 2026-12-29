import { createHash } from 'node:crypto'

/** 仅同步这些本地数据键（主题、同步码、设备信息不同步） */
export const SYNC_DATA_KEYS = [
  'dashboard.todos.v1',
  'dashboard.todoArchive.v1',
  'dashboard.links.v1',
  'dashboard.notes.v1',
  'dashboard.pet.v1',
]

const CODE_MIN = 16
const CODE_MAX = 32
const MAX_PAYLOAD_BYTES = 512 * 1024
const REDIS_PREFIX = 'dashsync_'

export class SyncConfigError extends Error {
  constructor(message = '同步服务未配置，请在 Vercel 项目里连接 Upstash Redis') {
    super(message)
    this.name = 'SyncConfigError'
  }
}

export function normalizeCode(input) {
  return String(input || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase()
}

export function isValidCode(input) {
  const code = normalizeCode(input)
  return code.length >= CODE_MIN && code.length <= CODE_MAX
}

export function storageKeyForCode(input) {
  const digest = createHash('sha256').update(normalizeCode(input)).digest('hex')
  return `${REDIS_PREFIX}${digest}`
}

/** 校验并清洗客户端提交的同步数据 */
export function sanitizePayload(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('同步数据格式无效')
  const dataIn = raw.data
  if (!dataIn || typeof dataIn !== 'object' || Array.isArray(dataIn)) {
    throw new Error('同步数据缺少 data 字段')
  }
  const data = {}
  for (const key of SYNC_DATA_KEYS) {
    const value = dataIn[key]
    if (value === undefined || value === null) continue
    if (typeof value !== 'string') throw new Error(`字段 ${key} 必须是字符串`)
    let parsed
    try {
      parsed = JSON.parse(value)
    } catch {
      throw new Error(`字段 ${key} 不是有效 JSON`)
    }
    if (parsed === undefined) continue
    data[key] = value
  }
  const payload = {
    version: 1,
    updatedAt:
      typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) && raw.updatedAt > 0
        ? Math.floor(raw.updatedAt)
        : Date.now(),
    data,
  }
  if (Buffer.byteLength(JSON.stringify(payload), 'utf8') > MAX_PAYLOAD_BYTES) {
    throw new Error('同步数据过大（超过 512KB）')
  }
  return payload
}

async function readJsonBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object') return req.body
    if (typeof req.body === 'string') return req.body ? JSON.parse(req.body) : {}
  }
  const chunks = []
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
  }
  const raw = Buffer.concat(chunks).toString('utf8')
  return raw ? JSON.parse(raw) : {}
}

function send(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

/**
 * 生成 HTTP 处理器；store 需实现 get(key) / set(key, value) / del(key)。
 */
export function createSyncHandler(store) {
  return async function handleSync(req, res) {
    try {
      const url = new URL(req.url || '/', 'http://localhost')
      const method = (req.method || 'GET').toUpperCase()

      if (method === 'GET') {
        const code = url.searchParams.get('code') || ''
        if (!isValidCode(code)) {
          send(res, 400, { error: 'invalid_code', message: '同步码格式无效（需 16–32 位字母数字）' })
          return
        }
        const payload = await store.get(storageKeyForCode(code))
        if (!payload) {
          send(res, 200, { ok: true, exists: false })
          return
        }
        send(res, 200, { ok: true, exists: true, payload })
        return
      }

      if (method === 'POST' || method === 'PUT') {
        const body = await readJsonBody(req)
        const code = body?.code || url.searchParams.get('code') || ''
        if (!isValidCode(code)) {
          send(res, 400, { error: 'invalid_code', message: '同步码格式无效（需 16–32 位字母数字）' })
          return
        }
        const payload = sanitizePayload(body?.payload)
        await store.set(storageKeyForCode(code), payload)
        send(res, 200, { ok: true, updatedAt: payload.updatedAt })
        return
      }

      if (method === 'DELETE') {
        const body = await readJsonBody(req).catch(() => ({}))
        const code = body?.code || url.searchParams.get('code') || ''
        if (!isValidCode(code)) {
          send(res, 400, { error: 'invalid_code', message: '同步码格式无效（需 16–32 位字母数字）' })
          return
        }
        await store.del(storageKeyForCode(code))
        send(res, 200, { ok: true })
        return
      }

      send(res, 405, { error: 'method_not_allowed', message: '不支持的请求方法' })
    } catch (e) {
      const message = e?.message || '同步请求失败'
      if (e instanceof SyncConfigError) {
        send(res, 503, { error: 'sync_not_configured', message })
        return
      }
      if (/格式|缺少|无效|过大|JSON/i.test(message)) {
        send(res, 400, { error: 'bad_request', message })
        return
      }
      send(res, 502, { error: 'sync_failed', message })
    }
  }
}

/** 从 Vercel KV / Upstash Redis 环境变量创建 REST 存储 */
export function createKvStoreFromEnv() {
  const baseUrl = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/$/, '')
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || ''

  function ensure() {
    if (!baseUrl || !token) throw new SyncConfigError()
  }

  async function command(path, init) {
    ensure()
    const resp = await fetch(`${baseUrl}/${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(init?.headers || {}),
      },
    })
    if (!resp.ok) {
      const text = await resp.text().catch(() => '')
      throw new Error(`KV ${resp.status}: ${text.slice(0, 120)}`)
    }
    return resp.json().catch(() => ({}))
  }

  return {
    async get(key) {
      const json = await command(`get/${encodeURIComponent(key)}`)
      const raw = json?.result
      if (!raw) return null
      if (typeof raw === 'object') return raw
      try {
        return JSON.parse(raw)
      } catch {
        return null
      }
    },
    async set(key, value) {
      await command(`set/${encodeURIComponent(key)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        body: JSON.stringify(value),
      })
    },
    async del(key) {
      await command(`del/${encodeURIComponent(key)}`, { method: 'POST' })
    },
  }
}
