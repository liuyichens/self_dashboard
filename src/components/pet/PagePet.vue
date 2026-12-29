<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { usePagePet } from '../../composables/usePagePet'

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
} = usePagePet()

function onReminderToggle(e: Event): void {
  setReminderEnabled((e.target as HTMLInputElement).checked)
}

const figureClasses = computed(() => ({
  'is-sleeping': state.value.sleeping,
  'is-happy': happy.value,
  'is-hungry': state.value.hunger < 20 && !state.value.sleeping,
  'is-focus': pomoMode.value === 'focus' || pomoMode.value === 'focus-paused',
  'is-break': pomoMode.value === 'break' || pomoMode.value === 'break-paused',
  'is-pomo-paused': pomoMode.value === 'focus-paused' || pomoMode.value === 'break-paused',
  'is-licking': licking.value,
  'is-licking-paw': licking.value && lickTarget.value === 'paw',
  'is-licking-fur': licking.value && lickTarget.value === 'fur',
}))
const petAriaLabel = computed(() => `页面宠物皮皮九：${statusHint.value}`)

const petRef = ref<HTMLElement | null>(null)
const blinking = ref(false)
const licking = ref(false)
const lickTarget = ref<'paw' | 'fur'>('paw')
const tiltX = ref(0)
const tiltY = ref(0)
let blinkTimer: number | undefined
let blinkResetTimer: number | undefined
let greetTimer: number | undefined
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

function clampPosition(p: { x: number; y: number }): { x: number; y: number } {
  const margin = 10
  const maxX = Math.max(margin, window.innerWidth - 104 - margin)
  const maxY = Math.max(56, window.innerHeight - 112 - 64)
  return {
    x: Math.min(maxX, Math.max(margin, p.x)),
    y: Math.min(maxY, Math.max(56, p.y)),
  }
}

function defaultPosition(): { x: number; y: number } {
  return clampPosition({ x: window.innerWidth - 122, y: window.innerHeight - 196 })
}

function onResize(): void {
  if (position.value) setPosition(clampPosition(position.value))
}

function scheduleBlink(): void {
  blinkTimer = window.setTimeout(() => {
    blinking.value = true
    blinkResetTimer = window.setTimeout(() => {
      blinking.value = false
      scheduleBlink()
    }, 150)
  }, 2600 + Math.random() * 3200)
}

function scheduleLick(): void {
  lickTimer = window.setTimeout(() => {
    const busy =
      state.value.sleeping ||
      pomoMode.value === 'focus' ||
      pomoMode.value === 'focus-paused'
    if (busy) {
      scheduleLick()
      return
    }
    lickTarget.value = Math.random() < 0.55 ? 'paw' : 'fur'
    licking.value = true
    const duration = lickTarget.value === 'paw' ? 2000 : 2400
    lickEndTimer = window.setTimeout(() => {
      licking.value = false
      scheduleLick()
    }, duration)
  }, 7000 + Math.random() * 11000)
}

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
  if (moved) suppressClickUntil = Date.now() + 120
}

function onPetClick(): void {
  if (Date.now() < suppressClickUntil) return
  pet()
}

function onFigurePointerMove(e: PointerEvent): void {
  if (e.pointerType !== 'mouse' || drag) return
  const el = e.currentTarget as HTMLElement
  const rect = el.getBoundingClientRect()
  const px = (e.clientX - rect.left) / rect.width - 0.5
  const py = (e.clientY - rect.top) / rect.height - 0.5
  tiltY.value = Math.max(-8, Math.min(8, px * 16))
  tiltX.value = Math.max(-6, Math.min(6, -py * 12))
}

function onFigurePointerLeave(): void {
  if (drag) return
  tiltX.value = 0
  tiltY.value = 0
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
  scheduleBlink()
  scheduleLick()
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
  if (blinkTimer) window.clearTimeout(blinkTimer)
  if (blinkResetTimer) window.clearTimeout(blinkResetTimer)
  if (greetTimer) window.clearTimeout(greetTimer)
  if (lickTimer) window.clearTimeout(lickTimer)
  if (lickEndTimer) window.clearTimeout(lickEndTimer)
})
</script>

