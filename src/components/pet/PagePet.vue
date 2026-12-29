<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { usePagePet } from '../../composables/usePagePet'

const PET_IMAGES = {
  sit: '/pet/sit.webp',
  sitBlink: '/pet/sit-blink.webp',
  paw: '/pet/paw.webp',
  groom: '/pet/groom.webp',
  sleep: '/pet/sleep.webp',
} as const

const {
  state,
  position,
  panelOpen,
  speech,
  happy,
  hearts,
  level,
  statusHint,
  pomoMode,
  pomoActive,
  pomoTitle,
  pomoRemainLabel,
  pomoPercent,
  pomoTaskText,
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
} = usePagePet()

const petRef = ref<HTMLElement | null>(null)
const licking = ref(false)
const lickTarget = ref<'paw' | 'fur'>('paw')
const blinking = ref(false)
const tiltX = ref(0)
const tiltY = ref(0)
let greetTimer: number | undefined
let blinkTimer: number | undefined
let blinkResetTimer: number | undefined
let lickTimer: number | undefined
let lickEndTimer: number | undefined

interface DragState {
  pointerId: number
  startX: number
  startY: number
  originX: number
  originY: number
  moved: boolean
}
let drag: DragState | null = null
let suppressClickUntil = 0

const pos = computed(() => position.value ?? { x: -999, y: -999 })

const petImage = computed(() => {
  if (state.value.sleeping) return PET_IMAGES.sleep
  if (licking.value) return lickTarget.value === 'paw' ? PET_IMAGES.paw : PET_IMAGES.groom
  return PET_IMAGES.sit
})

const isSit = computed(() => !state.value.sleeping && !licking.value)

const figureClasses = computed(() => ({
  'is-sleeping': state.value.sleeping,
  'is-happy': happy.value,
  'is-hungry': state.value.hunger < 20 && !state.value.sleeping,
  'is-focus': pomoMode.value === 'focus' || pomoMode.value === 'focus-paused',
  'is-break': pomoMode.value === 'break' || pomoMode.value === 'break-paused',
  'is-pomo-paused': pomoMode.value === 'focus-paused' || pomoMode.value === 'break-paused',
  'is-licking': licking.value,
  'is-blinking': blinking.value,
}))
const petAriaLabel = computed(() => `页面宠物皮皮九：${statusHint.value}`)

function clampPosition(p: { x: number; y: number }): { x: number; y: number } {
  const size = window.innerWidth <= 720 ? 112 : 136
  const margin = 10
  const maxX = Math.max(margin, window.innerWidth - size - margin)
  const maxY = Math.max(56, window.innerHeight - size - 56)
  return {
    x: Math.min(maxX, Math.max(margin, p.x)),
    y: Math.min(maxY, Math.max(56, p.y)),
  }
}

function defaultPosition(): { x: number; y: number } {
  return clampPosition({ x: window.innerWidth - 156, y: window.innerHeight - 230 })
}

function onResize(): void {
  if (position.value) setPosition(clampPosition(position.value))
}

function scheduleBlink(): void {
  if (blinkTimer) window.clearTimeout(blinkTimer)
  blinkTimer = window.setTimeout(() => {
    blinkTimer = undefined
    if (state.value.sleeping) {
      scheduleBlink()
      return
    }
    blinking.value = true
    blinkResetTimer = window.setTimeout(() => {
      blinkResetTimer = undefined
      blinking.value = false
      scheduleBlink()
    }, 150)
  }, 2400 + Math.random() * 3600)
}

function clearLickTimers(): void {
  if (lickTimer) {
    window.clearTimeout(lickTimer)
    lickTimer = undefined
  }
  if (lickEndTimer) {
    window.clearTimeout(lickEndTimer)
    lickEndTimer = undefined
  }
}

function stopLicking(): void {
  licking.value = false
  clearLickTimers()
}

function scheduleLick(): void {
  if (lickTimer) window.clearTimeout(lickTimer)
  lickTimer = window.setTimeout(() => {
    lickTimer = undefined
    const busy =
      state.value.sleeping ||
      panelOpen.value ||
      pomoMode.value === 'focus' ||
      pomoMode.value === 'focus-paused'
    if (busy) {
      scheduleLick()
      return
    }
    const target = Math.random() < 0.55 ? 'paw' : 'fur'
    triggerLick(target, target === 'paw' ? 2800 : 3200)
  }, 9000 + Math.random() * 12000)
}

