import { computed, ref, watch } from 'vue'
import type { ArchivedTodo, Priority, Todo } from '../types'
import { dateKey, friendlyDate, parseDateKey } from '../utils/date'
import { uid } from '../utils/id'
import { loadJSON, saveJSON, STORAGE_KEYS } from '../utils/storage'
import { useClock } from './useClock'

export const PRIORITY_LABEL: Record<Priority, string> = { high: '高', medium: '中', low: '低' }
const PRIORITY_CYCLE: (Priority | null)[] = [null, 'high', 'medium', 'low']
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

const { todayKey } = useClock()

function normalizePriority(p: unknown): Priority | null {
  return p === 'high' || p === 'medium' || p === 'low' ? p : null
}

function normalizeTodos(list: unknown): Todo[] {
  if (!Array.isArray(list)) return []
  const out: Todo[] = []
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') continue
    const t = raw as Partial<Todo>
    const text = String(t.text ?? '').trim()
    if (!text) continue
    const done = !!t.done
    const createdAt = typeof t.createdAt === 'number' ? t.createdAt : Date.now()
    out.push({
      id: typeof t.id === 'string' && t.id ? t.id : uid(),
      text,
      done,
      createdAt,
      priority: normalizePriority(t.priority),
      dueDate: typeof t.dueDate === 'string' && DATE_RE.test(t.dueDate) ? t.dueDate : null,
      doneAt: typeof t.doneAt === 'number' ? t.doneAt : done ? createdAt : null,
    })
  }
  return out
}

function normalizeArchive(list: unknown): ArchivedTodo[] {
  if (!Array.isArray(list)) return []
  const out: ArchivedTodo[] = []
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') continue
    const a = raw as Partial<ArchivedTodo>
    const text = String(a.text ?? '').trim()
    if (!text) continue
    out.push({
      id: typeof a.id === 'string' && a.id ? a.id : uid(),
      text,
      priority: normalizePriority(a.priority),
      dueDate: typeof a.dueDate === 'string' && DATE_RE.test(a.dueDate) ? a.dueDate : null,
      createdAt: typeof a.createdAt === 'number' ? a.createdAt : Date.now(),
      doneAt: typeof a.doneAt === 'number' ? a.doneAt : null,
      archivedAt: typeof a.archivedAt === 'number' ? a.archivedAt : Date.now(),
    })
  }
  return out
}

function toArchived(t: Todo, now: number): ArchivedTodo {
  return {
    id: t.id,
    text: t.text,
    priority: t.priority ?? null,
    dueDate: t.dueDate ?? null,
    createdAt: t.createdAt,
    doneAt: t.doneAt ?? now,
    archivedAt: now,
  }
}

const defaultTodos: Todo[] = [
  { id: uid(), text: '整理今天最重要的 3 件事', done: false, createdAt: Date.now(), priority: 'high', dueDate: null, doneAt: null },
  { id: uid(), text: '查看最新的 AI / 开发资讯', done: false, createdAt: Date.now(), priority: null, dueDate: null, doneAt: null },
  { id: uid(), text: '给自己留 10 分钟休息', done: true, createdAt: Date.now(), priority: null, dueDate: null, doneAt: Date.now() },
]

const storedTodos = loadJSON<unknown>(STORAGE_KEYS.todos, null)
const todos = ref<Todo[]>(storedTodos == null ? defaultTodos : normalizeTodos(storedTodos))
const archive = ref<ArchivedTodo[]>(normalizeArchive(loadJSON<unknown>(STORAGE_KEYS.todoArchive, [])))
const todoDraft = ref('')
const showHistory = ref(false)

watch(todos, (v) => saveJSON(STORAGE_KEYS.todos, v), { deep: true })
watch(archive, (v) => saveJSON(STORAGE_KEYS.todoArchive, v), { deep: true })

/* ---------- CRUD ---------- */
function addTodo(): void {
  const text = todoDraft.value.trim()
  if (!text) return
  todos.value.unshift({ id: uid(), text, done: false, createdAt: Date.now(), priority: null, dueDate: null, doneAt: null })
  todoDraft.value = ''
}

function toggleTodo(id: string): void {
  const t = todos.value.find((x) => x.id === id)
  if (!t) return
  t.done = !t.done
  t.doneAt = t.done ? Date.now() : null
}

function removeTodo(id: string): void {
  todos.value = todos.value.filter((x) => x.id !== id)
}

/* ---------- priority / due date ---------- */
function cyclePriority(id: string): void {
  const t = todos.value.find((x) => x.id === id)
  if (!t) return
  const idx = PRIORITY_CYCLE.indexOf(t.priority ?? null)
  t.priority = PRIORITY_CYCLE[(idx + 1) % PRIORITY_CYCLE.length]
}

function priorityTitle(p: Priority | null | undefined): string {
  return `优先级：${p ? PRIORITY_LABEL[p] : '无'}（点击切换）`
}

function setDueDate(id: string, e: Event): void {
  const t = todos.value.find((x) => x.id === id)
  if (!t) return
  const v = (e.target as HTMLInputElement).value
  t.dueDate = DATE_RE.test(v) ? v : null
}