<template>
  <div
    ref="petRef"
    class="page-pet"
    :class="{ 'is-left': pos.x < 250, 'is-below': pos.y < 300 }"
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
      title="点我互动 · 按住拖动"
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

      <svg class="pet-svg" viewBox="0 0 120 120" aria-hidden="true">
        <defs>
          <linearGradient id="petFur" x1="0" y1="0" x2="0.25" y2="1">
            <stop offset="0" stop-color="#a3adb4" />
            <stop offset="0.45" stop-color="#78838a" />
            <stop offset="1" stop-color="#556067" />
          </linearGradient>
          <radialGradient id="petHeadGrad" cx="36%" cy="26%" r="78%">
            <stop offset="0" stop-color="#b5bfc6" />
            <stop offset="0.42" stop-color="#8a959c" />
            <stop offset="1" stop-color="#586269" />
          </radialGradient>
          <radialGradient id="petBelly" cx="45%" cy="32%" r="72%">
            <stop offset="0" stop-color="#ffffff" />
            <stop offset="0.65" stop-color="#f3f8fc" />
            <stop offset="1" stop-color="#d5e2ec" />
          </radialGradient>
          <linearGradient id="petEar" x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0" stop-color="#7e8990" />
            <stop offset="1" stop-color="#566168" />
          </linearGradient>
          <linearGradient id="petEarInner" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#f6ced8" />
            <stop offset="1" stop-color="#dd9dab" />
          </linearGradient>
          <radialGradient id="petEye" cx="36%" cy="30%" r="72%">
            <stop offset="0" stop-color="#f4ef97" />
            <stop offset="0.5" stop-color="#d5cf62" />
            <stop offset="1" stop-color="#9d9a3c" />
          </radialGradient>
          <radialGradient id="petPupil" cx="40%" cy="32%" r="70%">
            <stop offset="0" stop-color="#485159" />
            <stop offset="0.6" stop-color="#262d33" />
            <stop offset="1" stop-color="#14191d" />
          </radialGradient>
          <linearGradient id="petNose" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#a98890" />
            <stop offset="1" stop-color="#715862" />
          </linearGradient>
          <linearGradient id="petCollar" x1="0" y1="0" x2="1" y2="0.3">
            <stop offset="0" stop-color="#7cc4ff" />
            <stop offset="0.5" stop-color="#4a90e2" />
            <stop offset="1" stop-color="#2c6fc4" />
          </linearGradient>
          <radialGradient id="petBell" cx="34%" cy="28%" r="72%">
            <stop offset="0" stop-color="#fff3b8" />
            <stop offset="0.55" stop-color="#ffd166" />
            <stop offset="1" stop-color="#c98e1f" />
          </radialGradient>
          <radialGradient id="petGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0" stop-color="#ffffff" stop-opacity="0.65" />
            <stop offset="1" stop-color="#ffffff" stop-opacity="0" />
          </radialGradient>
          <radialGradient id="petGround" cx="50%" cy="50%" r="50%">
            <stop offset="0" stop-color="#232b33" stop-opacity="0.28" />
            <stop offset="1" stop-color="#232b33" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="petTailGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#6f7a81" />
            <stop offset="1" stop-color="#4e585f" />
          </linearGradient>
          <linearGradient id="petWhite" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#ffffff" />
            <stop offset="1" stop-color="#dee9f2" />
          </linearGradient>
          <linearGradient id="petLimb" x1="0" y1="0" x2="1" y2="0.15">
            <stop offset="0" stop-color="#d7e4ef" />
            <stop offset="0.35" stop-color="#ffffff" />
            <stop offset="1" stop-color="#eaf2f8" />
          </linearGradient>
          <!-- 细碎毛流纹理：深浅交替的短毛，叠在毛色上形成毛绒质感 -->
          <pattern id="petFurTex" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(-10)">
            <path d="M1 2q2 1.3 4 0M6 5q2 1.3 4 0M2 8q1.8 1 3.6 0" fill="none" stroke="#eef4f8" stroke-width="0.5" stroke-linecap="round" opacity="0.2" />
            <path d="M4 3.5q1.8 1 3.6 0M8 8.5q1.6 1 3.2 0M0 6q1.6 1 3.2 0" fill="none" stroke="#3e4950" stroke-width="0.45" stroke-linecap="round" opacity="0.12" />
          </pattern>
          <pattern id="petWhiteTex" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(12)">
            <path d="M1 2q1.8 1.1 3.6 0M5 6q1.8 1.1 3.6 0M1 8.5q1.6 1 3.2 0" fill="none" stroke="#a9bfd2" stroke-width="0.5" stroke-linecap="round" opacity="0.2" />
          </pattern>
          <pattern id="petFaceTex" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-4)">
            <path d="M1 2q1.6 1 3.2 0M4 5.5q1.6 1 3.2 0" fill="none" stroke="#edf3f8" stroke-width="0.5" stroke-linecap="round" opacity="0.2" />
            <path d="M3 3.5q1.4 0.9 2.8 0M7 7.5q1.4 0.9 2.8 0" fill="none" stroke="#3d474e" stroke-width="0.4" stroke-linecap="round" opacity="0.1" />
          </pattern>
        </defs>

        <ellipse class="pet-shadow" cx="60" cy="109" rx="35" ry="7.5" fill="url(#petGround)" />

        <g class="pet-tail">
          <path d="M88 92c17-3 20-23 8-31" fill="none" stroke="url(#petTailGrad)" stroke-width="9.8" stroke-linecap="round" />
          <path d="M90 90c14-2 17-18 10-26" fill="none" stroke="#aab6bf" stroke-width="2.2" stroke-linecap="round" opacity="0.35" />
          <path d="M95 86q4-1 7-3M92 82q5-1 8-4M91 77q4 0 7-2" fill="none" stroke="#d7e1e8" stroke-width="1.1" stroke-linecap="round" opacity="0.38" />
          <path d="M97 78c4-5 4-11 1-15" fill="none" stroke="#fbfdff" stroke-width="4.8" stroke-linecap="round" opacity="0.95" />
          <path d="M96 72l-1.5-4M99 69l1.5-4" stroke="#fbfdff" stroke-width="1.6" stroke-linecap="round" opacity="0.9" />
        </g>

        <g class="pet-body">
          <ellipse cx="60" cy="105" rx="25" ry="5.5" fill="#3d474f" opacity="0.28" />
          <path d="M31 82c0-18 12-28 29-28s29 10 29 28c0 9-5 16-12 20H43c-7-4-12-11-12-20z" fill="url(#petFur)" />
          <path d="M31 82c0-18 12-28 29-28s29 10 29 28c0 9-5 16-12 20H43c-7-4-12-11-12-20z" fill="url(#petFurTex)" />
          <path d="M34 84c2-12 10-21 22-24" fill="none" stroke="#c7d2da" stroke-width="3" stroke-linecap="round" opacity="0.22" />
          <!-- 肚皮边缘的小绒毛 -->
          <path d="M34 88l-3 2 4 1M86 88l3 2-4 1M32 94l-2 2 3 1M88 94l2 2-3 1" fill="#7c878e" stroke="#7c878e" stroke-width="0.6" stroke-linejoin="round" />

          <!-- 后腿与后脚：灰色大腿在两侧，白色后爪朝前外侧 -->
          <g class="pet-hind-legs">
            <ellipse cx="38" cy="92" rx="11.5" ry="10.5" fill="#68737a" transform="rotate(18 38 92)" />
            <ellipse cx="82" cy="92" rx="11.5" ry="10.5" fill="#5d686f" transform="rotate(-18 82 92)" />
            <ellipse cx="38" cy="92" rx="11.5" ry="10.5" fill="url(#petFurTex)" transform="rotate(18 38 92)" />
            <ellipse cx="82" cy="92" rx="11.5" ry="10.5" fill="url(#petFurTex)" transform="rotate(-18 82 92)" />
            <path d="M27 99q9-5 18 1M28 96q8-4 15 1M93 99q-9-5-18 1M92 96q-8-4-15 1" fill="none" stroke="#48535a" stroke-width="1" stroke-linecap="round" opacity="0.45" />
            <ellipse cx="34" cy="103.5" rx="10.5" ry="5" fill="url(#petWhite)" />
            <ellipse cx="86" cy="103.5" rx="10.5" ry="5" fill="url(#petWhite)" />
            <path d="M30 104v2.4M35 104v2.4M40 104v2.2M80 104v2.2M85 104v2.4M90 104v2.4" stroke="#aebfcd" stroke-width="1.2" stroke-linecap="round" />
          </g>

          <!-- 白色胸腹（带毛绒边缘） -->
          <path d="M42 78q3 9 8 4 3 8 8 3 3 7 7 1 4 6 7-1 4 5 7-3 5 4 8-4c1-7 0-12-3-15-9 6-25 6-42 0z" fill="url(#petBelly)" opacity="0.96" />
          <path d="M44 76q5 5 9 1 5 5 9 1 5 5 9 1 3-2 5-4c1 11-4 23-16 25-12-2-18-13-16-24z" fill="url(#petBelly)" />
          <path d="M44 76q5 5 9 1 5 5 9 1 5 5 9 1 3-2 5-4c1 11-4 23-16 25-12-2-18-13-16-24z" fill="url(#petWhiteTex)" />
          <!-- 蓬松胸毛围脖 -->
          <g fill="url(#petWhite)" stroke="#d3e0eb" stroke-width="0.45" stroke-linejoin="round">
            <path d="M40 78q3 9 8 4 2 7 7 2 1-4-2-7-6-2-13 1z" />
            <path d="M74 78q3 8-1 12-3-4-5-9 3-3 6-3z" />
            <path d="M48 86q3 8 8 4 3 5 7 0 3 4 7-1 4 5 6-2-8 4-28-1z" opacity="0.92" />
          </g>
          <path d="M46 77q14 7 28 0" fill="none" stroke="#c9d8e5" stroke-width="1.2" stroke-linecap="round" opacity="0.5" />
          <path d="M47 92q2 3 4 0M55 95q2 3 4 0M63 95q2 3 4 0M70 91q1.6 2.6 3.4 0" fill="none" stroke="#bccfdf" stroke-width="0.85" stroke-linecap="round" opacity="0.55" />

          <!-- 前爪：并拢的圆乎乎白色小爪，叠在蓬松胸毛下方 -->
          <g class="pet-front-legs">
            <ellipse cx="60" cy="105.5" rx="17" ry="3.4" fill="#3d474f" opacity="0.15" />
            <g class="pet-leg-left">
              <path d="M46 86q-2 8 1 13 3 4 8 3 4-1 4-5 1-7-1-12-6 1-12 1z" fill="url(#petLimb)" />
              <ellipse cx="53.8" cy="102.2" rx="7.1" ry="4.7" fill="url(#petLimb)" stroke="#c7d6e3" stroke-width="0.6" />
              <path d="M50 103.4q1.5 1.3 3 0M53.4 104.4q1.5 1.3 3 0" fill="none" stroke="#9db1c2" stroke-width="0.9" stroke-linecap="round" />
              <path d="M49 88q-1 4 0 8" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" opacity="0.55" />
            </g>
            <g v-if="!(licking && lickTarget === 'paw')" class="pet-leg-right">
              <path d="M74 86q2 8-1 13-3 4-8 3-4-1-4-5-1-7 1-12 6 1 12 1z" fill="url(#petLimb)" />
              <ellipse cx="66.2" cy="102.2" rx="7.1" ry="4.7" fill="url(#petLimb)" stroke="#c7d6e3" stroke-width="0.6" />
              <path d="M63.8 103.4q1.5 1.3 3 0M67.2 104.4q1.5 1.3 3 0" fill="none" stroke="#9db1c2" stroke-width="0.9" stroke-linecap="round" />
              <path d="M71 88q1 4 0 8" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" opacity="0.55" />
            </g>
            <path d="M56 87q-1 6 0 11M64 87q1 6 0 11" fill="none" stroke="#cddbe7" stroke-width="0.8" stroke-linecap="round" opacity="0.65" />
          </g>
        </g>

        <g class="pet-head">
          <!-- 耳朵：短圆耳朵 + 内侧耳毛 -->
          <path d="M35 37 31 19q0-4 4-2l16 10z" fill="url(#petEar)" />
          <path d="M85 37 89 19q0-4-4-2L69 27z" fill="url(#petEar)" />
          <path d="M35 37 31 19q0-4 4-2l16 10z" fill="url(#petFurTex)" />
          <path d="M85 37 89 19q0-4-4-2L69 27z" fill="url(#petFurTex)" />
          <path d="M37 31 35 22q-1-2 1-1l9 5z" fill="url(#petEarInner)" />
          <path d="M83 31 85 22q1-2-1-1l-9 5z" fill="url(#petEarInner)" />
          <path d="M37 30l2-5M41 31l3-4M83 30l-2-5M79 31l-3-4" fill="none" stroke="#fff4f7" stroke-width="1.1" stroke-linecap="round" opacity="0.85" />
          <path d="M33 36l-4-4M87 36l4-4M35 31l-3-3M85 31l3-3" fill="none" stroke="#dde7ef" stroke-width="1.4" stroke-linecap="round" opacity="0.75" />

          <!-- 头部毛绒轮廓：脸颊与下颌的大蓬绒毛 -->
          <path d="M35 41l-5 1 3 3-5 2 4 3-4 3 5 2-3 4 6 1M85 41l5 1-3 3 5 2-4 3 4 3-5 2 3 4-6 1" fill="#7b868d" stroke="#6f7a81" stroke-width="0.6" stroke-linejoin="round" />
          <path d="M34 55l-4 3 4 2-3 3 5 1M86 55l4 3-4 2 3 3-5 1" fill="#f8fbfe" stroke="#dfeaf2" stroke-width="0.5" stroke-linejoin="round" />
          <path d="M46 22q3-5 6-1 3-4 6 0 3-4 6 0 3-3 5 2" fill="url(#petHeadGrad)" stroke="#7d888f" stroke-width="0.5" stroke-linejoin="round" />

          <circle cx="60" cy="47" r="27" fill="url(#petHeadGrad)" />
          <circle cx="60" cy="47" r="27" fill="url(#petFaceTex)" />
          <!-- 立体高光与下颌投影 -->
          <ellipse cx="48" cy="30" rx="14" ry="8.5" fill="url(#petGlow)" transform="rotate(-20 48 30)" />
          <path d="M36 58q24 18 48 0" fill="none" stroke="#3f484f" stroke-width="2.4" stroke-linecap="round" opacity="0.2" />

          <!-- 头顶与脸颊的柔软毛流（细而浅，避免糊成一团） -->
          <g fill="none" stroke-linecap="round" opacity="0.42">
            <path d="M42 26q3 2 6 .5M72 26q3 1.5 6-.5M40 32q3 1.8 6 .5M74 32q3 1.3 6-.5" stroke="#f0f5f9" stroke-width="0.9" />
            <path d="M38 39q3 1.6 5.5 .6M76 39q3 1 5.5-.6M37 45q3 1.4 5 .4M78 45q3 1 5-.4" stroke="#e7eef4" stroke-width="0.85" />
            <path d="M38 52q3 1 5 .2M77 52q3 .8 5-.2M43 62q2.5 1.2 5 .2M72 62q2.5 1 5-.2" stroke="#4c565d" stroke-width="0.75" />
          </g>

          <!-- 参考照片：蓝白猫的白色额纹、苹果肌与口鼻 -->
          <path d="M54 23q3-2.5 6 0 3-2.5 6 0l-1 5q1.2 3 .4 5.6l-.8 2.4q0 2 .6 4.2-2.2 2.2-5.2 0-3 2.2-5.2 0 .6-2.2 .6-4.2l-.8-2.4q-.8-2.6 .4-5.6z" fill="url(#petWhite)" />
          <path d="M54 23q3-2.5 6 0 3-2.5 6 0l-1 5q1.2 3 .4 5.6l-.8 2.4q0 2 .6 4.2-2.2 2.2-5.2 0-3 2.2-5.2 0 .6-2.2 .6-4.2l-.8-2.4q-.8-2.6 .4-5.6z" fill="url(#petWhiteTex)" />
          <path d="M58 25q1.6 2.4 3.6 0M59 35q1 1.6 2 0" fill="none" stroke="#c8dbe8" stroke-width="0.9" stroke-linecap="round" opacity="0.75" />
          <ellipse cx="60" cy="59" rx="16" ry="11" fill="url(#petWhite)" />
          <ellipse cx="60" cy="59" rx="16" ry="11" fill="url(#petWhiteTex)" />
          <path d="M34 49q6-3 11 3M86 49q-6-3-11 3" fill="none" stroke="#fbfdff" stroke-width="2.4" stroke-linecap="round" opacity="0.55" />
          <ellipse cx="60" cy="64" rx="9" ry="4" fill="#c3d4e2" opacity="0.3" />

          <ellipse cx="41" cy="55" rx="4.4" ry="2.6" fill="#ff9daf" opacity="0.3" />
          <ellipse cx="79" cy="55" rx="4.4" ry="2.6" fill="#ff9daf" opacity="0.3" />

          <g v-if="state.sleeping" class="pet-eyes-closed">
            <path d="M44 48q5 4 10 0" fill="none" stroke="#3a4148" stroke-width="2.2" stroke-linecap="round" />
            <path d="M66 48q5 4 10 0" fill="none" stroke="#3a4148" stroke-width="2.2" stroke-linecap="round" />
          </g>
          <g v-else-if="happy || pomoMode === 'break'" class="pet-eyes-happy">
            <path d="M44 49q5-6 10 0" fill="none" stroke="#3a4148" stroke-width="2.4" stroke-linecap="round" />
            <path d="M66 49q5-6 10 0" fill="none" stroke="#3a4148" stroke-width="2.4" stroke-linecap="round" />
          </g>
          <g v-else class="pet-eyes" :class="{ blinking }">
            <ellipse cx="48" cy="48" rx="5" ry="5.8" fill="url(#petEye)" stroke="#4b555c" stroke-width="0.8" />
            <ellipse cx="72" cy="48" rx="5" ry="5.8" fill="url(#petEye)" stroke="#4b555c" stroke-width="0.8" />
            <ellipse cx="48" cy="48.4" rx="3.2" ry="4.3" fill="url(#petPupil)" />
            <ellipse cx="72" cy="48.4" rx="3.2" ry="4.3" fill="url(#petPupil)" />
            <circle cx="49.7" cy="45.8" r="1.5" fill="#ffffff" />
            <circle cx="73.7" cy="45.8" r="1.5" fill="#ffffff" />
            <circle cx="46.8" cy="50.7" r="0.8" fill="#ffffff" opacity="0.75" />
            <circle cx="70.8" cy="50.7" r="0.8" fill="#ffffff" opacity="0.75" />
          </g>

          <g v-if="pomoMode === 'focus' || pomoMode === 'focus-paused'" class="pet-glasses">
            <circle cx="48" cy="48" r="8.5" fill="rgba(74, 144, 226, 0.12)" stroke="#4a90e2" stroke-width="1.8" />
            <circle cx="72" cy="48" r="8.5" fill="rgba(74, 144, 226, 0.12)" stroke="#4a90e2" stroke-width="1.8" />
            <path d="M56 48h8" stroke="#4a90e2" stroke-width="1.8" stroke-linecap="round" />
            <path d="M39.5 47 34 45M80.5 47l6-2" stroke="#4a90e2" stroke-width="1.6" stroke-linecap="round" opacity="0.8" />
          </g>

          <path d="M57 56h6l-3 3.4z" fill="url(#petNose)" />
          <path
            d="M60 59.4q0 3.8-4.8 3.8M60 59.4q0 3.8 4.8 3.8"
            fill="none"
            stroke="#6b585d"
            stroke-width="1.4"
            stroke-linecap="round"
          />
          <path
            d="M37 51 24 48M37 55 24 57M83 51l13-3M83 55l13 2"
            stroke="#eef5fb"
            stroke-width="1.2"
            stroke-linecap="round"
            opacity="0.85"
          />

          <path d="M36 69q24 10 48 0" fill="none" stroke="url(#petCollar)" stroke-width="5" stroke-linecap="round" />
          <circle cx="60" cy="75" r="4.2" fill="url(#petBell)" stroke="#c08a24" stroke-width="0.9" />
          <circle cx="58.8" cy="73.8" r="1.3" fill="#ffffff" opacity="0.9" />
          <circle cx="60" cy="76" r="0.7" fill="#a87516" opacity="0.8" />
        </g>

        <!-- 舔爪子：抬起右前爪凑到嘴边，小舌头轻轻舔舐 -->
        <g v-if="licking && lickTarget === 'paw'" class="pet-lick-paw" aria-hidden="true">
          <path d="M73 86c-1-8 0-14 4-19" fill="none" stroke="url(#petLimb)" stroke-width="8.8" stroke-linecap="round" />
          <path d="M73 86c-1-8 0-14 4-19" fill="none" stroke="#c7d6e3" stroke-width="8.8" stroke-linecap="round" opacity="0.22" />
          <path d="M73 86c-1-8 0-14 4-19" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" opacity="0.5" />
          <ellipse cx="73.5" cy="63" rx="7.6" ry="5.6" transform="rotate(-34 73.5 63)" fill="url(#petLimb)" stroke="#c7d6e3" stroke-width="0.7" />
          <path d="M69.5 62l5-3M71.5 64.2l5-3" fill="none" stroke="#9db1c2" stroke-width="0.9" stroke-linecap="round" />
          <path class="pet-tongue" d="M60 60q4.2 1.8 4.4 5.6-3.6-.2-5.2-3.6z" fill="#f08fa4" />
        </g>

        <!-- 舔毛：低头舔胸口与肩侧的毛 -->
        <g v-if="licking && lickTarget === 'fur'" class="pet-lick-fur" aria-hidden="true">
          <path class="pet-tongue" d="M54 65q4.2 2.2 4.4 6.2-3.8-.2-5.4-4z" fill="#f08fa4" />
          <path d="M48 72q2 1.5 4 0M53 76q2 1.5 4 0M48 79q1.8 1.3 3.6 0" fill="none" stroke="#b9ccdc" stroke-width="0.9" stroke-linecap="round" />
          <path d="M66 73q2-1 4 0M67 77q2-1 3.6 0" fill="none" stroke="#b9ccdc" stroke-width="0.8" stroke-linecap="round" opacity="0.7" />
        </g>
      </svg>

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
        <p class="pet-drag-hint">点击小猫互动，按住可拖动位置</p>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.page-pet {
  position: fixed;
  z-index: 60;
  width: 100px;
  height: 104px;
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
  transform: perspective(520px) rotateX(0deg) rotateY(0deg);
  transform-style: preserve-3d;
  transition: transform 220ms var(--ease-out, ease);
}
.pet-figure:hover {
  transform: perspective(520px) rotateX(var(--pet-tilt-x, 0deg)) rotateY(var(--pet-tilt-y, 0deg));
  transition-duration: 120ms;
}
.pet-figure:active {
  cursor: grabbing;
}
.pet-figure:focus-visible {
  outline: 2px solid var(--rd-link, #3f7a67);
  outline-offset: 4px;
}
.pet-svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  animation: pet-breathe 3.6s ease-in-out infinite;
  transform-origin: 50% 92%;
  filter: drop-shadow(0 4px 8px rgba(40, 30, 20, 0.12));
}
.pet-figure.is-happy .pet-svg {
  animation: pet-bounce 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) 1;
}
.pet-figure.is-sleeping .pet-svg {
  animation: pet-sleep-breathe 4.6s ease-in-out infinite;
}
.pet-figure.is-focus .pet-svg {
  animation: pet-focus-breathe 4.8s ease-in-out infinite;
}
.pet-figure.is-focus .pet-tail {
  animation-duration: 5.2s;
}
.pet-figure.is-focus .pet-head {
  animation: none;
}
.pet-figure.is-break .pet-svg {
  animation: pet-break-sway 4s ease-in-out infinite;
}
.pet-figure.is-break .pet-tail {
  animation-duration: 2s;
}
.pet-figure.is-pomo-paused .pet-svg {
  animation-play-state: paused;
}
.pet-figure.is-pomo-paused .pet-tail,
.pet-figure.is-pomo-paused .pet-head {
  animation-play-state: paused;
}
@keyframes pet-focus-breathe {
  0%, 100% { transform: translateY(0) scaleY(1); }
  50% { transform: translateY(-1px) scaleY(1.008); }
}
@keyframes pet-break-sway {
  0%, 100% { transform: translateY(0) rotate(-2deg); }
  50% { transform: translateY(1px) rotate(2deg); }
}
.pet-tail {
  transform-box: fill-box;
  transform-origin: 0% 100%;
  animation: pet-tail 2.8s ease-in-out infinite;
}
.pet-head {
  transform-box: fill-box;
  transform-origin: 50% 100%;
  animation: pet-head 4.4s ease-in-out infinite;
}
.pet-figure.is-sleeping .pet-head {
  animation: pet-sleep-head 4.6s ease-in-out infinite;
}
.pet-figure.is-sleeping .pet-tail {
  animation-duration: 6.4s;
}
.pet-figure.is-licking-paw .pet-head {
  animation: pet-lick-paw-head 1.9s ease-in-out;
}
.pet-figure.is-licking-fur .pet-head {
  animation: pet-lick-fur-head 2.3s ease-in-out;
}
.pet-lick-paw,
.pet-lick-fur {
  transform-box: fill-box;
  transform-origin: 50% 100%;
}
.pet-lick-paw {
  animation: pet-lick-paw-motion 1.9s ease-in-out;
}
.pet-tongue {
  transform-box: fill-box;
  transform-origin: 50% 0%;
  animation: pet-lick-tongue 0.5s ease-in-out 3;
}
@keyframes pet-sleep-head {
  0%, 100% { transform: rotate(3deg) translateY(1.5px); }
  50% { transform: rotate(4.5deg) translateY(2.5px); }
}
@keyframes pet-lick-paw-head {
  0%, 100% { transform: rotate(0deg) translateY(0); }
  25%, 80% { transform: rotate(-2.4deg) translateY(0.8px); }
}
@keyframes pet-lick-fur-head {
  0%, 100% { transform: rotate(0deg) translate(0, 0); }
  25% { transform: rotate(7deg) translate(-2px, 4px); }
  55% { transform: rotate(5deg) translate(-1px, 5px); }
  80% { transform: rotate(7deg) translate(-2px, 4px); }
}
@keyframes pet-lick-paw-motion {
  0%, 100% { transform: translate(0, 0) rotate(0deg); }
  20% { transform: translate(-1px, -1.5px) rotate(-3deg); }
  50% { transform: translate(-2px, -2px) rotate(-5deg); }
  80% { transform: translate(-1px, -1.5px) rotate(-3deg); }
}
@keyframes pet-lick-tongue {
  0%, 100% { transform: scaleY(0.55) rotate(0deg); }
  50% { transform: scaleY(1.12) rotate(-4deg); }
}
.pet-eyes {
  transform-box: fill-box;
  transform-origin: center;
}
.pet-eyes.blinking {
  animation: pet-blink 150ms ease;
}
.pet-shadow {
  animation: pet-shadow 3.6s ease-in-out infinite;
  transform-origin: center;
}
.pet-figure.is-happy .pet-hearts {
  opacity: 1;
}
@keyframes pet-breathe {
  0%, 100% { transform: translateY(0) scaleY(1); }
  50% { transform: translateY(-2px) scaleY(1.015); }
}
@keyframes pet-sleep-breathe {
  0%, 100% { transform: translateY(0) scaleY(1); }
  50% { transform: translateY(1.5px) scaleY(0.985); }
}
@keyframes pet-bounce {
  0% { transform: translateY(0) scale(1); }
  40% { transform: translateY(-10px) scale(1.04, 0.97); }
  70% { transform: translateY(0) scale(0.98, 1.03); }
  100% { transform: translateY(0) scale(1); }
}
@keyframes pet-tail {
  0%, 100% { transform: rotate(-6deg); }
  50% { transform: rotate(9deg); }
}
@keyframes pet-head {
  0%, 100% { transform: rotate(-1.5deg); }
  50% { transform: rotate(1.5deg); }
}
@keyframes pet-blink {
  0%, 100% { transform: scaleY(1); }
  50% { transform: scaleY(0.12); }
}
@keyframes pet-shadow {
  0%, 100% { transform: scaleX(1); opacity: 1; }
  50% { transform: scaleX(0.94); opacity: 0.85; }
}