function triggerLick(target: 'paw' | 'fur', duration: number): void {
  if (state.value.sleeping) return
  clearLickTimers()
  lickTarget.value = target
  licking.value = true
  lickEndTimer = window.setTimeout(() => {
    licking.value = false
    lickEndTimer = undefined
    scheduleLick()
  }, duration)
}

watch(
  () => state.value.sleeping,
  (sleeping) => {
    if (sleeping) stopLicking()
  },
)

function onPointerDown(e: PointerEvent): void {
  if (e.pointerType === 'mouse' && e.button !== 0) return
  tiltX.value = 0
  tiltY.value = 0
  const base = position.value ?? defaultPosition()
  drag = {
    pointerId: e.pointerId,
    startX: e.clientX,
    startY: e.clientY,
    originX: base.x,
    originY: base.y,
    moved: false,
  }
  try {
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
  } catch {
    /* ignore */
  }
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('pointercancel', onPointerUp)
}

function onPointerMove(e: PointerEvent): void {
  if (!drag || e.pointerId !== drag.pointerId) return
  const dx = e.clientX - drag.startX
  const dy = e.clientY - drag.startY
  if (!drag.moved && Math.hypot(dx, dy) > 5) drag.moved = true
  if (drag.moved) {
    setPosition(clampPosition({ x: drag.originX + dx, y: drag.originY + dy }))
  }
}

function onPointerUp(): void {
  if (!drag) return
  const moved = drag.moved
  drag = null
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
  window.removeEventListener('pointercancel', onPointerUp)
  if (moved) suppressClickUntil = Date.now() + 140
}

/** 点击区域：头部摸头、前爪舔爪、身体/胸口舔毛、睡觉时点击唤醒 */
function onPetClick(e: MouseEvent): void {
  if (Date.now() < suppressClickUntil) return
  if (state.value.sleeping) {
    toggleSleep()
    return
  }
  if (e.detail === 0 || e.clientX === 0) {
    pet()
    return
  }
  const el = e.currentTarget as HTMLElement
  const rect = el.getBoundingClientRect()
  const x = (e.clientX - rect.left) / rect.width
  const y = (e.clientY - rect.top) / rect.height
  if (y < 0.5) {
    pet()
    return
  }
  if (y > 0.76 && x > 0.27 && x < 0.73) {
    triggerLick('paw', 3500)
    return
  }
  triggerLick('fur', 3500)
}

function onFigurePointerMove(e: PointerEvent): void {
  if (e.pointerType !== 'mouse' || drag) return
  const el = e.currentTarget as HTMLElement
  const rect = el.getBoundingClientRect()
  const px = (e.clientX - rect.left) / rect.width - 0.5
  const py = (e.clientY - rect.top) / rect.height - 0.5
  tiltY.value = Math.max(-7, Math.min(7, px * 14))
  tiltX.value = Math.max(-5, Math.min(5, -py * 10))
}

function onFigurePointerLeave(): void {
  if (drag) return
  tiltX.value = 0
  tiltY.value = 0
}

function onReminderToggle(e: Event): void {
  setReminderEnabled((e.target as HTMLInputElement).checked)
}

function onDocumentPointerDown(e: PointerEvent): void {
  if (!panelOpen.value) return
  if (petRef.value && !petRef.value.contains(e.target as Node)) closePanel()
}

function onKeydown(e: KeyboardEvent): void {
  if (e.key === 'Escape' && panelOpen.value) closePanel()
}

onMounted(() => {
  setPosition(clampPosition(position.value ?? defaultPosition()))
  startPetLoop()
  scheduleLick()
  scheduleBlink()
  greetTimer = window.setTimeout(greet, 1500)
  // 预加载各动作图片，切换时不闪烁
  for (const src of Object.values(PET_IMAGES)) {
    const img = new Image()
    img.src = src
  }
  window.addEventListener('resize', onResize)
  document.addEventListener('pointerdown', onDocumentPointerDown)
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  document.removeEventListener('pointerdown', onDocumentPointerDown)
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
  window.removeEventListener('pointercancel', onPointerUp)
  if (greetTimer) window.clearTimeout(greetTimer)
  if (blinkTimer) window.clearTimeout(blinkTimer)
  if (blinkResetTimer) window.clearTimeout(blinkResetTimer)
  clearLickTimers()
})
</script>

