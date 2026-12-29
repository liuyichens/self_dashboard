import https from 'node:https'
import { HttpsProxyAgent } from 'https-proxy-agent'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
// @ts-ignore -- plain ESM modules shared with Vercel Functions
import { handleArticle, handleNews, handleWeeklyNews } from './lib/news-core.mjs'

const SYNC_REMOTE_BASE = (process.env.SYNC_REMOTE_BASE || 'https://selfdashboard.vercel.app').replace(/\/$/, '')

async function readRawBody(req: any): Promise<Buffer | undefined> {
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
  }
  return chunks.length ? Buffer.concat(chunks) : undefined
}

/**
 * 本地开发 / 预览的同步接口直接代理到线上，保证 localhost 与线上共用同一份云端同步数据。
 * 可通过环境变量 SYNC_REMOTE_BASE 覆盖目标地址。
 */
async function proxySync(req: any, res: any, url: URL): Promise<void> {
  const method = (req.method || 'GET').toUpperCase()
  const body = method === 'GET' || method === 'HEAD' ? undefined : await readRawBody(req)
  const target = new URL(`${SYNC_REMOTE_BASE}/api/sync${url.search}`)
  const proxyUrl =
    process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy
  const agent = proxyUrl ? new HttpsProxyAgent(proxyUrl) : undefined

  await new Promise<void>((resolve, reject) => {
    const upstream = https.request(
      target,
      {
        method,
        agent,
        headers: {
          'Content-Type': req.headers['content-type'] || 'application/json',
          ...(body ? { 'Content-Length': body.length } : {}),
        },
      },
      (resp) => {
        res.statusCode = resp.statusCode || 502
        res.setHeader('Content-Type', resp.headers['content-type'] || 'application/json; charset=utf-8')
        res.setHeader('Cache-Control', 'no-store')
        resp.pipe(res)
        resp.on('end', resolve)
        resp.on('error', reject)
      },
    )
    upstream.on('error', reject)
    if (body) upstream.write(body)
    upstream.end()
  })
}

function devApiPlugin(): Plugin {
  const middleware = async (req: any, res: any, next: any) => {
    if (!req.url?.startsWith('/api/')) return next()
    const url = new URL(req.url, 'http://localhost')
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    try {
      if (url.pathname === '/api/sync') {
        try {
          await proxySync(req, res, url)
        } catch (e: any) {
          res.statusCode = 502
          res.end(JSON.stringify({ error: 'sync_proxy_failed', message: `无法连接线上同步服务：${e?.message || '网络错误'}` }))
        }
        return
      }
      if (url.pathname === '/api/news') {
        const data = await handleNews()
        res.statusCode = 200
        res.end(JSON.stringify(data))
        return
      }
      if (url.pathname === '/api/weekly-news') {
        const data = await handleWeeklyNews()
        res.statusCode = 200
        res.end(JSON.stringify(data))
        return
      }
      if (url.pathname === '/api/article') {
        const target = url.searchParams.get('url') || ''
        if (!target) {
          res.statusCode = 400
          res.end(JSON.stringify({ error: '缺少 url 参数' }))
          return
        }
        const data = await handleArticle(target)
        res.statusCode = 200
        res.end(JSON.stringify(data))
        return
      }
      res.statusCode = 404
      res.end(JSON.stringify({ error: 'Not found' }))
    } catch (e: any) {
      res.statusCode = 400
      res.end(JSON.stringify({ error: e?.message || '请求失败' }))
    }
  }

  return {
    name: 'dashboard-dev-api',
    configureServer(server) {
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware)
    },
  }
}

export default defineConfig({
  plugins: [vue(), devApiPlugin()],
  server: {
    port: 24678,
    strictPort: false,
  },
  preview: {
    port: 24679,
    strictPort: false,
  },
})
