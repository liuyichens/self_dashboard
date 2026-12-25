<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

type Todo = { id: string; text: string; done: boolean; createdAt: number }
type QuickLink = { id: string; name: string; url: string; color: string }
type NewsCategory = 'all' | 'ai' | 'dev' | 'tech'
type NewsItem = {
  id: string
  title: string
  url: string
  source: string
  sourceLabel: string
  summary: string
  points: number
  publishedAt: number
  category: Exclude<NewsCategory, 'all'>
}
type Article = {
  title: string
  byline: string
  siteName: string
  url: string
  content: string
  textContent: string
}

const STORAGE = {
  todos: 'dashboard.todos.v1',
  links: 'dashboard.links.v1',
  notes: 'dashboard.notes.v1',
  theme: 'dashboard.theme.v1',
}

type Theme = 'notion' | 'warm' | 'dark'
const themeOptions: { value: Theme; label: string }[] = [
  { value: 'notion', label: 'Notion' },
  { value: 'warm', label: '原版' },
  { value: 'dark', label: '暗色' },
]
const savedTheme = loadJSON<string>(STORAGE.theme, 'notion')
const theme = ref<Theme>(
  savedTheme === 'warm' || savedTheme === 'dark' ? savedTheme : 'notion',
)
watch(
  theme,
  (v) => {
    document.documentElement.dataset.theme = v
    saveJSON(STORAGE.theme, v)
  },
  { immediate: true },
)

function jumpTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
}

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function saveJSON(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value))
}

/* ---------- clock ---------- */
const now = ref(new Date())
let timer: number | undefined
onMounted(() => {
  timer = window.setInterval(() => {
    now.value = new Date()
  }, 1000)
})
onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer)
})

const timeHM = computed(() => {
  const h = String(now.value.getHours()).padStart(2, '0')
  const m = String(now.value.getMinutes()).padStart(2, '0')
  return `${h}:${m}`
})
const timeSec = computed(() => String(now.value.getSeconds()).padStart(2, '0'))

const dateLabel = computed(() => {
  const d = now.value
  const wk = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][d.getDay()]
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${wk}`
})

const greeting = computed(() => {
  const h = now.value.getHours()
  if (h < 6) return '夜深了'
  if (h < 11) return '早上好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
})
const greetingEyebrow = computed(() => {
  const h = now.value.getHours()
  if (h < 6) return 'HELLO, NIGHT OWL'
  if (h < 12) return 'GOOD MORNING'
  if (h < 18) return 'GOOD AFTERNOON'
  return 'GOOD EVENING'
})

/* ---------- todos ---------- */
const defaultTodos: Todo[] = [
  { id: uid(), text: '整理今天最重要的 3 件事', done: false, createdAt: Date.now() },
  { id: uid(), text: '查看最新的 AI / 开发资讯', done: false, createdAt: Date.now() },
  { id: uid(), text: '给自己留 10 分钟休息', done: true, createdAt: Date.now() },
]
const todos = ref<Todo[]>(loadJSON<Todo[]>(STORAGE.todos, defaultTodos))
const todoDraft = ref('')

watch(todos, (v) => saveJSON(STORAGE.todos, v), { deep: true })

function addTodo() {
  const text = todoDraft.value.trim()
  if (!text) return
  todos.value.unshift({ id: uid(), text, done: false, createdAt: Date.now() })
  todoDraft.value = ''
}
function toggleTodo(id: string) {
  const t = todos.value.find((x) => x.id === id)
  if (t) t.done = !t.done
}
function removeTodo(id: string) {
  todos.value = todos.value.filter((x) => x.id !== id)
}
function clearDone() {
  todos.value = todos.value.filter((x) => !x.done)
}
const doneCount = computed(() => todos.value.filter((t) => t.done).length)
const progressPercent = computed(() => {
  if (todos.value.length === 0) return 0
  return Math.round((doneCount.value / todos.value.length) * 100)
})
const progressHint = computed(() => {
  if (todos.value.length === 0) return '添加一个任务开始吧'
  if (doneCount.value === todos.value.length) return '全部完成，太棒了'
  const left = todos.value.length - doneCount.value
  return `还有 ${left} 项待完成`
})

/* ---------- quick links ---------- */
const palette = ['#6C8E7B', '#7A8FA6', '#C89B6A', '#8A7AA6', '#6A9A9A', '#B07C72', '#7A9A6A', '#A68A6A']
function pickColor(name: string) {
  let n = 0
  for (let i = 0; i < name.length; i++) n += name.charCodeAt(i)
  return palette[n % palette.length]
}

const defaultLinks: QuickLink[] = [
  { id: uid(), name: 'GitHub', url: 'https://github.com', color: '#5C6F82' },
  { id: uid(), name: 'Hacker News', url: 'https://news.ycombinator.com', color: '#D28B5A' },
  { id: uid(), name: 'arXiv', url: 'https://arxiv.org', color: '#A86A6A' },
  { id: uid(), name: '掘金', url: 'https://juejin.cn', color: '#6A8FC8' },
  { id: uid(), name: 'V2EX', url: 'https://www.v2ex.com', color: '#7A8A6A' },
  { id: uid(), name: '少数派', url: 'https://sspai.com', color: '#C07A6A' },
]
const links = ref<QuickLink[]>(loadJSON<QuickLink[]>(STORAGE.links, defaultLinks))
const showLinkForm = ref(false)
const linkDraft = ref({ name: '', url: '' })
const linkError = ref('')

watch(links, (v) => saveJSON(STORAGE.links, v), { deep: true })

function normalizeUrl(input: string): string | null {
  let u = input.trim()
  if (!u) return null
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u
  try {
    const parsed = new URL(u)
    if (!['http:', 'https:'].includes(parsed.protocol)) return null
    return parsed.toString()
  } catch {
    return null
  }
}

const canAddLink = computed(() => !!linkDraft.value.name.trim() && !!linkDraft.value.url.trim())

function addLink() {
  linkError.value = ''
  const name = linkDraft.value.name.trim()
  const url = normalizeUrl(linkDraft.value.url)
  if (!name) { linkError.value = '请填写名称'; return }
  if (!url) { linkError.value = '请输入有效的网址'; return }
  links.value.push({ id: uid(), name, url, color: pickColor(name) })
  linkDraft.value = { name: '', url: '' }
  showLinkForm.value = false
}
function cancelLinkForm() {
  linkDraft.value = { name: '', url: '' }
  linkError.value = ''
  showLinkForm.value = false
}
function removeLink(id: string) {
  links.value = links.value.filter((l) => l.id !== id)
}
function linkInitial(name: string) {
  return name.trim().slice(0, 1).toUpperCase()
}
function linkHost(url: string) {
  try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url }
}

/* ---------- notes ---------- */
const notes = ref<string>(loadJSON<string>(STORAGE.notes, ''))
const saveState = ref<'idle' | 'saving' | 'saved'>('saved')
let saveTimer: number | undefined
const saveLabel = computed(() => {
  if (saveState.value === 'saving') return '保存中…'
  return '已自动保存'
})

watch(notes, (v) => {
  saveState.value = 'saving'
  if (saveTimer) window.clearTimeout(saveTimer)
  saveTimer = window.setTimeout(() => {
    saveJSON(STORAGE.notes, v)
    saveState.value = 'saved'
  }, 400)
})

function clearNotes() {
  if (!notes.value.trim()) return
  if (confirm('确定要清空便签内容吗？')) notes.value = ''
}

/* ---------- news ---------- */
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

function hoursAgo(tsSec: number) {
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

async function loadNews() {
  newsLoading.value = true
  newsError.value = ''
  try {
    const res = await fetch('/api/news')
    const data = await res.json()
    if (!res.ok) throw new Error(data?.error || '获取资讯失败')
    const items = Array.isArray(data.items) ? (data.items as NewsItem[]) : []
    if (items.length === 0) {
      newsError.value = '最近 48 小时内暂无匹配的中文科技资讯，稍后再试。'
    }
    news.value = items
    newsSources.value = Array.isArray(data.sources) ? data.sources : []
    newsUpdatedAt.value = data.updatedAt ? new Date(data.updatedAt) : new Date()
  } catch (e: any) {
    newsError.value = '暂时无法获取资讯，请检查网络后重试。'
  } finally {
    newsLoading.value = false
  }
}

async function openArticle(item: NewsItem) {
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
  } catch (e: any) {
    readerError.value = e?.message || '暂时无法读取正文，可稍后重试。'
  } finally {
    readerLoading.value = false
  }
}

function closeReader() {
  readerOpen.value = false
  readerArticle.value = null
  readerFallback.value = null
  readerError.value = ''
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && readerOpen.value) closeReader()
}

/* ---------- back to top ---------- */
const showBackTop = ref(false)
function onScroll() {
  showBackTop.value = window.scrollY > 480
}
function backToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(() => {
  loadNews()
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('scroll', onScroll)
})

const filteredNews = computed(() => {
  if (newsFilter.value === 'all') return news.value
  return news.value.filter((n) => n.category === newsFilter.value)
})

const newsCounts = computed(() => ({
  all: news.value.length,
  ai: news.value.filter((n) => n.category === 'ai').length,
  dev: news.value.filter((n) => n.category === 'dev').length,
  tech: news.value.filter((n) => n.category === 'tech').length,
}))

const newsUpdatedLabel = computed(() => {
  if (!newsUpdatedAt.value) return ''
  const d = newsUpdatedAt.value
  return `更新于 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
})

