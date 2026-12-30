<script setup lang="ts">
import { computed, onMounted } from 'vue'
import type { PetPomoMode } from '../../composables/usePagePet'

const PIXEL_IMAGES = {
  sit: '/pet/pixel/sit.webp',
  happy: '/pet/pixel/happy.webp',
  paw: '/pet/pixel/paw.webp',
  groom: '/pet/pixel/groom.webp',
  sleep: '/pet/pixel/sleep.webp',
} as const

const props = defineProps<{
  sleeping: boolean
  happy: boolean
  hungry: boolean
  blinking: boolean
  licking: boolean
  lickTarget: 'paw' | 'fur'
  dragging: boolean
  pomoMode: PetPomoMode
}>()

const currentSrc = computed(() => {
  if (props.sleeping) return PIXEL_IMAGES.sleep
  // 与写实版一致：舔爪子用 paw 帧，舔毛用 groom 帧
  if (props.licking) return props.lickTarget === 'paw' ? PIXEL_IMAGES.paw : PIXEL_IMAGES.groom
  if (props.happy || props.blinking) return PIXEL_IMAGES.happy
  return PIXEL_IMAGES.sit
})

const isFocus = computed(() => props.pomoMode === 'focus' || props.pomoMode === 'focus-paused')
const isBreak = computed(() => props.pomoMode === 'break' || props.pomoMode === 'break-paused')
const isPaused = computed(() => props.pomoMode === 'focus-paused' || props.pomoMode === 'break-paused')

onMounted(() => {
  if (typeof Image === 'undefined') return
  for (const src of Object.values(PIXEL_IMAGES)) {
    const img = new Image()
    img.src = src
  }
})
</script>

<template>
  <span
    class="px-stage"
    :class="{
      'is-sleeping': sleeping,
      'is-happy': happy,
      'is-hungry': hungry,
      'is-licking': licking,
      'is-lick-paw': licking && lickTarget === 'paw',
      'is-lick-fur': licking && lickTarget === 'fur',
      'is-dragging': dragging,
      'is-focus': isFocus,
      'is-break': isBreak,
      'is-paused': isPaused,
    }"
    aria-hidden="true"
  >
    <span class="px-shadow" aria-hidden="true"></span>
    <img class="px-img" :src="currentSrc" alt="" draggable="false" />
  </span>
</template>

<style scoped>
.px-stage {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  pointer-events: none;
  transform-origin: 50% 94%;
  animation: px-breathe 3.6s ease-in-out infinite;
  transition: transform 160ms ease;
}
.px-stage.is-sleeping {
  animation: px-sleep 4.8s ease-in-out infinite;
}
.px-stage.is-happy {
  animation: px-hop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) 1;
}
/* 与写实版一致：舔爪/舔毛都带轻微点头动作；舔爪用 paw 帧，舔毛暂无专用帧则沿用坐姿帧 */
.px-stage.is-licking {
  animation: px-groom-nod 1.2s ease-in-out infinite;
}
.px-stage.is-dragging {
  animation: none;
  transform: translateY(-5px) scale(1.05) rotate(-3deg);
}
.px-stage.is-focus {
  animation-duration: 5.2s;
}
.px-stage.is-break {
  animation: px-sway 4.2s ease-in-out infinite;
}
.px-stage.is-paused {
  animation-play-state: paused;
}

.px-shadow {
  position: absolute;
  left: 50%;
  bottom: 4px;
  width: 64%;
  height: 12px;
  transform: translateX(-50%);
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(28, 34, 44, 0.2) 0%, rgba(28, 34, 44, 0) 72%);
  pointer-events: none;
  transition: transform 180ms ease, opacity 180ms ease;
}
.px-stage.is-dragging .px-shadow {
  transform: translateX(-50%) scale(0.7);
  opacity: 0.4;
}

.px-img {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  object-fit: contain;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
  pointer-events: none;
  user-select: none;
  -webkit-user-drag: none;
  filter: drop-shadow(0 4px 8px rgba(26, 32, 42, 0.14));
  transition: filter 200ms ease;
}
.px-stage.is-focus .px-img {
  filter: drop-shadow(0 4px 8px rgba(26, 32, 42, 0.14)) drop-shadow(0 0 8px rgba(74, 144, 226, 0.3));
}

:global(html[data-theme='dark']) .px-img {
  filter: brightness(0.92) contrast(1.04) drop-shadow(0 6px 14px rgba(0, 0, 0, 0.45));
}
:global(html[data-theme='dark']) .px-shadow {
  background: radial-gradient(ellipse at center, rgba(0, 0, 0, 0.48) 0%, rgba(0, 0, 0, 0) 72%);
}

@keyframes px-breathe {
  0%, 100% { transform: translateY(0) scale(1, 1); }
  50% { transform: translateY(-1.5px) scale(1.016, 0.986); }
}
@keyframes px-sleep {
  0%, 100% { transform: translateY(0) scaleY(1); }
  50% { transform: translateY(1px) scaleY(0.982); }
}
@keyframes px-hop {
  0% { transform: translateY(0) scale(1); }
  38% { transform: translateY(-9px) scale(1.04, 0.96); }
  72% { transform: translateY(0) scale(0.98, 1.03); }
  100% { transform: translateY(0) scale(1); }
}
@keyframes px-groom-nod {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(1.2px) rotate(0.6deg); }
}
@keyframes px-sway {
  0%, 100% { transform: translateY(0) rotate(-1.4deg); }
  50% { transform: translateY(0.8px) rotate(1.4deg); }
}

@media (prefers-reduced-motion: reduce) {
  .px-stage {
    animation: none !important;
  }
}
</style>
