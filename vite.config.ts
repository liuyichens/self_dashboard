import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
// @ts-ignore -- plain ESM module shared with Vercel Functions
import { handleArticle, handleNews, handleWeeklyNews } from './lib/news-core.mjs'

function devApiPlugin(): Plugin {
  const middleware = async (req: any, res: any, next: any) => {
    if (!req.url?.startsWith('/api/')) return next()
    const url = new URL(req.url, 'http://localhost')
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    try {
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
