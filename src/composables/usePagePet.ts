import { computed, ref, watch } from 'vue'
import type { PagePetState, PetPosition, PetVariant } from '../types'
import { sendNotification } from '../utils/notify'
import { loadJSON, saveJSON, STORAGE_KEYS } from '../utils/storage'
import { useClock } from './useClock'
import { usePomodoro } from './usePomodoro'
import { useTodos } from './useTodos'

const PET_KEY = STORAGE_KEYS.pet
const POS_KEY = STORAGE_KEYS.petPos
const VARIANT_KEY = STORAGE_KEYS.petVariant
const HIDDEN_KEY = STORAGE_KEYS.petHidden
const REMINDER_KEY = STORAGE_KEYS.hourlyReminder
const TICK_MS = 20_000

export const PET_VARIANT_OPTIONS: { value: PetVariant; label: string; desc: string }[] = [
  { value: 'vector', label: '矢量', desc: '扁平卡通 SVG，随主题变色' },
  { value: 'pixel', label: '像素', desc: '像素风逐帧动画桌宠' },
  { value: 'photo', label: '写实', desc: '精修写实猫「皮皮九」' },
]

function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value))
}

function pickOne<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)]
}

const FEED_LINES = ['啊呜啊呜，谢谢投喂！', '是小鱼干的味道！最喜欢你了。', '吃饱饱，力气满满！']
const PLAY_LINES = ['追到毛线球啦！', '再来一次，再来一次！', '和你玩最开心了。']
const PET_LINES = ['呼噜呼噜…好舒服。', '再摸摸头嘛。', '今天也辛苦啦，抱抱你。']
const HUNGRY_LINES = ['肚子咕咕叫了，想吃小鱼干…', '有没有好吃的呀？']
const TIRED_LINES = ['好困呀，让我睡一会儿…', '眼皮在打架了…']
const SLEEP_LINES = ['晚安，做个好梦…', '呼…呼…']
const WAKE_LINES = ['睡饱啦，精神满满！', '伸个懒腰，早上好！']
const FOCUS_PET_LINES = ['专心做事的样子最棒了，我在旁边陪着你。', '专注中～我安静地陪你。', '加油，我守着你呢。']
const BREAK_PET_LINES = ['辛苦了，休息一下吧。', '站起来走走，看看远处吧。', '休息时间，摸摸我放松一下。']
const HOURLY_REMINDERS = [
  '整点啦！起来伸个懒腰，喝杯水，让眼睛休息一下吧～',
  '叮咚～又过了一个小时，站起来走两步，记得喝水哦。',
  '整点休息提醒：看看远处，活动一下肩颈，补充一点水分吧。',
  '咕噜咕噜～该喝水啦！顺便起身放松一分钟吧。',
]

const { pomoPhase, pomoRunning, pomoRemainLabel, pomoPercent, pomoTaskText } = usePomodoro()
const { now } = useClock()
const { todos, doneCount } = useTodos()

export type PetPomoMode = 'idle' | 'focus' | 'focus-paused' | 'break' | 'break-paused'

function loadInitialVariant(): PetVariant {
  const raw = loadJSON<unknown>(VARIANT_KEY, 'vector')
  if (raw === 'vector' || raw === 'pixel' || raw === 'photo') return raw
  return 'vector'
}

const petVariant = ref<PetVariant>(loadInitialVariant())
const petHidden = ref<boolean>(loadJSON<boolean>(HIDDEN_KEY, false))

function setPetVariant(v: PetVariant): void {
  petVariant.value = v
  saveJSON(VARIANT_KEY, v)
  const label = PET_VARIANT_OPTIONS.find((o) => o.value === v)?.label ?? v
  say(`已切换为「${label}」版皮皮九～`)
}

function setPetHidden(hidden: boolean): void {
  petHidden.value = hidden
  saveJSON(HIDDEN_KEY, hidden)
  if (hidden) panelOpen.value = false
  else say('我回来陪你啦！')
}

function togglePetHidden(): void {
  setPetHidden(!petHidden.value)
}

function loadInitialState(): PagePetState {
  const now = Date.now()
  const raw = loadJSON<Partial<PagePetState>>(PET_KEY, {})
  const state: PagePetState = {
    hunger: clamp(typeof raw.hunger === 'number' ? raw.hunger : 82),
    mood: clamp(typeof raw.mood === 'number' ? raw.mood : 86),
    energy: clamp(typeof raw.energy === 'number' ? raw.energy : 78),
    affinity: Math.max(0, typeof raw.affinity === 'number' ? raw.affinity : 0),
    sleeping: !!raw.sleeping,
    lastTick: typeof raw.lastTick === 'number' && raw.lastTick > 0 ? raw.lastTick : now,
  }
  return decay(state, now)
}