function categoryLabel(c: Exclude<NewsCategory, 'all'>) {
  const map = { ai: 'AI', dev: '开发', tech: '科技' } as const
  return map[c]
}

/* ---------- misc ---------- */
const quotes = [
  '把复杂的事做简单，把简单的事做认真。',
  '专注当下的一小步，就是最好的进展。',
  '清晰比忙碌更重要。',
  '先完成，再完美。',
  '留一点空间给思考，也是一种效率。',
]
const dailyQuote = computed(() => {
  const d = now.value
  const idx = (d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()) % quotes.length
  return quotes[idx]
})
</script>
<template>
  <div class="page">
    <div class="ambient ambient-a"></div>
    <div class="ambient ambient-b"></div>

    <aside class="sidebar" aria-label="工作区导航">
      <div class="sidebar-brand">
        <span class="sidebar-avatar" aria-hidden="true">个</span>
        <div class="sidebar-workspace">
          <strong>个人空间</strong>
          <span>Private</span>
        </div>
      </div>

      <nav class="sidebar-nav">
        <p class="sidebar-label">页面目录</p>
        <button class="sidebar-link" type="button" @click="jumpTo('sec-todo')">今日待办</button>
        <button class="sidebar-link" type="button" @click="jumpTo('sec-notes')">便签</button>
        <button class="sidebar-link" type="button" @click="jumpTo('sec-links')">快捷入口</button>
        <button class="sidebar-link" type="button" @click="jumpTo('sec-news')">热点资讯</button>
        <button class="sidebar-link" type="button" @click="jumpTo('sec-summary')">今日概览</button>
      </nav>

      <p class="sidebar-note">内容自动保存在本地</p>
    </aside>

    <div class="shell">
      <header class="topbar">
        <div class="brand">
          <div class="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
              <rect x="3" y="3" width="8" height="8" rx="2.2" fill="#3F7A67" />
              <rect x="13" y="3" width="8" height="4.5" rx="1.5" fill="#D7C5A6" />
              <rect x="13" y="9.5" width="8" height="11.5" rx="2.2" fill="#EAE1D5" />
              <rect x="3" y="13" width="8" height="8" rx="2.2" fill="#C9DAD2" />
            </svg>
          </div>
          <div class="brand-name">
            <span class="brand-title">个人工作台</span>
            <span class="brand-sub">把重要的事放在一处</span>
          </div>
        </div>

        <div class="topbar-right">
          <p class="date-pill">
            <span class="date-dot" aria-hidden="true"></span>
            {{ dateLabel }}
          </p>
          <div class="theme-switch" role="group" aria-label="界面主题">
            <button
              v-for="opt in themeOptions"
              :key="opt.value"
              type="button"
              :aria-pressed="theme === opt.value"
              @click="theme = opt.value"
            >
              {{ opt.label }}
            </button>
          </div>
        </div>
      </header>

      <section class="hero">
        <div class="hero-main">
          <div class="page-icon" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="30" height="30" fill="none">
              <rect x="4" y="4" width="24" height="24" rx="5" fill="currentColor" opacity="0.1" />
              <rect x="4.5" y="4.5" width="23" height="23" rx="4.5" stroke="currentColor" stroke-opacity="0.28" />
              <rect x="10" y="10" width="12" height="3" rx="1" fill="currentColor" />
              <rect x="10" y="16" width="9" height="2.4" rx="1" fill="currentColor" opacity="0.55" />
              <rect x="10" y="20.5" width="11" height="2.4" rx="1" fill="currentColor" opacity="0.35" />
            </svg>
          </div>
          <p class="greeting-eyebrow">{{ greetingEyebrow }}</p>
          <h1 class="greeting">
            {{ greeting }}，<span class="greeting-name">今天也从容一点</span>
          </h1>
          <p class="hero-note">
            这里是你的个人空间。记录要做的事，收好常用入口，随手记下灵感，也看看外面的世界在发生什么。
          </p>
        </div>
        <div class="hero-clock" aria-label="当前时间">
          <svg class="clock-glyph" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 7.5V12l3 2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <div class="clock-time">
            <span class="clock-hhmm">{{ timeHM }}</span>
            <span class="clock-sec">{{ timeSec }}</span>
          </div>
          <p class="clock-caption">本地时间</p>
        </div>
      </section>

      <main class="grid">
        <!-- Todo -->
        <section id="sec-todo" class="panel panel-todo">
          <div class="panel-head">
            <div class="panel-title-wrap">
              <span class="panel-icon panel-icon-todo" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">
                  <path d="M9 7h11M9 12h11M9 17h11" stroke-linecap="round"/>
                  <path d="M4 7.5l1.2 1.2L7.5 6.2M4 12.5l1.2 1.2 2.3-2.5M4 17.5l1.2 1.2 2.3-2.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </span>
              <div>
                <h2 class="panel-title">今日待办</h2>
                <p class="panel-sub">专注最重要的几件事</p>
              </div>
            </div>
            <div class="panel-meta">
              <span class="meta-badge">{{ doneCount }}/{{ todos.length }} 已完成</span>
            </div>
          </div>

          <div class="todo-input-row">
            <label class="input-wrap" for="todo-input">
              <span class="sr-only">添加待办</span>
              <span class="input-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">
                  <path d="M12 5v14M5 12h14" stroke-linecap="round"/>
                </svg>
              </span>
              <input
                id="todo-input"
                v-model="todoDraft"
                class="text-input"
                type="text"
                placeholder="写下要做的事，按回车添加…"
                maxlength="80"
                @keyup.enter="addTodo"
              />
            </label>
            <button class="btn-primary" type="button" @click="addTodo" :disabled="!todoDraft.trim()">
              添加
            </button>
          </div>

          <div class="todo-list" :class="{ 'is-empty': todos.length === 0 }">
            <ul v-if="todos.length > 0" class="todo-ul">
              <li v-for="todo in todos" :key="todo.id" class="todo-item" :class="{ done: todo.done }">
                <label class="todo-check">
                  <input
                    type="checkbox"
                    class="todo-checkbox"
                    :checked="todo.done"
                    @change="toggleTodo(todo.id)"
                    :aria-label="`标记 ${todo.text} 为${todo.done ? '未完成' : '完成'}`"
                  />
                  <span class="todo-check-ui" aria-hidden="true">
                    <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.8">
                      <path d="M2.2 6.2l2.3 2.3 5.3-5.2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                  </span>
                  <span class="todo-text">{{ todo.text }}</span>
                </label>
                <button class="icon-btn todo-delete" type="button" @click="removeTodo(todo.id)" :aria-label="`删除 ${todo.text}`" title="删除">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8">
                    <path d="M6 6l12 12M18 6 6 18" stroke-linecap="round"/>
                  </svg>
                </button>
              </li>
            </ul>

            <div v-else class="empty-state">
              <div class="empty-illu" aria-hidden="true">
                <svg viewBox="0 0 64 64" width="56" height="56" fill="none">
                  <circle cx="32" cy="32" r="22" fill="#F3EEE7" />
                  <path d="M22 33l7 7 13-15" stroke="#9BB8A8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </div>
              <p class="empty-title">还没有待办</p>
              <p class="empty-desc">把脑子里的事写下来，轻松一点。</p>
            </div>
          </div>

          <div class="todo-footer" v-if="todos.length > 0">
            <button class="btn-ghost" type="button" @click="clearDone" :disabled="doneCount === 0">
              清除已完成
            </button>
            <span class="todo-hint">共 {{ todos.length }} 项</span>
          </div>
        </section>

        <!-- Quick Links -->
        <section id="sec-links" class="panel panel-links">
          <div class="panel-head">
            <div class="panel-title-wrap">
              <span class="panel-icon panel-icon-links" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">
                  <path d="M8 8h7a4 4 0 0 1 0 8h-2" stroke-linecap="round"/>
                  <path d="M16 16H9a4 4 0 0 1 0-8h2" stroke-linecap="round"/>
                </svg>
              </span>
              <div>
                <h2 class="panel-title">快捷入口</h2>
                <p class="panel-sub">常用网站，一键直达</p>
              </div>
            </div>
            <button class="btn-ghost btn-ghost-small" type="button" @click="showLinkForm = !showLinkForm">
              <span class="btn-ghost-icon" aria-hidden="true">{{ showLinkForm ? '−' : '+' }}</span>
              {{ showLinkForm ? '收起' : '添加' }}
            </button>
          </div>

          <div v-if="showLinkForm" class="link-form">
            <label class="field">
              <span class="field-label">名称</span>
              <input v-model="linkDraft.name" class="text-input text-input-sm" type="text" placeholder="例如：GitHub" maxlength="20" />
            </label>
            <label class="field">
              <span class="field-label">地址</span>
              <input v-model="linkDraft.url" class="text-input text-input-sm" type="text" placeholder="https://..." @keyup.enter="addLink" />
            </label>
            <div class="link-form-actions">
              <button class="btn-primary btn-sm" type="button" @click="addLink" :disabled="!canAddLink">保存</button>
              <button class="btn-ghost btn-sm" type="button" @click="cancelLinkForm">取消</button>
            </div>
            <p v-if="linkError" class="form-error" role="status">{{ linkError }}</p>
          </div>

          <ul class="links-grid">
            <li v-for="link in links" :key="link.id" class="link-card">
              <a class="link-main" :href="link.url" target="_blank" rel="noopener noreferrer" :title="link.url">
                <span class="link-favicon" :style="{ backgroundColor: link.color }" aria-hidden="true">
                  {{ linkInitial(link.name) }}
                </span>
                <span class="link-text">
                  <span class="link-name">{{ link.name }}</span>
                  <span class="link-host">{{ linkHost(link.url) }}</span>
                </span>
                <span class="link-arrow" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8">
                    <path d="M7 17 17 7M8 7h9v9" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                </span>
              </a>
              <button class="icon-btn link-remove" type="button" @click="removeLink(link.id)" :aria-label="`删除 ${link.name}`" title="删除">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8">
                  <path d="M6 6l12 12M18 6 6 18" stroke-linecap="round"/>
                </svg>
              </button>
            </li>
          </ul>
          <p v-if="links.length === 0" class="links-empty">还没有快捷入口，添加一个常用网站吧。</p>
        </section>

        <!-- Notes -->
        <section id="sec-notes" class="panel panel-notes">
          <div class="panel-head">
            <div class="panel-title-wrap">
              <span class="panel-icon panel-icon-notes" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">
                  <path d="M7 4h7l4 4v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
                  <path d="M14 4v4h4M8.5 13h7M8.5 16.5h4.5" stroke-linecap="round"/>
                </svg>
              </span>
              <div>
                <h2 class="panel-title">便签</h2>
                <p class="panel-sub">随手记，自动保存</p>
              </div>
            </div>
            <span class="save-indicator" :class="saveState">
              <span class="save-dot" aria-hidden="true"></span>
              {{ saveLabel }}
            </span>
          </div>

          <div class="notes-wrap">
            <label class="sr-only" for="notes-area">便签内容</label>
            <textarea
              id="notes-area"
              v-model="notes"
              class="notes-area"
              placeholder="在这里写点什么…&#10;&#10;比如：&#10;- 今天的灵感&#10;- 临时备忘&#10;- 一个想法的草稿"
              spellcheck="false"
            ></textarea>
            <div class="notes-footer">
              <span class="notes-count">{{ notes.length }} 字</span>
              <button class="btn-ghost btn-ghost-small" type="button" @click="clearNotes" :disabled="!notes.trim()">
                清空
              </button>
            </div>
          </div>
        </section>

        <!-- News -->
        <section id="sec-news" class="panel panel-news">
          <div class="panel-head panel-head-news">
            <div class="panel-title-wrap">
              <span class="panel-icon panel-icon-news" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">
                  <path d="M4 7h11v10a2 2 0 0 0 2 2H7a3 3 0 0 1-3-3V7Z"/>
                  <path d="M15 7h5v9a1 1 0 0 1-1 1h-2" />
                  <path d="M7.5 10.5h4M7.5 13.5h4" stroke-linecap="round"/>
                </svg>
              </span>
              <div>
                <h2 class="panel-title">热点资讯</h2>
                <p class="panel-sub">过去 24–48 小时 · 科技 / AI / 开发</p>
              </div>
            </div>
            <div class="news-head-actions">
              <span class="news-updated" v-if="newsUpdatedLabel">{{ newsUpdatedLabel }}</span>
              <button class="btn-ghost btn-ghost-small" type="button" @click="loadNews" :disabled="newsLoading">
                <svg class="refresh-icon" :class="{ spinning: newsLoading }" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                  <path d="M20 7v5h-5" stroke-linecap="round" stroke-linejoin="round"/>
                  <path d="M20 12a8 8 0 1 1-2.34-5.66L20 9" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                {{ newsLoading ? '刷新中' : '刷新' }}
              </button>
            </div>
          </div>

          <div class="news-filters" aria-label="资讯分类">
            <button class="filter-pill" :class="{ active: newsFilter === 'all' }" @click="newsFilter = 'all'">
              全部 <span class="filter-count">{{ newsCounts.all }}</span>
            </button>
            <button class="filter-pill" :class="{ active: newsFilter === 'ai' }" @click="newsFilter = 'ai'">
              <span class="filter-dot dot-ai" aria-hidden="true"></span>AI <span class="filter-count">{{ newsCounts.ai }}</span>
            </button>
            <button class="filter-pill" :class="{ active: newsFilter === 'dev' }" @click="newsFilter = 'dev'">
              <span class="filter-dot dot-dev" aria-hidden="true"></span>开发 <span class="filter-count">{{ newsCounts.dev }}</span>
            </button>
            <button class="filter-pill" :class="{ active: newsFilter === 'tech' }" @click="newsFilter = 'tech'">
              <span class="filter-dot dot-tech" aria-hidden="true"></span>科技 <span class="filter-count">{{ newsCounts.tech }}</span>
            </button>
          </div>

          <div class="news-body">
            <div v-if="newsLoading && news.length === 0" class="news-loading">
              <div class="skeleton-list">
                <div class="skeleton-item" v-for="i in 5" :key="i">
                  <div class="sk-line sk-line-title"></div>
                  <div class="sk-line sk-line-meta"></div>
                </div>
              </div>
              <p class="news-loading-text">正在汇总最新资讯…</p>
            </div>

            <div v-else-if="newsError && news.length === 0" class="news-empty">
              <p class="news-empty-title">获取失败</p>
              <p class="news-empty-desc">{{ newsError }}</p>
              <button class="btn-primary btn-sm" type="button" @click="loadNews">重试</button>
            </div>

            <ul v-else-if="filteredNews.length > 0" class="news-list">
              <li v-for="item in filteredNews" :key="item.id" class="news-item">
                <button class="news-link" type="button" @click="openArticle(item)">
                  <div class="news-main">
                    <p class="news-title">{{ item.title }}</p>
                    <p v-if="item.summary" class="news-summary">{{ item.summary }}</p>
                    <div class="news-meta">
                      <span class="news-tag" :class="'tag-' + item.category">{{ categoryLabel(item.category) }}</span>
                      <span class="news-source">{{ item.sourceLabel }}</span>
                      <span class="news-dot-sep" aria-hidden="true">·</span>
                      <span class="news-time">{{ hoursAgo(item.publishedAt) }}</span>
                      <span class="news-read-hint">页内阅读</span>
                    </div>
                  </div>
                  <span class="news-arrow" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8">
                      <path d="M9 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                  </span>
                </button>
              </li>
            </ul>

            <div v-else class="news-empty">
              <p class="news-empty-title">暂无内容</p>
              <p class="news-empty-desc">这个分类下暂时没有 48 小时内的热点。</p>
            </div>
          </div>
          <p class="news-footnote">数据来源：IT之家 / InfoQ / 少数派 / OSCHINA / 奇客Solidot · 48 小时内 · 点击可在页内阅读全文</p>
        </section>

        <!-- Summary -->
        <section id="sec-summary" class="panel panel-summary">
          <div class="panel-head">
            <div class="panel-title-wrap">
              <span class="panel-icon panel-icon-summary" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">
                  <circle cx="12" cy="12" r="8" />
                  <path d="M12 8v5l3 2" stroke-linecap="round"/>
                </svg>
              </span>
              <div>
                <h2 class="panel-title">今日概览</h2>
                <p class="panel-sub">你的小状态板</p>
              </div>
            </div>
          </div>

          <div class="summary-grid">
            <div class="stat-card">
              <p class="stat-label">待办完成</p>
              <p class="stat-value">
                <span class="stat-num">{{ doneCount }}</span>
                <span class="stat-denom">/ {{ todos.length }}</span>
              </p>
              <div class="progress-track" aria-hidden="true">
                <div class="progress-bar" :style="{ width: progressPercent + '%' }"></div>
              </div>
              <p class="stat-hint">{{ progressHint }}</p>
            </div>

            <div class="stat-card">
              <p class="stat-label">快捷入口</p>
              <p class="stat-value">
                <span class="stat-num">{{ links.length }}</span>
                <span class="stat-denom">个</span>
              </p>
              <p class="stat-hint muted-hint">把常用工具收在手边</p>
            </div>

            <div class="stat-card">
              <p class="stat-label">今日资讯</p>
              <p class="stat-value">
                <span class="stat-num">{{ news.length }}</span>
                <span class="stat-denom">条</span>
              </p>
              <p class="stat-hint muted-hint">48 小时内科技 / AI / 开发</p>
            </div>

            <div class="stat-card stat-card-quote">
              <p class="stat-label">今日一句</p>
              <p class="quote-text">“{{ dailyQuote }}”</p>
              <p class="stat-hint muted-hint">慢慢来，但别停。</p>
            </div>
          </div>
        </section>
      </main>

      <footer class="footer">
        <p class="footer-left">
          <span class="footer-brand">个人工作台</span>
          <span class="footer-sep" aria-hidden="true">·</span>
          <span class="footer-muted">数据保存在本地浏览器</span>
        </p>
        <p class="footer-right footer-muted">愿你今天顺利。</p>
      </footer>
    </div>

    <!-- Back to top -->
    <Transition name="backtop">
      <button
        v-if="showBackTop && !readerOpen"
        class="back-top"
        type="button"
        aria-label="返回顶部"
        title="返回顶部"
        @click="backToTop"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
          <path d="M12 19V6M6 11.5 12 5.5l6 6" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <span>顶部</span>
      </button>
    </Transition>

    <!-- In-page reader -->
    <Teleport to="body">
      <div v-if="readerOpen" class="reader-overlay" @click.self="closeReader" role="dialog" aria-modal="true" :aria-label="readerArticle?.title || readerFallback?.title || '资讯阅读'">
        <div class="reader-dialog">
          <div class="reader-head">
            <div class="reader-head-main">
              <p class="reader-eyebrow">
                <span v-if="readerFallback">{{ readerFallback.sourceLabel }}</span>
                <span v-if="readerFallback" class="reader-sep" aria-hidden="true">·</span>
                <span v-if="readerFallback">{{ hoursAgo(readerFallback.publishedAt) }}</span>
                <span v-if="readerArticle?.byline" class="reader-sep" aria-hidden="true">·</span>
                <span v-if="readerArticle?.byline">{{ readerArticle.byline }}</span>
              </p>
              <h2 class="reader-title">{{ readerArticle?.title || readerFallback?.title }}</h2>
            </div>
            <button class="reader-close icon-btn" type="button" @click="closeReader" aria-label="关闭阅读窗口" title="关闭 (Esc)">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M6 6l12 12M18 6 6 18" stroke-linecap="round"/>
              </svg>
            </button>
          </div>

          <div class="reader-body">
            <div v-if="readerLoading" class="reader-state">
              <div class="reader-spinner" aria-hidden="true"></div>
              <p>正在读取正文…</p>
            </div>

            <div v-else-if="readerArticle" class="reader-content" v-html="readerArticle.content"></div>

            <div v-else class="reader-state">
              <p class="reader-state-title">正文暂不可用</p>
              <p class="reader-state-desc">{{ readerError }}</p>
              <p v-if="readerFallback?.summary" class="reader-fallback-summary">{{ readerFallback.summary }}</p>
              <button class="btn-primary btn-sm" type="button" @click="readerFallback && openArticle(readerFallback)">重试</button>
            </div>
          </div>

          <div class="reader-foot">
            <span class="reader-foot-note">在页内阅读 · 不跳转原站点</span>
            <a v-if="readerArticle" class="reader-origin" :href="readerArticle.url" target="_blank" rel="noopener noreferrer">打开原网页</a>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
