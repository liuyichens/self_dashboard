import { computed, ref } from 'vue'
import type { NewsCategory, NewsItem } from '../types'
import { pad2 } from '../utils/date'

export interface WeeklyRange {
  start: number
  end: number
  label: string
}

const weeklyNews = ref<NewsItem[]>([])
const weeklyLoading = ref(false)
const weeklyError = ref('')
const weeklyFilter = ref<NewsCategory>('all')
const weeklyUpdatedAt = ref<Date | null>(null)
const weeklySources = ref<string[]>([])
const weeklyRange = ref<WeeklyRange | null>(null)

async function loadWeeklyNews(): Promise<void> {
  weeklyLoading.value = true
  weeklyError.value = ''
  try {
    const res = await fetch('/api/weekly-news')
    const data = await res.json()
    if (!res.ok) throw new Error(data?.error || '获取上周资讯失败')
    const items = Array.isArray(data.items) ? (data.items as NewsItem[]) : []
    if (items.length === 0) {
      weeklyError.value = '上周暂无匹配的资讯，稍后再试。'
    }
    weeklyNews.value = items
    weeklySources.value = Array.isArray(data.sources) ? data.sources : []
    weeklyRange.value = data.range && typeof data.range.label === 'string' ? data.range : null
    weeklyUpdatedAt.value = data.updatedAt ? new Date(data.updatedAt) : new Date()
  } catch {
    weeklyError.value = '暂时无法获取上周资讯，请检查网络后重试。'
  } finally {
    weeklyLoading.value = false
  }
}

const filteredWeekly = computed(() => {
  if (weeklyFilter.value === 'all') return weeklyNews.value
  return weeklyNews.value.filter((n) => n.category === weeklyFilter.value)
})

const weeklyCounts = computed(() => ({
  all: weeklyNews.value.length,
  ai: weeklyNews.value.filter((n) => n.category === 'ai').length,
  dev: weeklyNews.value.filter((n) => n.category === 'dev').length,
  oss: weeklyNews.value.filter((n) => n.category === 'oss').length,
  tech: weeklyNews.value.filter((n) => n.category === 'tech').length,
}))

const weeklyUpdatedLabel = computed(() => {
  if (!weeklyUpdatedAt.value) return ''
  const d = weeklyUpdatedAt.value
  return `更新于 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
})

/** 按北京时间显示上周资讯的月日 */
function monthDay(tsSec: number): string {
  const d = new Date((tsSec + 8 * 60 * 60) * 1000)
  return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`
}

export function useWeeklyNews() {
  return {
    weeklyNews,
    weeklyLoading,
    weeklyError,
    weeklyFilter,
    weeklySources,
    weeklyRange,
    weeklyUpdatedAt,
    filteredWeekly,
    weeklyCounts,
    weeklyUpdatedLabel,
    loadWeeklyNews,
    monthDay,
  }
}