/** 按离线时长衰减 / 恢复状态（离线最多按 12 小时计算，避免回来直接饿扁） */
function decay(state: PagePetState, now = Date.now()): PagePetState {
  const elapsedMin = Math.min(720, Math.max(0, (now - state.lastTick) / 60_000))
  if (elapsedMin <= 0) return { ...state, lastTick: now }
  const next: PagePetState = { ...state, lastTick: now }
  if (next.sleeping) {
    next.energy = clamp(next.energy + elapsedMin * 2.2)
    next.hunger = clamp(next.hunger - elapsedMin * 0.16)
  } else {
    next.hunger = clamp(next.hunger - elapsedMin * 0.42)
    next.mood = clamp(next.mood - elapsedMin * 0.3 - (next.hunger < 20 ? elapsedMin * 0.25 : 0))
    next.energy = clamp(next.energy - elapsedMin * 0.32)
  }
  return next
}

const state = ref<PagePetState>(loadInitialState())
const position = ref<PetPosition | null>(null)
{
  const raw = loadJSON<Partial<PetPosition> | null>(POS_KEY, null)
  if (raw && typeof raw.x === 'number' && typeof raw.y === 'number' && Number.isFinite(raw.x) && Number.isFinite(raw.y)) {
    position.value = { x: raw.x, y: raw.y }
  }
}