<template>
  <div
    ref="petRef"
    class="page-pet"
    :class="{ 'is-left': pos.x < 270, 'is-below': pos.y < 330 }"
    :style="{ left: `${pos.x}px`, top: `${pos.y}px` }"
  >
    <Transition name="pet-pop">
      <div v-if="speech && !panelOpen" class="pet-bubble" role="status">{{ speech }}</div>
    </Transition>

    <Transition name="pet-pop">
      <div v-if="pomoActive && !speech && !panelOpen" class="pet-pomo-badge" :class="`is-${pomoMode}`">
        <span class="pet-pomo-dot" aria-hidden="true"></span>
        <span>{{ pomoTitle }} {{ pomoRemainLabel }}</span>
      </div>
    </Transition>

    <button
      class="pet-figure"
      type="button"
      :class="figureClasses"
      :style="{ '--pet-tilt-x': `${tiltX}deg`, '--pet-tilt-y': `${tiltY}deg` }"
      :aria-label="petAriaLabel"
      title="点头部摸头 · 点前爪舔爪 · 点身体舔毛 · 睡觉时点击唤醒 · 按住拖动"
      @click="onPetClick"
      @pointerdown="onPointerDown"
      @pointermove="onFigurePointerMove"
      @pointerleave="onFigurePointerLeave"
    >
      <span class="pet-hearts" aria-hidden="true">
        <span
          v-for="h in hearts"
          :key="h.id"
          class="pet-heart"
          :style="{ '--hx': `${h.offset}px`, animationDelay: `${h.delay}ms` }"
        >{{ h.char }}</span>
      </span>

      <span class="pet-stage" aria-hidden="true">
        <Transition name="pet-fade">
          <span :key="petImage" class="pet-layer">
            <img
              class="pet-img"
              :class="{ 'is-sleep': state.sleeping }"
              :src="petImage"
              alt=""
              draggable="false"
            />
          </span>
        </Transition>

        <!-- 摇摆的尾巴（取同一张图右侧尾巴区域叠层轻微旋转） -->
        <img
          v-if="!state.sleeping"
          class="pet-tail-layer"
          :src="petImage"
          alt=""
          draggable="false"
        />

        <!-- 眨眼 / 开心眯眼：同一只猫真实闭眼帧 -->
        <img
          v-if="isSit"
          class="pet-blink-layer"
          :class="{ 'is-visible': blinking || happy }"
          :src="PET_IMAGES.sitBlink"
          alt=""
          draggable="false"
        />
      </span>

      <span v-if="state.sleeping" class="pet-zzz" aria-hidden="true"><i>z</i><i>z</i><i>z</i></span>
    </button>

    <button
      class="pet-toggle"
      type="button"
      :aria-expanded="panelOpen"
      aria-label="打开宠物状态"
      title="皮皮九的状态"
      @click.stop="togglePanel"
    >···</button>

    <Transition name="pet-pop">
      <div v-if="panelOpen" class="pet-panel" role="dialog" aria-label="页面宠物状态" @pointerdown.stop>
        <div class="pet-panel-head">
          <div class="pet-panel-title">
            <span class="pet-name">皮皮九</span>
            <span class="pet-level">Lv.{{ level }}</span>
          </div>
          <button class="pet-panel-close" type="button" aria-label="关闭宠物状态" @click.stop="closePanel">×</button>
        </div>

        <div class="pet-stats">
          <div class="pet-stat">
            <span class="pet-stat-label">饱食</span>
            <span class="pet-bar"><i class="is-hunger" :style="{ width: `${state.hunger}%` }"></i></span>
            <span class="pet-stat-value">{{ Math.round(state.hunger) }}</span>
          </div>
          <div class="pet-stat">
            <span class="pet-stat-label">心情</span>
            <span class="pet-bar"><i class="is-mood" :style="{ width: `${state.mood}%` }"></i></span>
            <span class="pet-stat-value">{{ Math.round(state.mood) }}</span>
          </div>
          <div class="pet-stat">
            <span class="pet-stat-label">精力</span>
            <span class="pet-bar"><i class="is-energy" :style="{ width: `${state.energy}%` }"></i></span>
            <span class="pet-stat-value">{{ Math.round(state.energy) }}</span>
          </div>
        </div>

        <div v-if="pomoActive" class="pet-pomo" :class="`is-${pomoMode}`">
          <div class="pet-pomo-head">
            <span>{{ pomoTitle }}</span>
            <strong>{{ pomoRemainLabel }}</strong>
          </div>
          <span class="pet-pomo-bar"><i :style="{ width: `${pomoPercent}%` }"></i></span>
          <p class="pet-pomo-task">
            {{ pomoMode === 'focus' || pomoMode === 'focus-paused' ? pomoTaskText || '自由专注' : '起身活动一下，喝口水，看看远处。' }}
          </p>
        </div>

        <p class="pet-status">{{ statusHint }}</p>

        <div class="pet-actions">
          <button type="button" @click="feed">喂食</button>
          <button type="button" @click="play">玩耍</button>
          <button type="button" @click="pet">抚摸</button>
          <button type="button" @click="toggleSleep">{{ state.sleeping ? '唤醒' : '睡觉' }}</button>
        </div>

        <div class="pet-reminder-row">
          <label class="pet-reminder-toggle">
            <input type="checkbox" :checked="reminderEnabled" @change="onReminderToggle" />
            <span>整点提醒休息 &amp; 喝水</span>
          </label>
          <button
            v-if="reminderEnabled && notifyPermission === 'default'"
            class="pet-reminder-btn"
            type="button"
            @click="enableNotifications"
          >开启通知</button>
          <span v-else-if="reminderEnabled && notifyPermission === 'granted'" class="pet-reminder-state">通知已开启</span>
          <span v-else-if="reminderEnabled && notifyPermission === 'denied'" class="pet-reminder-state">通知被禁用</span>
        </div>
        <p class="pet-drag-hint">点头部摸头 · 点前爪舔爪 · 点身体舔毛</p>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.page-pet {
  position: fixed;
  z-index: 60;
  width: 136px;
  height: 136px;
  user-select: none;
  touch-action: none;
}
.pet-figure {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: grab;
  border-radius: 50%;
  -webkit-tap-highlight-color: transparent;
  transform: perspective(560px) rotateX(0deg) rotateY(0deg);
  transform-style: preserve-3d;
  transition: transform 220ms var(--ease-out, ease);
}
.pet-figure:hover {
  transform: perspective(560px) rotateX(var(--pet-tilt-x, 0deg)) rotateY(var(--pet-tilt-y, 0deg));
  transition-duration: 120ms;
}
.pet-figure:active {
  cursor: grabbing;
}
.pet-figure:focus-visible {
  outline: 2px solid var(--rd-link, #409eff);
  outline-offset: 4px;
  border-radius: 22px;
}
/* 所有图片层共用一个动画舞台：呼吸 / 弹跳只作用在舞台外层，
   眨眼换图时不会因为两层动画不同步而整体抖动 */
.pet-stage {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  transform-origin: 50% 96%;
  animation: pet-breathe 3.6s ease-in-out infinite;
}
.pet-figure.is-sleeping .pet-stage {
  animation: pet-sleep-breathe 4.8s ease-in-out infinite;
}
.pet-figure.is-happy .pet-stage {
  animation: pet-bounce 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) 1;
}
.pet-figure.is-licking .pet-stage {
  animation: pet-groom-nod 1.1s ease-in-out infinite;
}
.pet-figure.is-focus .pet-stage {
  animation-duration: 5.2s;
}
.pet-figure.is-break .pet-stage {
  animation: pet-break-sway 4s ease-in-out infinite;
}
.pet-figure.is-pomo-paused .pet-stage,
.pet-figure.is-pomo-paused .pet-tail-layer {
  animation-play-state: paused;
}
.pet-layer {
  position: absolute;
  inset: 0;
  display: block;
  transition: opacity 40ms linear;
}
.pet-figure.is-blinking .pet-layer,
.pet-figure.is-happy .pet-layer {
  opacity: 0;
}
.pet-img {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
  user-select: none;
  -webkit-user-drag: none;
  filter: drop-shadow(0 7px 12px rgba(28, 36, 46, 0.2));
  transition: filter 220ms ease;
}
.pet-figure.is-focus .pet-img,
.pet-figure.is-focus .pet-blink-layer {
  filter: drop-shadow(0 7px 12px rgba(28, 36, 46, 0.2)) drop-shadow(0 0 8px rgba(74, 144, 226, 0.28));
}