<style scoped>
.page {
  position: relative;
  min-height: 100vh;
  background: #f6f3ee;
  overflow: hidden;
}

/* soft ambient background */
.ambient {
  position: absolute;
  border-radius: 999px;
  filter: blur(1px);
  pointer-events: none;
  z-index: 0;
}
.ambient-a {
  top: -120px;
  right: -60px;
  width: 420px;
  height: 420px;
  background: radial-gradient(circle at 30% 30%, #efe3cf 0%, #f3ede3 60%, transparent 100%);
  opacity: 0.9;
}
.ambient-b {
  bottom: 10%;
  left: -100px;
  width: 320px;
  height: 320px;
  background: radial-gradient(circle at 70% 40%, #e6eee9 0%, #f1f3ef 65%, transparent 100%);
  opacity: 0.8;
}

.shell {
  position: relative;
  z-index: 1;
  max-width: 1320px;
  margin: 0 auto;
  padding: 28px 28px 40px;
}

/* Top bar */
.topbar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 28px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 14px;
}
.brand-mark {
  width: 42px;
  height: 42px;
  background: #fbf7f1;
  border: 1px solid #e8dfd2;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 6px rgba(60, 45, 20, 0.04);
  flex-shrink: 0;
}
.brand-name {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.brand-title {
  font-size: 20px;
  font-weight: 700;
  color: #2a2f2d;
  letter-spacing: 0.2px;
  line-height: 1.2;
}
.brand-sub {
  font-size: 13px;
  color: #7a817d;
  letter-spacing: 0.1px;
}
.topbar-right {
  padding-top: 4px;
}
.date-pill {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  padding: 10px 16px;
  background: #fbf8f3;
  border: 1px solid #e7ddd0;
  border-radius: 999px;
  font-size: 14px;
  color: #5e6662;
  box-shadow: 0 1px 2px rgba(50, 40, 20, 0.03);
}
.date-dot {
  width: 6px;
  height: 6px;
  background: #7fa68f;
  border-radius: 50%;
  flex-shrink: 0;
}

/* Hero */
.hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 32px;
  padding: 10px 4px 28px;
  margin-bottom: 10px;
  border-bottom: 1px solid #e6ddd0;
}
.hero-main {
  min-width: 0;
}
.greeting-eyebrow {
  margin: 0 0 10px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 1.6px;
  color: #8a857d;
  text-transform: uppercase;
}
.greeting {
  margin: 0;
  font-size: 34px;
  line-height: 1.25;
  font-weight: 700;
  color: #2a2f2d;
  letter-spacing: -0.2px;
}
.greeting-name {
  color: #527a6a;
}
.hero-note {
  margin: 14px 0 0;
  font-size: 15px;
  color: #6f7773;
  max-width: 640px;
  line-height: 1.75;
}
.hero-clock {
  text-align: right;
  flex-shrink: 0;
  padding-bottom: 4px;
}
.clock-time {
  display: flex;
  align-items: baseline;
  justify-content: flex-end;
  gap: 6px;
  font-variant-numeric: tabular-nums;
}
.clock-hhmm {
  font-size: 44px;
  font-weight: 700;
  line-height: 1;
  color: #2f3633;
  letter-spacing: -1px;
}
.clock-sec {
  font-size: 18px;
  font-weight: 500;
  color: #9a958d;
  min-width: 24px;
}
.clock-caption {
  margin: 8px 2px 0 0;
  font-size: 12px;
  color: #8c8881;
  letter-spacing: 0.4px;
}

/* Grid */
.grid {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: 20px;
  padding-top: 26px;
  align-items: stretch;
}

/* Panel base */
.panel {
  background: #fffdf9;
  border: 1px solid #e7ddd0;
  border-radius: 16px;
  padding: 22px 22px 20px;
  box-shadow: 0 4px 14px rgba(55, 42, 20, 0.035);
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}
.panel-title-wrap {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  min-width: 0;
}
.panel-icon {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.panel-icon-todo { background: #eaf1ed; color: #4f7f6d; }
.panel-icon-links { background: #f2ece2; color: #9a7a52; }
.panel-icon-notes { background: #edf0f2; color: #6b7f8f; }
.panel-icon-news { background: #f3ece6; color: #a06858; }
.panel-icon-summary { background: #eef0ea; color: #72806a; }

.panel-title {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: #2d3330;
  line-height: 1.25;
}
.panel-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #7e857f;
}
.panel-meta {
  flex-shrink: 0;
  padding-top: 2px;
}
.meta-badge {
  display: inline-block;
  padding: 5px 10px;
  background: #f5f1ea;
  border: 1px solid #eae1d5;
  border-radius: 999px;
  font-size: 12px;
  color: #6e7a72;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* Buttons / inputs */
.btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 0 20px;
  height: 42px;
  background: #3f7a67;
  color: #fff;
  border: none;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  transition: background-color 180ms ease, transform 120ms ease, box-shadow 180ms ease;
  box-shadow: 0 1px 2px rgba(40, 60, 50, 0.1);
}
.btn-primary:hover:not(:disabled) {
  background: #366a5a;
}
.btn-primary:active:not(:disabled) {
  transform: translateY(1px);
}
.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.btn-primary:focus-visible,
.btn-ghost:focus-visible,
.icon-btn:focus-visible,
.text-input:focus-visible,
.notes-area:focus-visible,
.filter-pill:focus-visible,
.todo-checkbox:focus-visible + .todo-check-ui {
  outline: 2px solid #a9c8ba;
  outline-offset: 2px;
}

.btn-sm {
  height: 36px;
  padding: 0 14px;
  font-size: 13px;
}

.btn-ghost {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  background: transparent;
  color: #6f7772;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  transition: background-color 160ms ease, color 160ms ease;
}
.btn-ghost:hover:not(:disabled) {
  background: #f5f0e8;
  color: #4f5a55;
}
.btn-ghost:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.btn-ghost-small {
  padding: 6px 8px;
  font-size: 13px;
}
.btn-ghost-icon {
  font-size: 15px;
  line-height: 1;
  color: #7a8a80;
}

.input-wrap {
  position: relative;
  display: block;
  flex: 1;
  min-width: 0;
}
.input-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: #9aa29c;
  pointer-events: none;
}
.text-input {
  width: 100%;
  min-width: 0;
  height: 42px;
  padding: 0 14px 0 40px;
  background: #fbf9f6;
  border: 1px solid #ddd3c6;
  border-radius: 10px;
  font-size: 14px;
  color: #2f3532;
  transition: border-color 160ms ease, background-color 160ms ease, box-shadow 160ms ease;
}
.text-input::placeholder {
  color: #a5a9a4;
}
.text-input:hover {
  border-color: #cfc2af;
}
.text-input:focus {
  outline: none;
  border-color: #9fbeaF;
  background: #fff;
  box-shadow: 0 0 0 3px rgba(79, 127, 109, 0.08);
}
.text-input-sm {
  height: 40px;
  padding-left: 12px;
}
/* Todo */
.todo-input-row {
  display: flex;
  align-items: stretch;
  gap: 10px;
  margin-bottom: 14px;
}
.todo-list {
  flex: 1;
  min-height: 220px;
}
.todo-list.is-empty {
  display: flex;
  align-items: center;
  justify-content: center;
}
.todo-ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
.todo-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 4px;
  border-bottom: 1px solid #efe8de;
  transition: background-color 160ms ease;
}
.todo-item:last-child {
  border-bottom: none;
}
.todo-item:hover {
  background: #faf7f2;
}
.todo-check {
  display: inline-flex;
  align-items: flex-start;
  gap: 12px;
  flex: 1;
  min-width: 0;
  cursor: pointer;
  padding: 2px 0;
}
.todo-checkbox {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}
.todo-check-ui {
  width: 20px;
  height: 20px;
  margin-top: 1px;
  border: 1.5px solid #cfc6b8;
  border-radius: 6px;
  background: #fff;
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all 160ms ease;
}
.todo-check-ui svg {
  opacity: 0;
  transform: scale(0.6);
  transition: all 140ms ease;
}
.todo-check:hover .todo-check-ui {
  border-color: #98b5a5;
}
.todo-checkbox:checked + .todo-check-ui {
  background: #5e8f7b;
  border-color: #5e8f7b;
}
.todo-checkbox:checked + .todo-check-ui svg {
  opacity: 1;
  transform: scale(1);
}
.todo-text {
  font-size: 15px;
  color: #333936;
  line-height: 1.6;
  word-break: break-word;
  padding-top: 1px;
  transition: color 160ms ease;
}
.todo-item.done .todo-text {
  color: #9aa19b;
  text-decoration: line-through;
  text-decoration-color: #d7d5ce;
}

.icon-btn {
  width: 30px;
  height: 30px;
  padding: 0;
  border: none;
  background: transparent;
  color: #a7aca7;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all 160ms ease;
}
.icon-btn:hover {
  background: #f3ece6;
  color: #b06a5e;
}
.todo-delete {
  opacity: 0.2;
}
.todo-item:hover .todo-delete,
.todo-delete:focus-visible {
  opacity: 1;
}

.empty-state {
  text-align: center;
  padding: 28px 20px 18px;
}
.empty-illu {
  display: inline-flex;
  margin-bottom: 10px;
}
.empty-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: #5b625e;
}
.empty-desc {
  margin: 6px 0 0;
  font-size: 13px;
  color: #8a8f8b;
}

.todo-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 10px;
  padding-top: 12px;
  border-top: 1px dashed #e8e0d5;
}
.todo-hint {
  font-size: 12px;
  color: #8e928e;
}

/* Links */
.link-form {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.4fr) auto;
  gap: 10px 12px;
  align-items: end;
  padding: 14px;
  margin-bottom: 14px;
  background: #faf7f2;
  border: 1px solid #ebe2d6;
  border-radius: 12px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.field-label {
  font-size: 12px;
  color: #6f7772;
  font-weight: 500;
}
.link-form-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  padding-bottom: 2px;
}
.form-error {
  grid-column: 1 / -1;
  margin: 2px 0 0;
  font-size: 12px;
  color: #b85f52;
}

.links-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.link-card {
  position: relative;
  min-width: 0;
}
.link-main {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 36px 12px 12px;
  background: #fbf9f6;
  border: 1px solid #eae2d7;
  border-radius: 12px;
  min-width: 0;
  transition: all 180ms ease;
}
.link-main:hover {
  background: #f6f2eb;
  border-color: #ddd1bf;
  transform: translateY(-1px);
  box-shadow: 0 4px 10px rgba(55, 42, 20, 0.04);
}
.link-favicon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  flex-shrink: 0;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.25);
}
.link-text {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.link-name {
  font-size: 14px;
  font-weight: 600;
  color: #333936;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.link-host {
  font-size: 12px;
  color: #8a8f8a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.link-arrow {
  margin-left: auto;
  color: #b3b8b3;
  flex-shrink: 0;
  transition: transform 160ms ease, color 160ms ease;
}
.link-main:hover .link-arrow {
  color: #7f968a;
  transform: translate(1px, -1px);
}
.link-remove {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 26px;
  height: 26px;
  opacity: 0;
  background: rgba(251, 249, 246, 0.9);
}
.link-card:hover .link-remove,
.link-remove:focus-visible {
  opacity: 1;
}
.links-empty {
  margin: 16px 0 4px;
  padding: 20px 16px;
  font-size: 14px;
  color: #848a86;
  text-align: center;
  background: #faf8f4;
  border: 1px dashed #e4dbcf;
  border-radius: 10px;
}

/* Notes */
.panel-notes {
  min-height: 320px;
}
.save-indicator {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #7f8a84;
  padding-top: 6px;
  white-space: nowrap;
}
.save-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #9bb7a6;
  transition: background-color 180ms ease;
}
.save-indicator.saving .save-dot {
  background: #d2b07a;
}
.notes-wrap {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}
.notes-area {
  width: 100%;
  flex: 1;
  min-height: 220px;
  padding: 16px;
  background: #fcfaf6;
  border: 1px solid #ddd3c6;
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.85;
  color: #363c39;
  resize: vertical;
  transition: border-color 160ms ease, box-shadow 160ms ease, background-color 160ms ease;
}
.notes-area::placeholder {
  color: #a8ada7;
}
.notes-area:hover {
  border-color: #cec0ab;
}
.notes-area:focus {
  outline: none;
  border-color: #9fbeb0;
  background: #fff;
  box-shadow: 0 0 0 3px rgba(79, 127, 109, 0.08);
}
.notes-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 10px;
  padding: 0 2px;
}
.notes-count {
  font-size: 12px;
  color: #8d918d;
  font-variant-numeric: tabular-nums;
}
/* News */
.panel-news {
  grid-column: 1 / -1;
}
.panel-head-news {
  align-items: flex-start;
}
.news-head-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
  padding-top: 4px;
}
.news-updated {
  font-size: 12px;
  color: #8a8f8a;
  white-space: nowrap;
}
.refresh-icon {
  flex-shrink: 0;
}
.refresh-icon.spinning {
  animation: spin 0.9s linear infinite;
}
@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.news-filters {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.filter-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  background: #f7f4ef;
  border: 1px solid #e6ddd1;
  border-radius: 999px;
  font-size: 13px;
  color: #666d69;
  transition: all 160ms ease;
}
.filter-pill:hover {
  background: #f1ece4;
  border-color: #dacebe;
}
.filter-pill.active {
  background: #edf3f0;
  border-color: #bfd2c8;
  color: #3f6f5e;
}
.filter-count {
  font-size: 12px;
  color: #8e9490;
  font-variant-numeric: tabular-nums;
}
.filter-pill.active .filter-count {
  color: #6a8f82;
}
.filter-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}
.dot-ai { background: #7aa6c2; }
.dot-dev { background: #8aa87a; }
.dot-tech { background: #d09b73; }

.news-body {
  min-height: 180px;
}
.news-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 20px;
}
.news-item {
  min-width: 0;
  border-bottom: 1px solid #efe8de;
}
.news-link {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  width: 100%;
  padding: 14px 4px;
  min-width: 0;
  background: transparent;
  border: none;
  text-align: left;
  transition: background-color 160ms ease;
}
.news-link:hover {
  background: #faf7f2;
}
.news-main {
  min-width: 0;
  flex: 1;
}
.news-title {
  margin: 0;
  font-size: 14px;
  line-height: 1.7;
  color: #313735;
  font-weight: 500;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.news-link:hover .news-title {
  color: #3f6a5a;
}
.news-summary {
  margin: 6px 0 0;
  font-size: 13px;
  line-height: 1.7;
  color: #777f7a;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.news-read-hint {
  margin-left: 2px;
  font-size: 11px;
  color: #5e8b78;
  background: #eef4f0;
  padding: 1px 7px;
  border-radius: 999px;
  opacity: 0;
  transition: opacity 160ms ease;
}
.news-link:hover .news-read-hint,
.news-link:focus-visible .news-read-hint {
  opacity: 1;
}
.news-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  flex-wrap: wrap;
  font-size: 12px;
  color: #868d89;
}
.news-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  border: 1px solid transparent;
}
.tag-ai {
  color: #587f99;
  background: #eef4f8;
  border-color: #d9e7f0;
}
.tag-dev {
  color: #648058;
  background: #f1f6ee;
  border-color: #dfe9d8;
}
.tag-tech {
  color: #a06a4a;
  background: #f9f3ee;
  border-color: #efe0d3;
}
.news-source {
  font-weight: 500;
  color: #757d78;
}
.news-dot-sep {
  color: #b8bdb9;
}
.news-time, .news-points {
  color: #848a86;
}
.news-arrow {
  color: #b7bcba;
  flex-shrink: 0;
  margin-top: 2px;
  transition: all 160ms ease;
}
.news-link:hover .news-arrow {
  color: #7f968a;
  transform: translate(1px, -1px);
}

.news-footnote {
  margin: 14px 2px 0;
  font-size: 12px;
  color: #939894;
}

/* News loading / empty */
.news-loading {
  padding: 10px 0;
}
.skeleton-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 20px;
}
.skeleton-item {
  padding: 16px 4px;
  border-bottom: 1px solid #efe8de;
}
.sk-line {
  height: 10px;
  background: linear-gradient(90deg, #f0ebe4 25%, #f7f3ee 37%, #f0ebe4 63%);
  background-size: 400% 100%;
  border-radius: 6px;
  animation: shimmer 1.2s ease-in-out infinite;
}
.sk-line-title {
  width: 88%;
  height: 12px;
  margin-bottom: 10px;
}
.sk-line-meta {
  width: 45%;
}
@keyframes shimmer {
  0% { background-position: 100% 0; }
  100% { background-position: 0 0; }
}
.news-loading-text {
  margin: 14px 0 0;
  font-size: 13px;
  color: #868d88;
  text-align: center;
}
.news-empty {
  padding: 28px 20px;
  text-align: center;
  background: #faf8f4;
  border: 1px dashed #e5ddd1;
  border-radius: 12px;
}
.news-empty-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: #5b625e;
}
.news-empty-desc {
  margin: 8px 0 14px;
  font-size: 13px;
  color: #848a86;
}

