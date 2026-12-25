import { computed, ref, watch } from 'vue'
import type { PomoPhase, Todo } from '../types'
import { dateKey } from '../utils/date'
import { playChime, requestNotifyPermission, sendNotification } from '../utils/notify'
import { loadJSON, saveJSON, STORAGE_KEYS } from '../utils/storage'
import { useClock } from './useClock'

export const FOCUS_SECONDS = 25 * 60
export const BREAK_SECONDS = 5 * 60

const { now, todayKey } = useClock()

const pomoPhase = ref<PomoPhase>('idle')
const pomoRunning = ref(false)
const pomoRemain = ref(0)
const pomoTotal = ref(0)
const pomoEndAt = ref(0)
const pomoTaskId = ref<string | null>(null)
const pomoTaskText = ref('')
const pomoDate = ref(dateKey())
const pomoCount = ref(0)

{
  const saved = loadJSON<{ date?: string; count?: number }>(STORAGE_KEYS.pomodoro, { date: '', count: 0 })
  if (saved && saved.date === pomoDate.value && typeof saved.count === 'number' && saved.count > 0) {
    pomoCount.value = Math.floor(saved.count)
  }
}

const pomoRemainLabel = computed(() => {
  const m = Math.floor(pomoRemain.value / 60)
  const s = pomoRemain.value % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
})

const pomoPercent = computed(() => {
  if (!pomoTotal.value) return 0
  return Math.min(100, Math.max(0, ((pomoTotal.value - pomoRemain.value) / pomoTotal.value) * 100))
})

function persistPomoCount(): void {
  saveJSON(STORAGE_KEYS.pomodoro, { date: pomoDate.value, count: pomoCount.value })
}

function resetPomoDay(): void {
  pomoDate.value = dateKey()
  pomoCount.value = 0
  persistPomoCount()
}

function startFocus(todo?: Todo): void {
  if (todo) {
    pomoTaskId.value = todo.id
    pomoTaskText.value = todo.text
  } else if (!pomoTaskText.value) {
    pomoTaskId.value = null
    pomoTaskText.value = '自由专注'
  }
  pomoPhase.value = 'focus'
  pomoRunning.value = true
  pomoTotal.value = FOCUS_SECONDS
  pomoRemain.value = FOCUS_SECONDS
  pomoEndAt.value = Date.now() + FOCUS_SECONDS * 1000
  requestNotifyPermission()
}

function togglePomoRun(): void {
  if (pomoPhase.value === 'idle') return
  if (pomoRunning.value) {
    pomoRemain.value = Math.max(0, Math.ceil((pomoEndAt.value - Date.now()) / 1000))
    pomoRunning.value = false
  } else {
    if (pomoRemain.value <= 0) return
    pomoEndAt.value = Date.now() + pomoRemain.value * 1000
    pomoRunning.value = true
  }
}

function stopPomo(): void {
  pomoPhase.value = 'idle'
  pomoRunning.value = false
  pomoRemain.value = 0
  pomoTotal.value = 0
  pomoEndAt.value = 0
  pomoTaskId.value = null
  pomoTaskText.value = ''
}

function finishPomoSession(): void {
  if (pomoPhase.value === 'focus') {
    const today = dateKey()
    if (pomoDate.value !== today) {
      pomoDate.value = today
      pomoCount.value = 0
    }
    pomoCount.value += 1
    persistPomoCount()
    playChime(2)
    sendNotification('专注完成', `「${pomoTaskText.value}」已完成 25 分钟专注，休息 5 分钟吧。`)
    pomoPhase.value = 'break'
    pomoRunning.value = true
    pomoTotal.value = BREAK_SECONDS
    pomoRemain.value = BREAK_SECONDS
    pomoEndAt.value = Date.now() + BREAK_SECONDS * 1000
  } else {
    playChime(1)
    sendNotification('休息结束', '准备好后，点任意待办的专注按钮开始下一轮。')
    stopPomo()
  }
}

function tickPomo(): void {
  if (pomoPhase.value === 'idle' || !pomoRunning.value) return
  const remain = Math.max(0, Math.ceil((pomoEndAt.value - Date.now()) / 1000))
  if (remain !== pomoRemain.value) pomoRemain.value = remain
  if (remain <= 0) finishPomoSession()
}

// The shared 1s clock ref drives the countdown (no extra timer needed)
watch(now, () => tickPomo())

// Keep the browser tab title in sync with the timer
watch(
  [pomoPhase, pomoRunning, pomoRemain],
  () => {
    if (pomoPhase.value === 'idle') {
      document.title = '个人工作台'
      return
    }
    const state = !pomoRunning.value ? '已暂停' : pomoPhase.value === 'focus' ? '专注中' : '休息中'
    document.title = `${pomoRemainLabel.value} ${state} · 个人工作台`
  },
  { immediate: true },
)

watch(todayKey, () => {
  if (pomoDate.value !== dateKey()) resetPomoDay()
})

export function usePomodoro() {
  return {
    pomoPhase,
    pomoRunning,
    pomoRemain,
    pomoTotal,
    pomoTaskId,
    pomoTaskText,
    pomoCount,
    pomoRemainLabel,
    pomoPercent,
    startFocus,
    togglePomoRun,
    stopPomo,
  }
}
