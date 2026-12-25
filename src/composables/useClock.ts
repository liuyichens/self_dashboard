import { computed, ref } from 'vue'
import { dateKey, pad2, weekdayLabel } from '../utils/date'

const now = ref(new Date())

if (typeof window !== 'undefined') {
  window.setInterval(() => {
    now.value = new Date()
  }, 1000)
}

const todayKey = computed(() => dateKey(now.value))
const timeHM = computed(() => `${pad2(now.value.getHours())}:${pad2(now.value.getMinutes())}`)
const timeSec = computed(() => pad2(now.value.getSeconds()))
const dateLabel = computed(() => {
  const d = now.value
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${weekdayLabel(d)}`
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

export function useClock() {
  return { now, todayKey, timeHM, timeSec, dateLabel, greeting, greetingEyebrow }
}
