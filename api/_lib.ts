import { JSDOM } from 'jsdom'
import { Readability } from '@mozilla/readability'

export type NewsItem = {
  id: string
  title: string
  url: string
  source: string
  sourceLabel: string
  summary: string
  points: number
  publishedAt: number
  category: 'ai' | 'dev' | 'tech'
}

export type ArticleResult = {
  title: string
  byline: string
  siteName: string
  url: string
  content: string
  textContent: string
}

const FEED_SOURCES = [
  { name: 'IT之家', url: 'https://www.ithome.com/rss/' },
  { name: 'InfoQ', url: 'https://www.infoq.cn/feed' },
  { name: '少数派', url: 'https://sspai.com/feed' },
  { name: 'OSCHINA', url: 'https://www.oschina.net/news/rss' },
  { name: '奇客Solidot', url: 'https://www.solidot.org/index.rss' },
]

const ALLOWED_HOSTS = new Set([
  'www.ithome.com',
  'www.infoq.cn',
  'sspai.com',
  'www.oschina.net',
  'www.solidot.org',
  '36kr.com',
  'www.36kr.com',
])

const NEWS_WINDOW_HOURS = 48
const CACHE_TTL_MS = 5 * 60 * 1000

const cache = new Map<string, { at: number; data: any }>()

function getCached<T>(key: string): T | null {
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.data as T
  return null
}
function setCached(key: string, data: any) {
  if (cache.size > 500) cache.clear()
  cache.set(key, { at: Date.now(), data })
}

function decodeEntities(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
}