/* Summary */
.panel-summary {
  grid-column: 1 / -1;
}
.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}
.stat-card {
  padding: 18px 18px 16px;
  background: #fbf9f5;
  border: 1px solid #ebe2d7;
  border-radius: 12px;
  min-width: 0;
}
.stat-label {
  margin: 0 0 10px;
  font-size: 13px;
  color: #757d78;
}
.stat-value {
  margin: 0;
  display: flex;
  align-items: baseline;
  gap: 4px;
  color: #2f3633;
}
.stat-num {
  font-size: 30px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.5px;
  font-variant-numeric: tabular-nums;
}
.stat-denom {
  font-size: 14px;
  color: #7e8581;
  margin-left: 2px;
}
.progress-track {
  margin-top: 14px;
  height: 6px;
  background: #ece6dc;
  border-radius: 999px;
  overflow: hidden;
}
.progress-bar {
  height: 100%;
  background: #729f8a;
  border-radius: 999px;
  transition: width 220ms ease;
  min-width: 0;
}
.stat-hint {
  margin: 10px 0 0;
  font-size: 12px;
  color: #6f8a7d;
  line-height: 1.6;
}
.muted-hint {
  color: #858c88;
}
.stat-card-quote {
  background: #f9f6f1;
}
.quote-text {
  margin: 0;
  font-size: 15px;
  line-height: 1.8;
  color: #4a5551;
  font-weight: 500;
}
/* Footer */
.footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 22px 4px 0;
  margin-top: 20px;
  border-top: 1px solid #e6ddd0;
  font-size: 13px;
}
.footer-left {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}
.footer-brand {
  color: #5b635f;
  font-weight: 500;
}
.footer-sep {
  color: #b8bdb8;
}
.footer-muted {
  color: #868d89;
}
.footer-right {
  margin: 0;
}