.pet-hearts {
  position: absolute;
  left: 50%;
  top: 6px;
  width: 0;
  height: 0;
  pointer-events: none;
  z-index: 3;
}
.pet-heart {
  position: absolute;
  left: 0;
  top: 0;
  font-size: 15px;
  line-height: 1;
  color: #ff6f91;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
  animation: pet-heart-float 1s ease-out forwards;
  opacity: 0;
}
.pet-heart:nth-child(2n) {
  color: #ff9f5a;
  font-size: 13px;
}
.pet-heart:nth-child(3n) {
  color: #ff7aa8;
  font-size: 12px;
}
@keyframes pet-heart-float {
  0% { opacity: 0; transform: translate(0, 0) scale(0.5); }
  18% { opacity: 1; transform: translate(calc(var(--hx) * 0.35), -10px) scale(1.1); }
  100% { opacity: 0; transform: translate(var(--hx), -46px) scale(0.85); }
}

.pet-zzz {
  position: absolute;
  right: 4px;
  top: 2px;
  display: flex;
  gap: 1px;
  align-items: flex-end;
  pointer-events: none;
  color: var(--rd-ink-muted, #7b827d);
  font-weight: 700;
  font-style: normal;
}
.pet-zzz i {
  font-style: normal;
  animation: pet-zzz 2.2s ease-in-out infinite;
}
.pet-zzz i:nth-child(1) { font-size: 11px; animation-delay: 0s; }
.pet-zzz i:nth-child(2) { font-size: 13px; animation-delay: 0.3s; }
.pet-zzz i:nth-child(3) { font-size: 15px; animation-delay: 0.6s; }
@keyframes pet-zzz {
  0%, 100% { opacity: 0.25; transform: translateY(0); }
  50% { opacity: 0.9; transform: translateY(-5px); }
}

.pet-toggle {
  position: absolute;
  right: -2px;
  bottom: 6px;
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
.pet-toggle:hover {
  color: var(--rd-link, #3f7a67);
  border-color: var(--rd-link, #3f7a67);
}
.pet-toggle:active {
  transform: scale(0.92);
}

.pet-bubble {
  position: absolute;
  right: 4px;
  bottom: calc(100% + 6px);
  width: max-content;
  max-width: 200px;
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
.page-pet.is-left .pet-bubble {
  right: auto;
  left: 4px;
}

.pet-pomo-badge {
  position: absolute;
  right: 2px;
  bottom: calc(100% + 4px);
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 8px;
  border-radius: 999px;
  border: 1px solid var(--rd-border, #ebe2d7);
  background: var(--rd-surface, #fffdf9);
  color: var(--rd-link, #3f7a67);
  font-size: 10.5px;
  font-weight: 600;
  white-space: nowrap;
  box-shadow: 0 4px 12px rgba(30, 25, 20, 0.12);
  pointer-events: none;
  z-index: 3;
}
.page-pet.is-left .pet-pomo-badge {
  right: auto;
  left: 2px;
}
.pet-pomo-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #4a90e2;
  animation: pet-pomo-pulse 1.4s ease-in-out infinite;
}
.pet-pomo-badge.is-break {
  color: #c07a34;
}
.pet-pomo-badge.is-break .pet-pomo-dot {
  background: #e8a54b;
}
.pet-pomo-badge.is-focus-paused,
.pet-pomo-badge.is-break-paused {
  color: var(--rd-ink-muted, #7b827d);
}
.pet-pomo-badge.is-focus-paused .pet-pomo-dot,
.pet-pomo-badge.is-break-paused .pet-pomo-dot {
  background: var(--rd-ink-faint, #8a918c);
  animation: none;
}
@keyframes pet-pomo-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.45; transform: scale(0.8); }
}

.pet-pomo {
  margin-top: 9px;
  padding: 8px 9px;
  border-radius: 8px;
  background: rgba(74, 144, 226, 0.08);
  border: 1px solid rgba(74, 144, 226, 0.18);
}
.pet-pomo.is-break {
  background: rgba(232, 165, 75, 0.1);
  border-color: rgba(232, 165, 75, 0.22);
}
.pet-pomo-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11px;
  color: var(--rd-ink-muted, #7b827d);
}
.pet-pomo-head strong {
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
  color: var(--rd-ink-strong, #26302c);
}
.pet-pomo-bar {
  display: block;
  height: 4px;
  margin-top: 6px;
  border-radius: 999px;
  background: rgba(74, 144, 226, 0.16);
  overflow: hidden;
}
.pet-pomo.is-break .pet-pomo-bar {
  background: rgba(232, 165, 75, 0.2);
}
.pet-pomo-bar i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: #4a90e2;
  transition: width 400ms linear;
}
.pet-pomo.is-break .pet-pomo-bar i {
  background: #e8a54b;
}
.pet-pomo-task {
  margin: 5px 0 0;
  font-size: 10.5px;
  line-height: 1.45;
  color: var(--rd-ink-faint, #8a918c);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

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
.pet-reminder-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  user-select: none;
}
.pet-reminder-toggle input {
  width: 13px;
  height: 13px;
  margin: 0;
  accent-color: var(--rd-link, #3f7a67);
  cursor: pointer;
}
.pet-reminder-btn {
  height: 22px;
  padding: 0 7px;
  border-radius: 5px;
  border: 1px solid var(--rd-border, #ebe2d7);
  background: var(--rd-soft, #f8f6f1);
  color: var(--rd-link, #3f7a67);
  font-size: 10.5px;
  cursor: pointer;
}
.pet-reminder-btn:hover {
  border-color: var(--rd-link, #3f7a67);
}
.pet-reminder-state {
  font-size: 10px;
  color: var(--rd-ink-faint, #8a918c);
  white-space: nowrap;
}

.pet-panel {
  position: absolute;
  right: 0;
  bottom: calc(100% + 10px);
  width: 230px;
  padding: 12px 13px 11px;
  border-radius: 12px;
  border: 1px solid var(--rd-border, #ebe2d7);
  background: var(--rd-surface, #fffdf9);
  color: var(--rd-ink, #333a36);
  box-shadow: 0 12px 32px rgba(30, 25, 20, 0.16);
  z-index: 5;
  cursor: default;
}
.page-pet.is-left .pet-panel {
  right: auto;
  left: 0;
}
.page-pet.is-below .pet-panel {
  bottom: auto;
  top: calc(100% + 10px);
}
.page-pet.is-below .pet-bubble {
  bottom: auto;
  top: calc(100% + 6px);
}
.pet-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 9px;
}
.pet-panel-title {
  display: flex;
  align-items: baseline;
  gap: 6px;
}
.pet-name {
  font-size: 13px;
  font-weight: 700;
  color: var(--rd-ink-strong, #26302c);
}
.pet-level {
  font-size: 10.5px;
  font-weight: 600;
  color: var(--rd-link, #3f7a67);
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
.pet-panel-close:hover {
  background: var(--rd-soft, #f8f6f1);
  color: var(--rd-ink-strong, #26302c);
}
.pet-stats {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.pet-stat {
  display: grid;
  grid-template-columns: 30px 1fr 24px;
  align-items: center;
  gap: 7px;
  font-size: 11px;
  color: var(--rd-ink-muted, #7b827d);
}
.pet-stat-value {
  text-align: right;
  font-variant-numeric: tabular-nums;
  color: var(--rd-ink-faint, #8a918c);
}
.pet-bar {
  display: block;
  height: 5px;
  border-radius: 999px;
  background: var(--rd-track, #e3e9e5);
  overflow: hidden;
}
.pet-bar i {
  display: block;
  height: 100%;
  border-radius: inherit;
  transition: width 360ms var(--ease-out, ease);
}
.pet-bar .is-hunger { background: #f5a623; }
.pet-bar .is-mood { background: #ff7a9c; }
.pet-bar .is-energy { background: #4a90e2; }

.pet-status {
  margin: 9px 0 9px;
  padding-top: 8px;
  border-top: 1px dashed var(--rd-border, #ebe2d7);
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--rd-ink-muted, #7b827d);
}
.pet-actions {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 5px;
}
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
.pet-actions button:hover {
  border-color: var(--rd-link, #3f7a67);
  color: var(--rd-link, #3f7a67);
  background: var(--rd-surface, #fffdf9);
}
.pet-actions button:active {
  transform: scale(0.95);
}
.pet-drag-hint {
  margin: 8px 0 0;
  font-size: 10.5px;
  text-align: center;
  color: var(--rd-ink-faint, #8a918c);
}

/* 气泡 / 面板过渡 */
.pet-pop-enter-active,
.pet-pop-leave-active {
  transition: opacity 180ms var(--ease-out, ease), transform 220ms var(--ease-spring, ease);
}
.pet-pop-enter-from,
.pet-pop-leave-to {
  opacity: 0;
  transform: translateY(6px) scale(0.96);
}

@media (max-width: 720px) {
  .page-pet {
    width: 84px;
    height: 88px;
  }
  .pet-panel {
    width: 214px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .pet-svg,
  .pet-tail,
  .pet-head,
  .pet-shadow,
  .pet-zzz i,
  .pet-heart {
    animation: none !important;
  }
}
</style>
