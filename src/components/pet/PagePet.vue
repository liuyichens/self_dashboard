<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { PET_VARIANT_OPTIONS, usePagePet } from '../../composables/usePagePet'
import PetPhoto from './PetPhoto.vue'
import PetPixel from './PetPixel.vue'
import PetVector from './PetVector.vue'

const {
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
const dragging = ref(false)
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
const isHungry = computed(() => state.value.hunger < 20 && !state.value.sleeping)

const figureClasses = computed(() => ({
  'is-sleeping': state.value.sleeping,
  'is-happy': happy.value,
  'is-hungry': isHungry.value,
  'is-focus': pomoMode.value === 'focus' || pomoMode.value === 'focus-paused',
  'is-break': pomoMode.value === 'break' || pomoMode.value === 'break-paused',
  'is-pomo-paused': pomoMode.value === 'focus-paused' || pomoMode.value === 'break-paused',
  'is-dragging': dragging.value,
}))
const petAriaLabel = computed(() => `页面宠物皮皮九：${statusHint.value}`)

function clampPosition(p: { x: number; y: number }): { x: number; y: number } {
  const size = window.innerWidth <= 720 ? 112 : 136
  const margin = 12
  const maxX = Math.max(margin, window.innerWidth - size - margin)
  const maxY = Math.max(56, window.innerHeight - size - 60)
  return {
    x: Math.min(maxX, Math.max(margin, p.x)),
    y: Math.min(maxY, Math.max(56, p.y)),
  }
}

function snapToEdge(p: { x: number; y: number }): { x: number; y: number } {
  const size = window.innerWidth <= 720 ? 112 : 136
  const margin = 16
  const snapThreshold = 42
  let x = p.x
  if (x < snapThreshold) x = margin
  else if (window.innerWidth - (x + size) < snapThreshold) x = window.innerWidth - size - margin
  return clampPosition({ x, y: p.y })
}

function defaultPosition(): { x: number; y: number } {
  return clampPosition({ x: window.innerWidth - 156, y: window.innerHeight - 236 })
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
      petHidden.value ||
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
  if (!drag.moved && Math.hypot(dx, dy) > 5) {
    drag.moved = true
    dragging.value = true
  }
  if (drag.moved) {
    setPosition(clampPosition({ x: drag.originX + dx, y: drag.originY + dy }))
  }
}

function onPointerUp(): void {
  if (!drag) return
  const moved = drag.moved
  drag = null
  dragging.value = false
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
  window.removeEventListener('pointercancel', onPointerUp)
  if (moved) {
    suppressClickUntil = Date.now() + 140
    if (position.value) setPosition(snapToEdge(position.value))
  }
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
    triggerLick('paw', 3200)
    return
  }
  triggerLick('fur', 3200)
}