const panelOpen = ref(false)
const speech = ref('')
const happy = ref(false)
const reminderEnabled = ref<boolean>(loadJSON<boolean>(REMINDER_KEY, true))
const notifyPermission = ref<NotificationPermission | 'unsupported'>(
  typeof Notification === 'undefined' ? 'unsupported' : Notification.permission,
)
let lastHourKey = ''
function hourKeyOf(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}-${date.getHours()}`
}
let lastReminderText = ''
const hearts = ref<{ id: number; char: string; offset: number; delay: number }[]>([])
let speechTimer: number | undefined
let happyTimer: number | undefined
let heartId = 0
let loopStarted = false

const level = computed(() => Math.floor(state.value.affinity / 20) + 1)

const pomoMode = computed<PetPomoMode>(() => {
  if (pomoPhase.value === 'idle') return 'idle'
  if (pomoPhase.value === 'focus') return pomoRunning.value ? 'focus' : 'focus-paused'
  return pomoRunning.value ? 'break' : 'break-paused'
})
const pomoActive = computed(() => pomoMode.value !== 'idle')
const pomoBusy = computed(() => pomoMode.value === 'focus' || pomoMode.value === 'break')
const pomoTitle = computed(() => {
  switch (pomoMode.value) {
    case 'focus':
      return '专注中'
    case 'focus-paused':
      return '专注已暂停'
    case 'break':
      return '休息中'
    case 'break-paused':
      return '休息已暂停'
    default:
      return ''
  }
})

const statusHint = computed(() => {
  if (pomoMode.value === 'focus') return `专注中 · 还剩 ${pomoRemainLabel.value}`
  if (pomoMode.value === 'focus-paused') return '专注已暂停'
  if (pomoMode.value === 'break') return `休息中 · 还剩 ${pomoRemainLabel.value}`
  if (pomoMode.value === 'break-paused') return '休息已暂停'
  if (state.value.sleeping) return '正在睡觉，精力恢复中…'
  if (state.value.hunger < 20) return '肚子饿了，需要喂食'
  if (state.value.energy < 20) return '有点困了，需要休息'
  if (state.value.mood < 30) return '心情不太好，陪它玩一会儿吧'
  if (state.value.hunger < 45) return '有点饿了'
  if (state.value.energy < 40) return '看起来有些疲倦'
  return '状态很好，悠哉悠哉'
})

// 番茄钟状态切换时给宠物对应的陪伴反馈
watch([pomoPhase, pomoRunning], ([phase, running], [oldPhase, oldRunning]) => {
  if (phase === 'focus' && running && (oldPhase !== 'focus' || !oldRunning)) {
    if (state.value.sleeping) {
      state.value = { ...state.value, sleeping: false }
      persist()
    }
    say('开始专注啦，我会安静陪着你。')
  } else if (phase === 'break' && running) {
    state.value = {
      ...state.value,
      mood: clamp(state.value.mood + 6),
      affinity: state.value.affinity + 3,
    }
    persist()
    setHappy()
    addHearts(4)
    say('专注完成！好感度 +3，休息一下看看远处吧。')
  } else if (phase === 'idle' && oldPhase && oldPhase !== 'idle') {
    say('这一轮结束啦，辛苦你啦。')
  }
})

// 完成待办时给予宠物庆祝反馈
const TODO_DONE_LINES = ['又搞定一项！好感度 +2～', '太棒啦，给你撒花！', '效率满满，小鱼干先记账上！']
let lastDoneCount = doneCount.value
watch(doneCount, (cur, prev) => {
  if (cur > prev && cur > lastDoneCount) {
    state.value = {
      ...state.value,
      mood: clamp(state.value.mood + 5),
      affinity: state.value.affinity + 2,
    }
    persist()
    if (!state.value.sleeping && !petHidden.value) {
      setHappy()
      addHearts(3)
      say(pickOne(TODO_DONE_LINES))
    }
  }
  lastDoneCount = cur
})

function persist(): void {
  saveJSON(PET_KEY, state.value)
}

function pickReminder(): string {
  let text = pickOne(HOURLY_REMINDERS)
  if (text === lastReminderText) {
    text = HOURLY_REMINDERS[(HOURLY_REMINDERS.indexOf(text) + 1) % HOURLY_REMINDERS.length]
  }
  lastReminderText = text
  return text
}

function triggerHourlyReminder(): void {
  if (!reminderEnabled.value) return
  const text = pickReminder()
  panelOpen.value = false
  say(text)
  sendNotification('整点休息提醒', text)
}

function setReminderEnabled(value: boolean): void {
  reminderEnabled.value = value
  saveJSON(REMINDER_KEY, value)
  if (value) {
    if (notifyPermission.value === 'default') {
      enableNotifications()
    }
    lastHourKey = hourKeyOf(new Date())
    say('已开启整点提醒，到点我会叫你休息喝水～')
  } else {
    say('已关闭整点提醒。')
  }
}

function enableNotifications(): void {
  if (typeof Notification === 'undefined') {
    notifyPermission.value = 'unsupported'
    return
  }
  if (Notification.permission === 'granted') {
    notifyPermission.value = 'granted'
    return
  }
  Notification.requestPermission()
    .then((permission) => {
      notifyPermission.value = permission
      if (permission === 'granted') say('浏览器通知已开启，整点提醒不会错过啦。')
      else if (permission === 'denied') say('通知被浏览器禁用了，但我还会在页面上提醒你。')
    })
    .catch(() => {
      /* ignore */
    })
}

watch(now, (date) => {
  const key = hourKeyOf(date)
  if (!lastHourKey) {
    lastHourKey = key
    return
  }
  if (key === lastHourKey) return
  lastHourKey = key
  triggerHourlyReminder()
})

function say(text: string): void {
  speech.value = text
  if (speechTimer) window.clearTimeout(speechTimer)
  speechTimer = window.setTimeout(() => {
    speech.value = ''
    speechTimer = undefined
  }, 3600)
}

function setHappy(): void {
  happy.value = true
  if (happyTimer) window.clearTimeout(happyTimer)
  happyTimer = window.setTimeout(() => {
    happy.value = false
  }, 1400)
}

function addHearts(count = 3): void {
  for (let i = 0; i < count; i += 1) {
    heartId += 1
    const id = heartId
    hearts.value.push({
      id,
      char: pickOne(['♥', '❤', '✦']),
      offset: Math.round((Math.random() - 0.5) * 46),
      delay: i * 70,
    })
    window.setTimeout(() => {
      hearts.value = hearts.value.filter((h) => h.id !== id)
    }, 1100 + i * 70)
  }
}

function feed(): void {
  if (pomoBusy.value) {
    say(pomoMode.value === 'focus' ? '专注结束后再吃小鱼干吧，现在先专心～' : '先好好休息，等会儿再吃～')
    return
  }
  if (state.value.sleeping) {
    say('睡得正香呢…先不要吵醒我呀。')
    return
  }
  if (state.value.hunger >= 98) {
    say('已经吃得很饱啦，谢谢！')
    return
  }
  const wasHungry = state.value.hunger < 45
  state.value = {
    ...state.value,
    hunger: clamp(state.value.hunger + 28),
    mood: clamp(state.value.mood + 6),
    energy: clamp(state.value.energy + 2),
    affinity: state.value.affinity + 2,
  }
  persist()
  setHappy()
  addHearts(3)
  say(wasHungry ? FEED_LINES[0] : pickOne(FEED_LINES))
}

function play(): void {
  if (pomoBusy.value) {
    say(pomoMode.value === 'focus' ? '嘘，正在专注呢，等会儿再陪你玩。' : '先休息一下，等会儿再玩。')
    return
  }
  if (state.value.sleeping) {
    say('嘘…我在睡觉呢，睡醒再陪你玩。')
    return
  }
  if (state.value.energy < 15) {
    say(pickOne(TIRED_LINES))
    return
  }
  state.value = {
    ...state.value,
    hunger: clamp(state.value.hunger - 8),
    mood: clamp(state.value.mood + 22),
    energy: clamp(state.value.energy - 12),
    affinity: state.value.affinity + 3,
  }
  persist()
  setHappy()
  addHearts(4)
  say(pickOne(PLAY_LINES))
}

function pet(): void {
  if (pomoMode.value === 'focus') {
    state.value = { ...state.value, mood: clamp(state.value.mood + 3), affinity: state.value.affinity + 1 }
    persist()
    addHearts(1)
    say(pickOne(FOCUS_PET_LINES))
    return
  }
  if (pomoMode.value === 'break') {
    state.value = { ...state.value, mood: clamp(state.value.mood + 4), affinity: state.value.affinity + 1 }
    persist()
    addHearts(2)
    say(pickOne(BREAK_PET_LINES))
    return
  }
  if (state.value.sleeping) {
    say('嘘…我在睡觉呢，轻轻拍拍就好。')
    return
  }
  state.value = {
    ...state.value,
    mood: clamp(state.value.mood + 7),
    affinity: state.value.affinity + 1,
  }
  persist()
  setHappy()
  addHearts(2)
  if (state.value.hunger < 20) say(pickOne(HUNGRY_LINES))
  else if (state.value.energy < 20) say(pickOne(TIRED_LINES))
  else say(pickOne(PET_LINES))
}

function toggleSleep(): void {
  if (pomoBusy.value) {
    say(pomoMode.value === 'focus' ? '我还要陪着你专注呢，不能睡。' : '休息时间要好好放松，不睡啦。')
    return
  }
  if (state.value.sleeping) {
    state.value = { ...state.value, sleeping: false }
    persist()
    addHearts(1)
    say(pickOne(WAKE_LINES))
  } else {
    state.value = { ...state.value, sleeping: true }
    persist()
    say(pickOne(SLEEP_LINES))
  }
}

function togglePanel(): void {
  panelOpen.value = !panelOpen.value
}

function closePanel(): void {
  panelOpen.value = false
}

function setPosition(pos: PetPosition): void {
  position.value = pos
  saveJSON(POS_KEY, pos)
}

function greet(): void {
  if (speech.value || petHidden.value) return
  if (!lastHourKey) lastHourKey = hourKeyOf(new Date())
  const s = state.value
  const hour = new Date().getHours()
  if (s.sleeping) return
  if (s.hunger < 20) {
    say(pickOne(HUNGRY_LINES))
    return
  }
  const left = todos.value.filter((t) => !t.done).length
  const todoTail = left > 0 ? `还有 ${left} 项待办等着我们～` : '今天待办都清空啦！'
  if (hour < 6) say(`这么晚还没睡呀，我陪你一会儿。`)
  else if (hour < 12) say(`早上好！${todoTail}`)
  else if (hour < 18) say(`下午好！${todoTail}`)
  else say(`晚上好，辛苦一天啦。${left > 0 ? `还剩 ${left} 项。` : ''}`)
}

function startPetLoop(): void {
  if (loopStarted || typeof window === 'undefined') return
  loopStarted = true
  window.setInterval(() => {
    state.value = decay(state.value)
    persist()
  }, TICK_MS)
}

export function usePagePet() {
  return {
    state,
    position,
    panelOpen,
    speech,
    happy,
    hearts,
    level,
    statusHint,
    petVariant,
    setPetVariant,
    petHidden,
    setPetHidden,
    togglePetHidden,
    pomoMode,
    pomoActive,
    pomoTitle,
    pomoRemainLabel,
    pomoPercent,
    pomoTaskText,
    pomoPhase,
    reminderEnabled,
    notifyPermission,
    setReminderEnabled,
    enableNotifications,
    feed,
    play,
    pet,
    toggleSleep,
    togglePanel,
    closePanel,
    setPosition,
    greet,
    startPetLoop,
  }
}