function dueInfo(todo: Todo): { label: string; cls: string } | null {
  if (!todo.dueDate) return null
  const today = todayKey.value
  const diff = Math.round((parseDateKey(todo.dueDate).getTime() - parseDateKey(today).getTime()) / 86400000)
  if (diff < 0) {
    if (todo.done) return { label: `${-diff} 天前`, cls: 'normal' }
    return { label: `逾期 ${-diff} 天`, cls: 'overdue' }
  }
  if (diff === 0) return { label: '今天', cls: todo.done ? 'normal' : 'today' }
  if (diff === 1) return { label: '明天', cls: todo.done ? 'normal' : 'soon' }
  const d = parseDateKey(todo.dueDate)
  return { label: `${d.getMonth() + 1}月${d.getDate()}日`, cls: 'normal' }
}

/* ---------- archive ---------- */
function archiveDone(): void {
  const done = todos.value.filter((t) => t.done)
  if (done.length === 0) return
  const now = Date.now()
  archive.value = [...done.map((t) => toArchived(t, now)), ...archive.value]
  todos.value = todos.value.filter((t) => !t.done)
  showHistory.value = true
}

/** Move yesterday's (or older) completed todos into the archive. */
function archiveStaleDone(): void {
  const today = dateKey()
  const isStale = (t: Todo) => t.done && dateKey(t.doneAt ?? t.createdAt) < today
  const stale = todos.value.filter(isStale)
  if (stale.length === 0) return
  const now = Date.now()
  archive.value = [...stale.map((t) => toArchived(t, now)), ...archive.value]
  todos.value = todos.value.filter((t) => !isStale(t))
}

function removeArchived(id: string): void {
  archive.value = archive.value.filter((a) => a.id !== id)
}

function restoreArchived(id: string): void {
  const item = archive.value.find((a) => a.id === id)
  if (!item) return
  todos.value.unshift({
    id: uid(),
    text: item.text,
    done: false,
    createdAt: Date.now(),
    priority: item.priority ?? null,
    dueDate: null,
    doneAt: null,
  })
  archive.value = archive.value.filter((a) => a.id !== id)
}

const archivedGroups = computed(() => {
  const today = todayKey.value
  const groups = new Map<string, ArchivedTodo[]>()
  for (const a of archive.value) {
    const key = dateKey(a.doneAt ?? a.archivedAt)
    const list = groups.get(key)
    if (list) list.push(a)
    else groups.set(key, [a])
  }
  return [...groups.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([date, items]) => ({ date, label: friendlyDate(date, today), items }))
})

/* ---------- stats ---------- */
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

const streakDays = computed(() => {
  const days = new Set<string>()
  for (const a of archive.value) days.add(dateKey(a.doneAt ?? a.archivedAt))
  for (const t of todos.value) if (t.done) days.add(dateKey(t.doneAt ?? Date.now()))
  const today = todayKey.value
  const cursor = parseDateKey(today)
  if (!days.has(today)) cursor.setDate(cursor.getDate() - 1)
  let n = 0
  while (days.has(dateKey(cursor))) {
    n += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return n
})

const todoFooterHint = computed(() => {
  const parts: string[] = []
  if (todos.value.length) parts.push(`共 ${todos.value.length} 项`)
  if (streakDays.value > 0) parts.push(`连续 ${streakDays.value} 天`)
  return parts.join(' · ')
})

/* ---------- drag to reorder (pointer events: mouse + touch) ---------- */
const dragId = ref<string | null>(null)
const dropTargetId = ref<string | null>(null)
const dropPos = ref<'before' | 'after'>('before')
let dragPointerId: number | null = null

function startDrag(id: string, e: PointerEvent): void {
  if (e.pointerType === 'mouse' && e.button !== 0) return
  dragId.value = id
  dragPointerId = e.pointerId
  dropTargetId.value = null
  dropPos.value = 'before'
  try {
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  } catch {
    /* pointer capture is optional */
  }
  e.preventDefault()
}

function moveDrag(e: PointerEvent): void {
  if (!dragId.value || e.pointerId !== dragPointerId) return
  const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null
  const row = el?.closest('.todo-item') as HTMLElement | null
  const targetId = row?.dataset.todoId ?? null
  if (!row || !targetId || targetId === dragId.value) {
    dropTargetId.value = null
    return
  }
  const rect = row.getBoundingClientRect()
  dropTargetId.value = targetId
  dropPos.value = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
}

function endDrag(e?: PointerEvent): void {
  if (e && dragPointerId !== null && e.pointerId !== dragPointerId) return
  const from = dragId.value
  const target = dropTargetId.value
  const pos = dropPos.value
  if (from && target && from !== target) {
    const list = [...todos.value]
    const fi = list.findIndex((t) => t.id === from)
    if (fi >= 0) {
      const [moved] = list.splice(fi, 1)
      let ti = list.findIndex((t) => t.id === target)
      if (ti >= 0) {
        if (pos === 'after') ti += 1
        list.splice(ti, 0, moved)
        todos.value = list
      }
    }
  }
  dragId.value = null
  dropTargetId.value = null
  dragPointerId = null
}

// Roll over at midnight: archive stale completed todos
watch(todayKey, () => archiveStaleDone())

export function useTodos() {
  return {
    todos,
    archive,
    todoDraft,
    showHistory,
    addTodo,
    toggleTodo,
    removeTodo,
    cyclePriority,
    priorityTitle,
    setDueDate,
    dueInfo,
    archiveDone,
    archiveStaleDone,
    removeArchived,
    restoreArchived,
    archivedGroups,
    doneCount,
    progressPercent,
    progressHint,
    streakDays,
    todoFooterHint,
    dragId,
    dropTargetId,
    dropPos,
    startDrag,
    moveDrag,
    endDrag,
  }
}
