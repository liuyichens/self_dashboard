import { handleNews } from '../lib/news-core.mjs'

export default async function handler(_req, res) {
  try {
    const data = await handleNews()
    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600')
    res.end(JSON.stringify(data))
  } catch (e) {
    res.statusCode = 502
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ error: e?.message || '获取资讯失败' }))
  }
}