/* 当前动作图片切换时的柔和过渡 */
.pet-fade-enter-active,
.pet-fade-leave-active {
  transition:
    opacity 260ms var(--ease-out, ease),
    transform 340ms var(--ease-out, ease);
}
.pet-fade-enter-from {
  opacity: 0;
  transform: translateY(7px) scale(0.955);
}
.pet-fade-leave-to {
  opacity: 0;
  transform: translateY(-5px) scale(1.03);
}

/* 尾巴叠层：取同一张图右侧尾巴区域，绕尾根轻摆 */
.pet-tail-layer {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
  user-select: none;
  -webkit-user-drag: none;
  clip-path: polygon(72% 60%, 95% 60%, 97% 90%, 70% 90%, 69% 78%);
  transform-origin: 72% 78%;
  animation: pet-tail-sway 3.4s ease-in-out infinite;
  filter: drop-shadow(0 7px 12px rgba(28, 36, 46, 0.2));
  z-index: 3;
}
.pet-tail-layer.is-sleep {
  animation-duration: 5.2s;
}

/* 眨眼 / 开心眯眼时的眼睑（仅端坐正脸图需要） */
/* 眨眼帧：与端坐图同位置、同尺寸的真实闭眼图片，睁开/闭合时直接替换主图层 */
.pet-blink-layer {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
  user-select: none;
  -webkit-user-drag: none;
  opacity: 0;
  transition: opacity 40ms linear;
  filter: drop-shadow(0 7px 12px rgba(28, 36, 46, 0.2));
  z-index: 2;
}
.pet-blink-layer.is-visible {
  opacity: 1;
}