/* Responsive */
@media (max-width: 1120px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 980px) {
  .grid {
    grid-template-columns: 1fr;
  }
  .panel-news,
  .panel-summary {
    grid-column: auto;
  }
  .hero {
    flex-direction: column;
    align-items: flex-start;
  }
  .hero-clock {
    text-align: left;
  }
  .clock-time {
    justify-content: flex-start;
  }
}

@media (max-width: 720px) {
  .shell {
    padding: 20px 16px 28px;
  }
  .topbar {
    flex-direction: column;
    align-items: flex-start;
    gap: 14px;
  }
  .greeting {
    font-size: 28px;
  }
  .clock-hhmm {
    font-size: 38px;
  }
  .links-grid {
    grid-template-columns: 1fr;
  }
  .link-form {
    grid-template-columns: 1fr;
  }
  .link-form-actions {
    padding-bottom: 0;
  }
  .news-list {
    grid-template-columns: 1fr;
  }
  .skeleton-list {
    grid-template-columns: 1fr;
  }
  .summary-grid {
    grid-template-columns: 1fr;
  }
  .todo-input-row {
    flex-direction: column;
    align-items: stretch;
  }
  .btn-primary {
    width: 100%;
  }
  .news-head-actions {
    width: 100%;
    justify-content: space-between;
  }
  .panel-head-news {
    flex-direction: column;
    align-items: flex-start;
  }
  .footer {
    flex-direction: column;
    align-items: flex-start;
  }
}

