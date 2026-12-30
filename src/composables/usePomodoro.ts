import { computed, ref, watch } from 'vue'
import type { PomoPhase, Todo } from '../types'
import { dateKey } from '../utils/date'
import { playChime, requestNotifyPermission, sendNotification } from '../utils/notify'
import { loadJSON, saveJSON, STORAGE_KEYS } from '../utils/storage'
import { useClock } from './useClock'

export const FOCUS_SECONDS = 25 * 60
export const BREAK_SECONDS = 5 * 60
export const FOCUS_MINUTES_RANGE = { min: 1, max: 180, fallback: 25 }
export const BREAK_MINUTES_RANGE = { min: 1, max: 60, fallback: 5 }

function sanitizeMinutes(value: unknown, range: { min: number; max: number; fallback: number }): number {
  const n = Math.round(Number(value))
  if (!Number.isFinite(n) || n <= 0) return range.fallback
  return Math.min(range.max, Math.max(range.min, n))
}

const savedSettings = loadJSON<{ focusMinutes?: number; breakMinutes?: number }>(
  STORAGE_KEYS.pomodoroSettings,
  {},
)
const focusMinutes = ref(sanitizeMinutes(savedSettings?.focusMinutes, FOCUS_MINUTES_RANGE))
const breakMinutes = ref(sanitizeMinutes(savedSettings?.breakMinutes, BREAK_MINUTES_RANGE))

function setFocusMinutes(value: unknown): void {
  focusMinutes.value = sanitizeMinutes(value, FOCUS_MINUTES_RANGE)
}
function setBreakMinutes(value: unknown): void {
  breakMinutes.value = sanitizeMinutes(value, BREAK_MINUTES_RANGE)
}
watch([focusMinutes, breakMinutes], ([focus, rest]) => {
  saveJSON(STORAGE_KEYS.pomodoroSettings, { focusMinutes: focus, breakMinutes: rest })
})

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

const pomoHistory = ref<Record<string, number>>(
  loadJSON<Record<string, number>>(STORAGE_KEYS.pomodoroHistory, {}),
)

{
  const saved = loadJSON<{ date?: string; count?: number }>(STORAGE_KEYS.pomodoro, { date: '', count: 0 })
  if (saved && saved.date === pomoDate.value && typeof saved.count === 'number' && saved.count > 0) {
    pomoCount.value = Math.floor(saved.count)
    if (!pomoHistory.value[pomoDate.value]) {
      pomoHistory.value = { ...pomoHistory.value, [pomoDate.value]: pomoCount.value }
      saveJSON(STORAGE_KEYS.pomodoroHistory, pomoHistory.value)
    }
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
  pomoHistory.value = { ...pomoHistory.value, [pomoDate.value]: pomoCount.value }
  // 保留最近 60 天记录，避免无限膨胀
  const keys = Object.keys(pomoHistory.value).sort()
  if (keys.length > 60) {
    const trimmed: Record<string, number> = {}
    for (const k of keys.slice(-60)) trimmed[k] = pomoHistory.value[k]
    pomoHistory.value = trimmed
  }
  saveJSON(STORAGE_KEYS.pomodoroHistory, pomoHistory.value)
}

function resetPomoDay(): void {
  pomoDate.value = dateKey()
  pomoCount.value = 0
  saveJSON(STORAGE_KEYS.pomodoro, { date: pomoDate.value, count: pomoCount.value })
}

function startFocus(todo?: Todo): void {
  if (todo) {
    pomoTaskId.value = todo.id
    pomoTaskText.value = todo.text
  } else if (!pomoTaskText.value) {
    pomoTaskId.value = null
    pomoTaskText.value = '自由专注'
  }
  const focusSeconds = focusMinutes.value * 60
  pomoPhase.value = 'focus'
  pomoRunning.value = true
  pomoTotal.value = focusSeconds
  pomoRemain.value = focusSeconds
  pomoEndAt.value = Date.now() + focusSeconds * 1000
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
    const focusMin = Math.round((pomoTotal.value || focusMinutes.value * 60) / 60)
    const breakMin = breakMinutes.value
    sendNotification('专注完成', `「${pomoTaskText.value}」已完成 ${focusMin} 分钟专注，休息 ${breakMin} 分钟吧。`)
    const breakSeconds = breakMin * 60
    pomoPhase.value = 'break'
    pomoRunning.value = true
    pomoTotal.value = breakSeconds
    pomoRemain.value = breakSeconds
    pomoEndAt.value = Date.now() + breakSeconds * 1000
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
    pomoHistory,
    pomoRemainLabel,
    pomoPercent,
    focusMinutes,
    breakMinutes,
    setFocusMinutes,
    setBreakMinutes,
    startFocus,
    togglePomoRun,
    stopPomo,
  }
}