function stripHtml(html: string): string {
  return decodeEntities(String(html || ''))
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function tagContent(block: string, name: string): string {
  const re = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i')
  const m = block.match(re)
  return m ? decodeEntities(m[1]) : ''
}

function parseDateToTs(value: any): number {
  if (!value) return 0
  if (typeof value === 'number') return value > 1e12 ? Math.floor(value / 1000) : Math.floor(value)
  const s = String(value).trim()
  if (!s) return 0
  const normalized = s.includes(' ') && !s.includes('T') ? s.replace(' ', 'T') + '+08:00' : s
  const t = Date.parse(normalized)
  if (!Number.isNaN(t)) return Math.floor(t / 1000)
  const t2 = Date.parse(s)
  if (!Number.isNaN(t2)) return Math.floor(t2 / 1000)
  return 0
}

function categorize(title: string): 'ai' | 'dev' | 'tech' {
  const t = title.toLowerCase()
  const aiKw = [
    'ai', 'llm', 'gpt', 'claude', 'gemini', 'openai', 'anthropic', 'deepseek', 'qwen', '混元', '智谱',
    '大模型', '模型', '智能体', '机器学习', '深度学习', 'aigc', '生成式', 'copilot', 'chatgpt',
    'rag', 'transformer', '算力', '具身', '文生', '多模态', '推理模型', 'sora', 'midjourney',
  ]
  const devKw = [
    '代码', '编程', '开发', '程序员', '开源', 'github', 'git', 'api', '框架', '前端', '后端',
    '全栈', '数据库', 'sql', 'linux', '架构', 'bug', '调试', '编译', 'rust', 'python',
    'javascript', 'typescript', 'react', 'vue', 'node', 'java', 'golang', 'go语言', '云原生',
    'docker', 'k8s', 'kubernetes', '运维', '测试', '工程', 'sdk', 'ide', '插件', '版本', '仓库',
    '低代码', '软件更新', '发布', '编译器', '内核',
  ]
  const aiHit = aiKw.some((k) => t.includes(k))
  const devHit = devKw.some((k) => t.includes(k))
  if (aiHit) return 'ai'
  if (devHit) return 'dev'
  return 'tech'
}

function isRelevant(title: string, source: string): boolean {
  if (['InfoQ', 'OSCHINA', '奇客Solidot'].includes(source)) return true
  const t = title.toLowerCase()
  const kw = [
    'ai', 'llm', 'gpt', 'claude', 'gemini', 'openai', 'anthropic', 'agent', '模型', '大模型', '智能',
    '机器学习', '深度学习', 'aigc', '算力', '芯片', '机器人', '代码', '编程', '开发', '程序', '开源',
    'github', 'api', '框架', '前端', '后端', '数据库', '架构', '工程', '软件', '系统', '应用', 'app',
    '科技', '互联网', '云', '安全', '网络', '数据', '半导体', '苹果', '华为', '小米', '微软', '谷歌',
    '阿里', '腾讯', '百度', '字节', '手机', '电脑', '操作系统', '浏览器', '服务器', '算法',
    '自动驾驶', '数码', '鸿蒙', '安卓', 'ios', 'windows', 'mac', '显卡', 'gpu', '英伟达', '特斯拉',
  ]
  return kw.some((k) => t.includes(k))
}

async function fetchFeed(src: { name: string; url: string }, cutoff: number): Promise<NewsItem[]> {
  const res = await fetch(src.url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; SelfDashboard/1.0)',
      'Accept': 'application/rss+xml, application/xml, text/xml, */*',
    },
    signal: AbortSignal.timeout(12000),
  })
  if (!res.ok) throw new Error(`feed ${src.name} failed: ${res.status}`)
  const xml = await res.text()
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || []
  const out: NewsItem[] = []
  for (const block of blocks) {
    const title = tagContent(block, 'title').trim()
    let link = tagContent(block, 'link').trim()
    if (!link) {
      const href = block.match(/<link[^>]*href=["']([^"']+)["']/i)
      link = href ? decodeEntities(href[1]) : ''
    }
    if (!title || !link) continue
    const nowSec = Math.floor(Date.now() / 1000)
    let publishedAt = parseDateToTs(tagContent(block, 'pubDate') || tagContent(block, 'dc:date'))
    // Some Chinese feeds mark +0800 time as GMT; shift back 8h when clearly in the future
    if (publishedAt > nowSec + 3600 && publishedAt <= nowSec + 12 * 3600) {
      publishedAt -= 8 * 3600
    }
    if (publishedAt && (publishedAt < cutoff || publishedAt > nowSec + 3600)) continue
    if (!isRelevant(title, src.name)) continue
    const desc = tagContent(block, 'description') || tagContent(block, 'content:encoded')
    const summary = desc ? stripHtml(desc).slice(0, 240) : ''
    out.push({
      id: `${src.name}-${publishedAt}-${title.slice(0, 30)}`,
      title,
      url: link,
      source: src.name,
      sourceLabel: src.name,
      summary,
      points: 0,
      publishedAt: publishedAt || Math.floor(Date.now() / 1000),
      category: categorize(title),
    })
  }
  return out
}

export async function handleNews() {
  const cached = getCached<{ items: NewsItem[]; updatedAt: number; sources: string[] }>('news')
  if (cached) return cached

  const cutoff = Math.floor(Date.now() / 1000) - NEWS_WINDOW_HOURS * 3600
  const results = await Promise.allSettled(FEED_SOURCES.map((s) => fetchFeed(s, cutoff)))
  const merged: NewsItem[] = []
  const seen = new Set<string>()
  const sources: string[] = []
  for (let i = 0; i < results.length; i++) {
    const r = results[i]
    if (r.status !== 'fulfilled') continue
    sources.push(FEED_SOURCES[i].name)
    for (const item of r.value) {
      const key = item.title.toLowerCase().replace(/[\s\p{P}]+/gu, '').slice(0, 60)
      if (!key || seen.has(key)) continue
      seen.add(key)
      merged.push(item)
    }
  }
  merged.sort((a, b) => b.publishedAt - a.publishedAt)
  // Balance sources so one high-frequency site doesn't crowd out the rest
  const picked: NewsItem[] = []
  const used = new Set<string>()
  const PER_SOURCE = 8
  const perSourceCount = new Map<string, number>()
  for (const item of merged) {
    const c = perSourceCount.get(item.sourceLabel) || 0
    if (c < PER_SOURCE) {
      picked.push(item)
      used.add(item.id)
      perSourceCount.set(item.sourceLabel, c + 1)
    }
  }
  picked.sort((a, b) => b.publishedAt - a.publishedAt)
  for (const item of merged) {
    if (picked.length >= 30) break
    if (!used.has(item.id)) picked.push(item)
  }
  picked.sort((a, b) => b.publishedAt - a.publishedAt)
  const data = { items: picked.slice(0, 30), updatedAt: Date.now(), sources }
  if (sources.length > 0) setCached('news', data)
  for (const item of merged) setCached(`summary:${item.url}`, item)
  return data
}