@media (max-width: 420px) {
  .panel {
    padding: 18px 16px;
  }
  .greeting {
    font-size: 24px;
  }
  .news-meta {
    gap: 6px;
  }
}

/* In-page reader */
.reader-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(33, 36, 34, 0.46);
  backdrop-filter: blur(3px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px 18px;
}
.reader-dialog {
  width: min(820px, 100%);
  max-height: min(88vh, 900px);
  background: #fffdf9;
  border: 1px solid #e6dccf;
  border-radius: 16px;
  box-shadow: 0 24px 60px rgba(28, 24, 18, 0.22);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.reader-head {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 22px 26px 18px;
  border-bottom: 1px solid #ebe2d7;
}
.reader-head-main {
  flex: 1;
  min-width: 0;
}
.reader-eyebrow {
  margin: 0 0 8px;
  font-size: 12px;
  color: #858d88;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.reader-sep {
  color: #c2c7c3;
}
.reader-title {
  margin: 0;
  font-size: 22px;
  line-height: 1.45;
  font-weight: 700;
  color: #2b322f;
  letter-spacing: -0.1px;
}
.reader-close {
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  opacity: 0.7;
}
.reader-close:hover {
  opacity: 1;
}
.reader-body {
  flex: 1;
  overflow-y: auto;
  padding: 24px 34px 32px;
}
.reader-state {
  min-height: 220px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  text-align: center;
  color: #7b827d;
  font-size: 14px;
}
.reader-state-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #4a524e;
}
.reader-state-desc {
  margin: 0;
  font-size: 13px;
  color: #8b918d;
}
.reader-fallback-summary {
  max-width: 620px;
  margin: 6px 0 10px;
  padding: 16px 18px;
  background: #faf7f2;
  border: 1px solid #ece3d7;
  border-radius: 10px;
  font-size: 14px;
  line-height: 1.85;
  color: #4e5652;
  text-align: left;
}
.reader-spinner {
  width: 28px;
  height: 28px;
  border: 2.5px solid #e3e9e5;
  border-top-color: #5f8d79;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
.reader-content {
  font-size: 16px;
  line-height: 1.95;
  color: #333a36;
}
.reader-content :deep(p) {
  margin: 0 0 1.2em;
}
.reader-content :deep(h1),
.reader-content :deep(h2),
.reader-content :deep(h3) {
  margin: 1.5em 0 0.7em;
  line-height: 1.45;
  color: #26302c;
}
.reader-content :deep(h1) { font-size: 22px; }
.reader-content :deep(h2) { font-size: 19px; }
.reader-content :deep(h3) { font-size: 17px; }
.reader-content :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 8px;
  margin: 12px 0;
}
.reader-content :deep(a) {
  color: #3f7a67;
  text-decoration: underline;
  text-underline-offset: 2px;
}
.reader-content :deep(blockquote) {
  margin: 1.2em 0;
  padding: 4px 16px;
  border-left: 3px solid #c8d8cf;
  background: #f8f6f1;
  color: #5b655f;
}
.reader-content :deep(ul),
.reader-content :deep(ol) {
  padding-left: 1.5em;
  margin: 0 0 1.2em;
}
.reader-content :deep(pre) {
  background: #f4f1eb;
  padding: 14px;
  border-radius: 8px;
  overflow-x: auto;
  font-size: 13px;
}
.reader-content :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 1em 0;
}
.reader-content :deep(td),
.reader-content :deep(th) {
  border: 1px solid #e5dcd0;
  padding: 8px 10px;
}
.reader-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 26px;
  border-top: 1px solid #ebe2d7;
  background: #faf7f2;
  font-size: 12px;
  color: #8a918c;
}
.reader-origin {
  color: #628875;
  text-decoration: underline;
  text-underline-offset: 2px;
}
.reader-origin:hover {
  color: #3f6a5a;
}

