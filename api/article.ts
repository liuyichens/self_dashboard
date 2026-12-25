import { handleArticle } from './_lib'

export default async function handler(req: any, res: any) {
  try {
    const url = new URL(req.url || '', 'http://localhost')
    const target = url.searchParams.get('url') || ''
    if (!target) {
      res.statusCode = 400
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify({ error: '缺少 url 参数' }))
      return
    }
    const data = await handleArticle(target)
    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=1800')
    res.end(JSON.stringify(data))
  } catch (e: any) {
    res.statusCode = 400
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ error: e?.message || '读取正文失败' }))
  }
}