function sanitizeContent(html: string, baseUrl: string): string {
  const dom = new JSDOM(`<div id="root">${html}</div>`)
  const document = dom.window.document
  const root = document.getElementById('root')
  if (!root) return ''
  const BLOCKED = new Set(['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'svg', 'video', 'audio', 'canvas', 'noscript', 'link', 'meta'])
  const KEEP_ATTRS = new Set(['href', 'src', 'alt', 'title', 'colspan', 'rowspan'])
  const walk = (node: any) => {
    const children = Array.from(node.childNodes || []) as any[]
    for (const child of children) {
      const tag = String(child.tagName || '').toLowerCase()
      if (BLOCKED.has(tag)) {
        child.remove()
        continue
      }
      const attrs = Array.from(child.attributes || []) as any[]
      for (const a of attrs) {
        const name = String(a.name || '').toLowerCase()
        const value = String(a.value || '')
        if (!KEEP_ATTRS.has(name)) {
          child.removeAttribute(a.name)
          continue
        }
        if (name === 'href' || name === 'src') {
          let resolved = value.trim()
          try {
            resolved = new URL(resolved, baseUrl).toString()
          } catch {
            child.removeAttribute(a.name)
            continue
          }
          if (!/^https?:\/\//i.test(resolved)) {
            child.removeAttribute(a.name)
            continue
          }
          child.setAttribute(name, resolved)
        }
        if (name === 'src') {
          child.setAttribute('referrerpolicy', 'no-referrer')
          child.setAttribute('loading', 'lazy')
        }
      }
      walk(child)
    }
  }
  walk(root)
  return root.innerHTML
}

export async function handleArticle(rawUrl: string): Promise<ArticleResult> {
  let target: URL
  try {
    target = new URL(rawUrl)
  } catch {
    throw new Error('无效的网址')
  }
  if (!['http:', 'https:'].includes(target.protocol) || !ALLOWED_HOSTS.has(target.hostname)) {
    throw new Error('暂不支持该站点的正文解析')
  }
  const key = `article:${target.toString()}`
  const cached = getCached<ArticleResult>(key)
  if (cached) return cached

  const res = await fetch(target.toString(), {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'zh-CN,zh;q=0.9',
    },
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) throw new Error(`源站返回 ${res.status}，暂时无法读取正文`)
  const html = await res.text()
  const dom = new JSDOM(html)
  const document = dom.window.document
  const reader = new Readability(document as any)
  const parsed = reader.parse()
  if (!parsed || !parsed.content) {
    const fallback = getCached<NewsItem>(`summary:${target.toString()}`)
    if (fallback && fallback.summary) {
      const escaped = fallback.summary
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
      const result: ArticleResult = {
        title: fallback.title,
        byline: '',
        siteName: fallback.sourceLabel,
        url: target.toString(),
        content: `<p>${escaped}</p><p style="color:#8a918c;font-size:13px">（该站点正文暂不可完整解析，以上为资讯摘要）</p>`,
        textContent: fallback.summary,
      }
      setCached(key, result)
      return result
    }
    throw new Error('未能提取到正文内容')
  }
  const result: ArticleResult = {
    title: String(parsed.title || document.title || '').trim(),
    byline: String(parsed.byline || '').trim(),
    siteName: String(parsed.siteName || target.hostname).trim(),
    url: target.toString(),
    content: sanitizeContent(parsed.content, target.toString()),
    textContent: String(parsed.textContent || '').trim(),
  }
  setCached(key, result)
  return result
}