@media (max-width: 720px) {
  .reader-overlay {
    padding: 0;
    align-items: flex-end;
  }
  .reader-dialog {
    max-height: 94vh;
    border-radius: 16px 16px 0 0;
  }
  .reader-head {
    padding: 18px 18px 14px;
  }
  .reader-title {
    font-size: 18px;
  }
  .reader-body {
    padding: 18px 18px 26px;
  }
  .reader-foot {
    padding: 12px 18px;
  }
}

/* Back to top */
.back-top {
  position: fixed;
  right: 26px;
  bottom: 26px;
  z-index: 60;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 16px 0 12px;
  border: 1px solid #e2d9cc;
  border-radius: 999px;
  background: rgba(255, 253, 249, 0.94);
  color: #4f5a55;
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
  box-shadow: 0 6px 18px rgba(55, 42, 20, 0.1);
  backdrop-filter: blur(8px);
  transition: background 160ms ease, color 160ms ease, border-color 160ms ease, box-shadow 160ms ease, transform 160ms ease;
}
.back-top:hover {
  background: #fffdf9;
  border-color: #cfc2af;
  color: #2f5f4f;
  transform: translateY(-2px);
  box-shadow: 0 10px 22px rgba(55, 42, 20, 0.14);
}
.back-top:active {
  transform: translateY(0);
}
.back-top:focus-visible {
  outline: 2px solid #a9c8ba;
  outline-offset: 2px;
}
.backtop-enter-active,
.backtop-leave-active {
  transition: opacity 180ms ease, transform 180ms ease;
}
.backtop-enter-from,
.backtop-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
@media (max-width: 720px) {
  .back-top {
    right: 16px;
    bottom: 16px;
    height: 44px;
    padding: 0 14px 0 11px;
  }
}
</style>