function onFigurePointerMove(e: PointerEvent): void {
  if (e.pointerType !== 'mouse' || drag) return
  const el = e.currentTarget as HTMLElement
  const rect = el.getBoundingClientRect()
  const px = (e.clientX - rect.left) / rect.width - 0.5
  const py = (e.clientY - rect.top) / rect.height - 0.5
  tiltY.value = Math.max(-6, Math.min(6, px * 12))
  tiltX.value = Math.max(-4, Math.min(4, -py * 8))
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
  <!-- 收起状态：右下角精致猫爪小徽章，随时召回 -->
  <button
    v-if="petHidden"
    class="pet-dock-pill"
    type="button"
    aria-label="唤出页面宠物皮皮九"
    title="唤出皮皮九"
    @click="setPetHidden(false)"
  >
    <span class="pet-dock-dot" v-if="pomoActive" :class="`is-${pomoMode}`"></span>
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
      <circle cx="7" cy="9" r="2.1" />
      <circle cx="11" cy="6.2" r="2.1" />
      <circle cx="15.4" cy="7.4" r="2.1" />
      <circle cx="18.2" cy="11.2" r="1.9" />
      <path d="M12.2 11.4c-3.1 0-5.4 2.2-5.4 4.8 0 1.8 1.3 3.1 3 3.1 1 0 1.7-.4 2.4-.4s1.4.4 2.4.4c1.7 0 3-1.3 3-3.1 0-2.6-2.3-4.8-5.4-4.8Z" />
    </svg>
    <span>{{ pomoActive ? pomoRemainLabel : '皮皮九' }}</span>
  </button>

  <div
    v-else
    ref="petRef"
    class="page-pet"
    :class="{ 'is-left': pos.x < 270, 'is-below': pos.y < 330, 'is-dragging': dragging }"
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

      <Transition name="pet-swap" mode="out-in">
        <PetVector
          v-if="petVariant === 'vector'"
          key="vector"
          :sleeping="state.sleeping"
          :happy="happy"
          :hungry="isHungry"
          :blinking="blinking"
          :licking="licking"
          :lick-target="lickTarget"
          :dragging="dragging"
          :pomo-mode="pomoMode"
        />
        <PetPixel
          v-else-if="petVariant === 'pixel'"
          key="pixel"
          :sleeping="state.sleeping"
          :happy="happy"
          :hungry="isHungry"
          :blinking="blinking"
          :licking="licking"
          :lick-target="lickTarget"
          :dragging="dragging"
          :pomo-mode="pomoMode"
        />
        <PetPhoto
          v-else
          key="photo"
          :sleeping="state.sleeping"
          :happy="happy"
          :blinking="blinking"
          :licking="licking"
          :lick-target="lickTarget"
          :dragging="dragging"
          :pomo-mode="pomoMode"
        />
      </Transition>

      <span v-if="state.sleeping" class="pet-zzz" aria-hidden="true"><i>z</i><i>z</i><i>z</i></span>
    </button>

    <!-- 快捷三版本切换条（方便直观对比矢量 / 像素 / 写实） -->
    <div class="pet-variant-strip" role="group" aria-label="切换桌面宠物风格" @pointerdown.stop>
      <button
        v-for="opt in PET_VARIANT_OPTIONS"
        :key="opt.value"
        type="button"
        class="pet-variant-pill"
        :class="{ 'is-active': petVariant === opt.value }"
        :title="opt.desc"
        @click.stop="setPetVariant(opt.value)"
      >
        {{ opt.label }}
      </button>
    </div>

    <button
      class="pet-toggle"
      type="button"
      :aria-expanded="panelOpen"
      aria-label="打开宠物状态"
      title="皮皮九的状态"
      @click.stop="togglePanel"
    >···</button>

    <button
      class="pet-hide-btn"
      type="button"
      aria-label="收起宠物"
      title="收起到右下角"
      @click.stop="setPetHidden(true)"
    >−</button>

    <Transition name="pet-pop">
      <div v-if="panelOpen" class="pet-panel" role="dialog" aria-label="页面宠物状态" @pointerdown.stop>
        <div class="pet-panel-head">
          <div class="pet-panel-title">
            <span class="pet-name">皮皮九</span>
            <span class="pet-level">Lv.{{ level }}</span>
          </div>
          <div class="pet-head-actions">
            <button
              class="pet-panel-close"
              type="button"
              aria-label="收起宠物"
              title="收起"
              @click.stop="setPetHidden(true)"
            >−</button>
            <button
              class="pet-panel-close"
              type="button"
              aria-label="关闭宠物状态"
              @click.stop="closePanel"
            >×</button>
          </div>
        </div>

        <!-- 风格切换 -->
        <div class="pet-variant-row" role="radiogroup" aria-label="宠物形象">
          <button
            v-for="opt in PET_VARIANT_OPTIONS"
            :key="opt.value"
            type="button"
            class="pet-variant-btn"
            :class="{ 'is-active': petVariant === opt.value }"
            :title="opt.desc"
            @click="setPetVariant(opt.value)"
          >
            {{ opt.label }}
          </button>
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
        <p class="pet-drag-hint">完成待办或番茄钟也会增加好感度</p>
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
  transition: left 180ms cubic-bezier(0.22, 1, 0.36, 1), top 180ms cubic-bezier(0.22, 1, 0.36, 1);
}
.page-pet.is-dragging {
  transition: none;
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

/* 三风格切换动画 */
.pet-swap-enter-active,
.pet-swap-leave-active {
  transition: opacity 180ms ease, transform 200ms ease;
}
.pet-swap-enter-from {
  opacity: 0;
  transform: scale(0.92) translateY(4px);
}
.pet-swap-leave-to {
  opacity: 0;
  transform: scale(0.92) translateY(-4px);
}

/* 悬浮在宠物底部的三版本快速切换条 */
.pet-variant-strip {
  position: absolute;
  left: 50%;
  top: calc(100% + 2px);
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 999px;
  border: 1px solid var(--rd-border, #ebe2d7);
  background: var(--rd-surface, #fffdf9);
  box-shadow: 0 4px 14px rgba(24, 30, 38, 0.1);
  z-index: 4;
  white-space: nowrap;
}
.pet-variant-pill {
  border: 0;
  background: transparent;
  color: var(--rd-ink-muted, #7b827d);
  font-size: 10.5px;
  font-weight: 500;
  line-height: 1;
  padding: 4px 7px;
  border-radius: 999px;
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease;
}
.pet-variant-pill:hover {
  color: var(--rd-ink-strong, #26302c);
}
.pet-variant-pill.is-active {
  background: var(--rd-link, #409eff);
  color: #fff;
  font-weight: 600;
}

/* 收起后的右下角小徽章 */
.pet-dock-pill {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 59;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--rd-border, #ebe2d7);
  background: var(--rd-surface, #fffdf9);
  color: var(--rd-ink-muted, #5c6560);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 6px 18px rgba(24, 30, 38, 0.12);
  transition: transform 150ms ease, border-color 150ms ease, color 150ms ease;
}
.pet-dock-pill:hover {
  border-color: var(--rd-link, #409eff);
  color: var(--rd-link, #409eff);
  transform: translateY(-2px);
}
.pet-dock-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #4a90e2;
  animation: pet-pomo-pulse 1.4s ease-in-out infinite;
}
.pet-dock-dot.is-break {
  background: #e8a54b;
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

.pet-toggle,
.pet-hide-btn {
  position: absolute;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 1px solid var(--rd-border, #ebe2d7);
  border-radius: 50%;
  background: var(--rd-surface, #fffdf9);
  color: var(--rd-ink-muted, #7b827d);
  font-size: 12px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(30, 25, 20, 0.12);
  transition: color 150ms ease, border-color 150ms ease, opacity 150ms ease, transform 150ms ease;
}
.pet-toggle {
  right: 2px;
  bottom: 10px;
}
.pet-hide-btn {
  left: 2px;
  bottom: 10px;
  opacity: 0;
  font-size: 13px;
}
.page-pet:hover .pet-hide-btn,
.pet-hide-btn:focus-visible {
  opacity: 1;
}
.pet-toggle:hover,
.pet-hide-btn:hover {
  color: var(--rd-link, #409eff);
  border-color: var(--rd-link, #409eff);
}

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
/* 修复拖到页面顶部时气泡 / 面板 / 专注徽章翻转到底部 */
.page-pet.is-below .pet-panel { bottom: auto; top: calc(100% + 34px); }
.page-pet.is-below .pet-bubble { bottom: auto; top: calc(100% + 30px); }
.page-pet.is-below .pet-pomo-badge { bottom: auto; top: calc(100% + 30px); }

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
  width: 240px;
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
.pet-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}
.pet-head-actions {
  display: inline-flex;
  align-items: center;
  gap: 2px;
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

.pet-variant-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  padding: 3px;
  margin-bottom: 10px;
  border-radius: 8px;
  background: var(--rd-soft, #f4f1ec);
}
.pet-variant-btn {
  height: 24px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--rd-ink-muted, #6f7773);
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease, box-shadow 140ms ease;
}
.pet-variant-btn.is-active {
  background: var(--rd-surface, #fff);
  color: var(--rd-link, #409eff);
  font-weight: 600;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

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
  transition: border-color 150ms ease, color 150ms ease, background-color 150ms ease, transform 80ms ease;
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
.pet-drag-hint { margin: 8px 0 0; font-size: 10px; text-align: center; color: var(--rd-ink-faint, #8a918c); }

.pet-pop-enter-active,
.pet-pop-leave-active {
  transition: opacity 180ms var(--ease-out, ease), transform 220ms var(--ease-spring, ease);
}
.pet-pop-enter-from,
.pet-pop-leave-to { opacity: 0; transform: translateY(6px) scale(0.96); }

@media (max-width: 720px) {
  .page-pet { width: 112px; height: 112px; }
  .pet-panel { width: 220px; }
}

@media (prefers-reduced-motion: reduce) {
  .pet-zzz i,
  .pet-heart,
  .pet-pomo-dot,
  .pet-dock-dot {
    animation: none !important;
  }
}
</style>
