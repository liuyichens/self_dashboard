export type Priority = 'high' | 'medium' | 'low'

export interface Todo {
  id: string
  text: string
  done: boolean
  createdAt: number
  priority?: Priority | null
  /** Due date as YYYY-MM-DD (local calendar day) */
  dueDate?: string | null
  /** Completion timestamp (ms) */
  doneAt?: number | null
}

export interface ArchivedTodo {
  id: string
  text: string
  priority?: Priority | null
  dueDate?: string | null
  createdAt: number
  doneAt?: number | null
  archivedAt: number
}

export type PomoPhase = 'idle' | 'focus' | 'break'

export interface QuickLink {
  id: string
  name: string
  url: string
  color: string
}

export type NewsCategory = 'all' | 'ai' | 'dev' | 'tech'
export type NewsCategoryValue = Exclude<NewsCategory, 'all'>

export interface NewsItem {
  id: string
  title: string
  url: string
  source: string
  sourceLabel: string
  summary: string
  points: number
  publishedAt: number
  category: NewsCategoryValue
}

export interface Article {
  title: string
  byline: string
  siteName: string
  url: string
  content: string
  textContent: string
}

export type ThemePref = 'notion' | 'warm' | 'dark' | 'auto'
export type ResolvedTheme = 'notion' | 'warm' | 'dark'

export interface ThemeOption {
  value: ThemePref
  label: string
  title?: string
}