@keyframes pet-breathe {
  0%, 100% { transform: translateY(0) scale(1, 1); }
  25% { transform: translateY(-1.6px) scale(1.012, 0.992); }
  50% { transform: translateY(-2.2px) scale(1.016, 0.988); }
  75% { transform: translateY(-1.2px) scale(1.01, 0.994); }
}
@keyframes pet-tail-sway {
  0%, 100% { transform: rotate(-3.5deg) translateY(0); }
  50% { transform: rotate(4.5deg) translateY(-0.6px); }
}
@keyframes pet-sleep-breathe {
  0%, 100% { transform: translateY(0) scaleY(1); }
  50% { transform: translateY(1.4px) scaleY(0.985); }
}
@keyframes pet-bounce {
  0% { transform: translateY(0) scale(1); }
  40% { transform: translateY(-8px) scale(1.035, 0.97); }
  70% { transform: translateY(0) scale(0.98, 1.025); }
  100% { transform: translateY(0) scale(1); }
}
@keyframes pet-groom-nod {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(1.5px) rotate(0.8deg); }
}
@keyframes pet-break-sway {
  0%, 100% { transform: translateY(0) rotate(-1.6deg); }
  50% { transform: translateY(1px) rotate(1.6deg); }
}

/* 爱心 */
.pet-hearts {
  position: absolute;
  left: 50%;
  top: 8px;
  width: 0;
  height: 0;
  pointer-events: none;
  z-index: 3;
}
.pet-heart {
  position: absolute;
  left: 0;
  top: 0;
  font-size: 16px;
  line-height: 1;
  color: #ff6f91;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
  animation: pet-heart-float 1s ease-out forwards;
  opacity: 0;
}
.pet-heart:nth-child(2n) { color: #ff9f5a; font-size: 14px; }
.pet-heart:nth-child(3n) { color: #ff7aa8; font-size: 13px; }
@keyframes pet-heart-float {
  0% { opacity: 0; transform: translate(0, 0) scale(0.5); }
  18% { opacity: 1; transform: translate(calc(var(--hx) * 0.35), -10px) scale(1.1); }
  100% { opacity: 0; transform: translate(var(--hx), -48px) scale(0.85); }
}

.pet-zzz {
  position: absolute;
  right: 8px;
  top: 14px;
  display: flex;
  gap: 1px;
  align-items: flex-end;
  pointer-events: none;
  color: var(--rd-ink-muted, #7b827d);
  font-weight: 700;
  font-style: normal;
  z-index: 3;
}
.pet-zzz i { font-style: normal; animation: pet-zzz 2.2s ease-in-out infinite; }
.pet-zzz i:nth-child(1) { font-size: 11px; animation-delay: 0s; }
.pet-zzz i:nth-child(2) { font-size: 13px; animation-delay: 0.3s; }
.pet-zzz i:nth-child(3) { font-size: 15px; animation-delay: 0.6s; }
@keyframes pet-zzz {
  0%, 100% { opacity: 0.25; transform: translateY(0); }
  50% { opacity: 0.9; transform: translateY(-5px); }
}

.pet-toggle {
  position: absolute;
  right: 2px;
  bottom: 8px;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 1px solid var(--rd-border, #ebe2d7);
  border-radius: 50%;
  background: var(--rd-surface, #fffdf9);
  color: var(--rd-ink-muted, #7b827d);
  font-size: 12px;
  line-height: 1;
  letter-spacing: 0.5px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(30, 25, 20, 0.12);
  transition: color var(--dur-fast, 160ms) ease, border-color var(--dur-fast, 160ms) ease, transform var(--dur-fast, 160ms) ease;
}
.pet-toggle:hover { color: var(--rd-link, #409eff); border-color: var(--rd-link, #409eff); }
.pet-toggle:active { transform: scale(0.92); }

.pet-bubble {
  position: absolute;
  right: 8px;
  bottom: calc(100% + 4px);
  width: max-content;
  max-width: 210px;
  padding: 8px 11px;
  border-radius: 12px;
  border: 1px solid var(--rd-border, #ebe2d7);
  background: var(--rd-surface, #fffdf9);
  color: var(--rd-ink, #333a36);
  font-size: 12px;
  line-height: 1.55;
  box-shadow: 0 8px 22px rgba(30, 25, 20, 0.12);
  pointer-events: none;
  z-index: 4;
}
.page-pet.is-left .pet-bubble { right: auto; left: 4px; }

.pet-pomo-badge {
  position: absolute;
  right: 6px;
  bottom: calc(100% + 2px);
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 8px;
  border-radius: 999px;
  border: 1px solid var(--rd-border, #ebe2d7);
  background: var(--rd-surface, #fffdf9);
  color: var(--rd-link, #409eff);
  font-size: 10.5px;
  font-weight: 600;
  white-space: nowrap;
  box-shadow: 0 4px 12px rgba(30, 25, 20, 0.12);
  pointer-events: none;
  z-index: 3;
}
.page-pet.is-left .pet-pomo-badge { right: auto; left: 2px; }
.pet-pomo-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #4a90e2;
  animation: pet-pomo-pulse 1.4s ease-in-out infinite;
}
.pet-pomo-badge.is-break { color: #c07a34; }
.pet-pomo-badge.is-break .pet-pomo-dot { background: #e8a54b; }
.pet-pomo-badge.is-focus-paused,
.pet-pomo-badge.is-break-paused { color: var(--rd-ink-muted, #7b827d); }
.pet-pomo-badge.is-focus-paused .pet-pomo-dot,
.pet-pomo-badge.is-break-paused .pet-pomo-dot { background: var(--rd-ink-faint, #8a918c); animation: none; }
@keyframes pet-pomo-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.45; transform: scale(0.8); }
}

.pet-panel {
  position: absolute;
  right: 0;
  bottom: calc(100% + 10px);
  width: 232px;
  padding: 12px 13px 11px;
  border-radius: 12px;
  border: 1px solid var(--rd-border, #ebe2d7);
  background: var(--rd-surface, #fffdf9);
  color: var(--rd-ink, #333a36);
  box-shadow: 0 12px 32px rgba(30, 25, 20, 0.16);
  z-index: 5;
  cursor: default;
}
.page-pet.is-left .pet-panel { right: auto; left: 0; }
.page-pet.is-below .pet-panel { bottom: auto; top: calc(100% + 10px); }
.page-pet.is-below .pet-bubble { bottom: auto; top: calc(100% + 6px); }
.pet-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 9px;
}
.pet-panel-title { display: flex; align-items: baseline; gap: 6px; }
.pet-name { font-size: 13px; font-weight: 700; color: var(--rd-ink-strong, #26302c); }
.pet-level {
  font-size: 10.5px;
  font-weight: 600;
  color: var(--rd-link, #409eff);
  background: var(--rd-soft, #f8f6f1);
  border-radius: 999px;
  padding: 1px 6px;
}
.pet-panel-close {
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--rd-ink-faint, #8a918c);
  font-size: 15px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.pet-panel-close:hover { background: var(--rd-soft, #f8f6f1); color: var(--rd-ink-strong, #26302c); }
.pet-stats { display: flex; flex-direction: column; gap: 6px; }
.pet-stat {
  display: grid;
  grid-template-columns: 30px 1fr 24px;
  align-items: center;
  gap: 7px;
  font-size: 11px;
  color: var(--rd-ink-muted, #7b827d);
}
.pet-stat-value { text-align: right; font-variant-numeric: tabular-nums; color: var(--rd-ink-faint, #8a918c); }
.pet-bar { display: block; height: 5px; border-radius: 999px; background: var(--rd-track, #e3e9e5); overflow: hidden; }
.pet-bar i { display: block; height: 100%; border-radius: inherit; transition: width 360ms var(--ease-out, ease); }
.pet-bar .is-hunger { background: #f5a623; }
.pet-bar .is-mood { background: #ff7a9c; }
.pet-bar .is-energy { background: #4a90e2; }

.pet-pomo {
  margin-top: 9px;
  padding: 8px 9px;
  border-radius: 8px;
  background: rgba(74, 144, 226, 0.08);
  border: 1px solid rgba(74, 144, 226, 0.18);
}
.pet-pomo.is-break { background: rgba(232, 165, 75, 0.1); border-color: rgba(232, 165, 75, 0.22); }
.pet-pomo-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11px;
  color: var(--rd-ink-muted, #7b827d);
}
.pet-pomo-head strong { font-size: 12.5px; font-variant-numeric: tabular-nums; color: var(--rd-ink-strong, #26302c); }
.pet-pomo-bar { display: block; height: 4px; margin-top: 6px; border-radius: 999px; background: rgba(74, 144, 226, 0.16); overflow: hidden; }
.pet-pomo.is-break .pet-pomo-bar { background: rgba(232, 165, 75, 0.2); }
.pet-pomo-bar i { display: block; height: 100%; border-radius: inherit; background: #4a90e2; transition: width 400ms linear; }
.pet-pomo.is-break .pet-pomo-bar i { background: #e8a54b; }
.pet-pomo-task {
  margin: 5px 0 0;
  font-size: 10.5px;
  line-height: 1.45;
  color: var(--rd-ink-faint, #8a918c);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pet-status {
  margin: 9px 0 9px;
  padding-top: 8px;
  border-top: 1px dashed var(--rd-border, #ebe2d7);
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--rd-ink-muted, #7b827d);
}
.pet-actions { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; }
.pet-actions button {
  height: 26px;
  padding: 0 2px;
  border-radius: 6px;
  border: 1px solid var(--rd-border, #ebe2d7);
  background: var(--rd-soft, #f8f6f1);
  color: var(--rd-ink, #333a36);
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color var(--dur-fast, 150ms) ease, color var(--dur-fast, 150ms) ease, background-color var(--dur-fast, 150ms) ease, transform 80ms ease;
}
.pet-actions button:hover { border-color: var(--rd-link, #409eff); color: var(--rd-link, #409eff); background: var(--rd-surface, #fffdf9); }
.pet-actions button:active { transform: scale(0.95); }

.pet-reminder-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-top: 9px;
  padding-top: 8px;
  border-top: 1px dashed var(--rd-border, #ebe2d7);
  font-size: 11px;
  color: var(--rd-ink-muted, #7b827d);
}
.pet-reminder-toggle { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; user-select: none; }
.pet-reminder-toggle input { width: 13px; height: 13px; margin: 0; accent-color: var(--rd-link, #409eff); cursor: pointer; }
.pet-reminder-btn {
  height: 22px;
  padding: 0 7px;
  border-radius: 5px;
  border: 1px solid var(--rd-border, #ebe2d7);
  background: var(--rd-soft, #f8f6f1);
  color: var(--rd-link, #409eff);
  font-size: 10.5px;
  cursor: pointer;
}
.pet-reminder-btn:hover { border-color: var(--rd-link, #409eff); }
.pet-reminder-state { font-size: 10px; color: var(--rd-ink-faint, #8a918c); white-space: nowrap; }
.pet-drag-hint { margin: 8px 0 0; font-size: 10.5px; text-align: center; color: var(--rd-ink-faint, #8a918c); }

.pet-pop-enter-active,
.pet-pop-leave-active {
  transition: opacity 180ms var(--ease-out, ease), transform 220ms var(--ease-spring, ease);
}
.pet-pop-enter-from,
.pet-pop-leave-to { opacity: 0; transform: translateY(6px) scale(0.96); }

@media (max-width: 720px) {
  .page-pet { width: 112px; height: 112px; }
  .pet-panel { width: 214px; }
}

@media (prefers-reduced-motion: reduce) {
  .pet-img,
  .pet-zzz i,
  .pet-heart {
    animation: none !important;
  }
}
</style>
