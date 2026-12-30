import { computed, ref } from 'vue'
import type { Article, NewsCategory, NewsCategoryValue, NewsItem } from '../types'
import { pad2 } from '../utils/date'

const news = ref<NewsItem[]>([])
const newsLoading = ref(false)
const newsError = ref('')
const newsFilter = ref<NewsCategory>('all')
const newsUpdatedAt = ref<Date | null>(null)
const newsSources = ref<string[]>([])

// In-page reader
const readerOpen = ref(false)
const readerLoading = ref(false)
const readerError = ref('')
const readerArticle = ref<Article | null>(null)
const readerFallback = ref<NewsItem | null>(null)

function hoursAgo(tsSec: number): string {
  const diff = Date.now() / 1000 - tsSec
  const h = Math.floor(diff / 3600)
  if (h < 1) {
    const m = Math.max(1, Math.floor(diff / 60))
    return `${m} 分钟前`
  }
  if (h < 24) return `${h} 小时前`
  const d = Math.floor(h / 24)
  return `${d} 天前`
}

async function loadNews(): Promise<void> {
  newsLoading.value = true
  newsError.value = ''
  try {
    const res = await fetch('/api/news')
    const data = await res.json()
    if (!res.ok) throw new Error(data?.error || '获取资讯失败')
    const items = Array.isArray(data.items) ? (data.items as NewsItem[]) : []
    if (items.length === 0) {
      newsError.value = '最近 48 小时内暂无匹配的科技资讯，稍后再试。'
    }
    news.value = items
    newsSources.value = Array.isArray(data.sources) ? data.sources : []
    newsUpdatedAt.value = data.updatedAt ? new Date(data.updatedAt) : new Date()
  } catch {
    newsError.value = '暂时无法获取资讯，请检查网络后重试。'
  } finally {
    newsLoading.value = false
  }
}

async function openArticle(item: NewsItem): Promise<void> {
  readerOpen.value = true
  readerFallback.value = item
  readerArticle.value = null
  readerError.value = ''
  readerLoading.value = true
  try {
    const res = await fetch(`/api/article?url=${encodeURIComponent(item.url)}`)
    const data = await res.json()
    if (!res.ok) throw new Error(data?.error || '暂时无法读取正文')
    readerArticle.value = data as Article
  } catch (e: unknown) {
    const err = e as { message?: string }
    readerError.value = err?.message || '暂时无法读取正文，可稍后重试。'
  } finally {
    readerLoading.value = false
  }
}

function closeReader(): void {
  readerOpen.value = false
  readerArticle.value = null
  readerFallback.value = null
  readerError.value = ''
}

const filteredNews = computed(() => {
  if (newsFilter.value === 'all') return news.value
  return news.value.filter((n) => n.category === newsFilter.value)
})

const newsCounts = computed(() => ({
  all: news.value.length,
  ai: news.value.filter((n) => n.category === 'ai').length,
  dev: news.value.filter((n) => n.category === 'dev').length,
  oss: news.value.filter((n) => n.category === 'oss').length,
  tech: news.value.filter((n) => n.category === 'tech').length,
}))

const newsUpdatedLabel = computed(() => {
  if (!newsUpdatedAt.value) return ''
  const d = newsUpdatedAt.value
  return `更新于 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
})

const BOOKMARKS_KEY = 'dashboard.bookmarks.v1'
const bookmarks = ref<NewsItem[]>([])
try {
  const raw = localStorage.getItem(BOOKMARKS_KEY)
  if (raw) {
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) bookmarks.value = parsed as NewsItem[]
  }
} catch {
  /* ignore */
}

function saveBookmarks(): void {
  try {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks.value))
  } catch {
    /* ignore */
  }
}

function isBookmarked(url: string | undefined): boolean {
  if (!url) return false
  return bookmarks.value.some((b) => b.url === url)
}

function toggleBookmark(item: NewsItem | null | undefined): boolean {
  if (!item?.url) return false
  const idx = bookmarks.value.findIndex((b) => b.url === item.url)
  if (idx >= 0) {
    bookmarks.value = bookmarks.value.filter((_, i) => i !== idx)
    saveBookmarks()
    return false
  }
  bookmarks.value = [item, ...bookmarks.value].slice(0, 100)
  saveBookmarks()
  return true
}

function categoryLabel(c: NewsCategoryValue): string {
  const map = { ai: 'AI', dev: '开发', oss: '开源', tech: '科技' } as const
  return map[c]
}

export function useNews() {
  return {
    news,
    newsLoading,
    newsError,
    newsFilter,
    newsSources,
    newsUpdatedAt,
    filteredNews,
    newsCounts,
    newsUpdatedLabel,
    bookmarks,
    isBookmarked,
    toggleBookmark,
    loadNews,
    openArticle,
    closeReader,
    readerOpen,
    readerLoading,
    readerError,
    readerArticle,
    readerFallback,
    hoursAgo,
    categoryLabel,
  }
}
