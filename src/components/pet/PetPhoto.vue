<script setup lang="ts">
import { computed } from 'vue'
import type { PetPomoMode } from '../../composables/usePagePet'

const PET_IMAGES = {
  sit: '/pet/sit.webp',
  sitBlink: '/pet/sit-blink.webp',
  paw: '/pet/paw.webp',
  groom: '/pet/groom.webp',
  sleep: '/pet/sleep.webp',
} as const

const props = defineProps<{
  sleeping: boolean
  happy: boolean
  blinking: boolean
  licking: boolean
  lickTarget: 'paw' | 'fur'
  dragging: boolean
  pomoMode: PetPomoMode
}>()

const petImage = computed(() => {
  if (props.sleeping) return PET_IMAGES.sleep
  if (props.licking) return props.lickTarget === 'paw' ? PET_IMAGES.paw : PET_IMAGES.groom
  return PET_IMAGES.sit
})

const isSit = computed(() => !props.sleeping && !props.licking)
const isFocus = computed(() => props.pomoMode === 'focus' || props.pomoMode === 'focus-paused')
const isBreak = computed(() => props.pomoMode === 'break' || props.pomoMode === 'break-paused')
const isPaused = computed(() => props.pomoMode === 'focus-paused' || props.pomoMode === 'break-paused')

// 暴露预加载方法供外层挂载时调用
if (typeof Image !== 'undefined') {
  for (const src of Object.values(PET_IMAGES)) {
    const img = new Image()
    img.src = src
  }
}
</script>

<template>
  <span
    class="pp-stage"
    :class="{
      'is-sleeping': sleeping,
      'is-happy': happy,
      'is-licking': licking,
      'is-dragging': dragging,
      'is-focus': isFocus,
      'is-break': isBreak,
      'is-paused': isPaused,
    }"
    aria-hidden="true"
  >
    <!-- 更柔和的地面椭圆投影，替代硬阴影 -->
    <span class="pp-ground-shadow" aria-hidden="true"></span>

    <Transition name="pp-fade">
      <span :key="petImage" class="pp-layer">
        <img
          class="pp-img"
          :class="{ 'is-sleep': sleeping }"
          :src="petImage"
          alt=""
          draggable="false"
        />
      </span>
    </Transition>

    <!-- 眨眼 / 开心眯眼：仅使用同一只猫的真实闭眼眼睑贴图（已移除易穿帮的 clip-path 尾巴叠层） -->
    <img
      v-if="isSit"
      class="pp-blink-layer"
      :class="{ 'is-visible': blinking || happy }"
      :src="PET_IMAGES.sitBlink"
      alt=""
      draggable="false"
    />
  </span>
</template>

<style scoped>
.pp-stage {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  transform-origin: 50% 94%;
  animation: pp-breathe 4s ease-in-out infinite;
  transition: transform 180ms ease;
}
.pp-stage.is-sleeping {
  animation: pp-sleep-breathe 5s ease-in-out infinite;
}
.pp-stage.is-happy {
  animation: pp-bounce 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) 1;
}
.pp-stage.is-licking {
  animation: pp-groom-nod 1.2s ease-in-out infinite;
}
.pp-stage.is-dragging {
  animation: none;
  transform: scale(1.04) translateY(-3px);
}
.pp-stage.is-focus {
  animation-duration: 5.4s;
}
.pp-stage.is-break {
  animation: pp-break-sway 4.4s ease-in-out infinite;
}
.pp-stage.is-paused {
  animation-play-state: paused;
}

.pp-ground-shadow {
  position: absolute;
  left: 50%;
  bottom: 4px;
  width: 68%;
  height: 14px;
  transform: translateX(-50%);
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(28, 36, 46, 0.22) 0%, rgba(28, 36, 46, 0) 72%);
  pointer-events: none;
  transition: transform 200ms ease, opacity 200ms ease;
}
.pp-stage.is-dragging .pp-ground-shadow {
  transform: translateX(-50%) scale(0.75);
  opacity: 0.45;
}

.pp-layer {
  position: absolute;
  inset: 0;
  display: block;
}
.pp-img,
.pp-blink-layer {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
  user-select: none;
  -webkit-user-drag: none;
  filter: drop-shadow(0 4px 8px rgba(28, 36, 46, 0.14));
  transition: filter 220ms ease;
}
.pp-stage.is-focus .pp-img,
.pp-stage.is-focus .pp-blink-layer {
  filter: drop-shadow(0 4px 8px rgba(28, 36, 46, 0.14)) drop-shadow(0 0 8px rgba(74, 144, 226, 0.28));
}
.pp-blink-layer {
  opacity: 0;
  z-index: 2;
}
.pp-blink-layer.is-visible {
  opacity: 1;
}

/* 暗色主题下微调亮度与对比，让写实毛发自然融入深色背景 */
:global(html[data-theme='dark']) .pp-img,
:global(html[data-theme='dark']) .pp-blink-layer {
  filter: brightness(0.88) contrast(1.04) drop-shadow(0 6px 14px rgba(0, 0, 0, 0.45));
}
:global(html[data-theme='dark']) .pp-ground-shadow {
  background: radial-gradient(ellipse at center, rgba(0, 0, 0, 0.5) 0%, rgba(0, 0, 0, 0) 72%);
}

.pp-fade-enter-active,
.pp-fade-leave-active {
  transition: opacity 240ms var(--ease-out, ease), transform 280ms var(--ease-out, ease);
}
.pp-fade-enter-from {
  opacity: 0;
  transform: translateY(4px) scale(0.97);
}
.pp-fade-leave-to {
  opacity: 0;
  transform: translateY(-3px) scale(1.02);
}

@keyframes pp-breathe {
  0%, 100% { transform: translateY(0) scale(1, 1); }
  50% { transform: translateY(-1.2px) scale(1.01, 0.992); }
}
@keyframes pp-sleep-breathe {
  0%, 100% { transform: translateY(0) scaleY(1); }
  50% { transform: translateY(1px) scaleY(0.986); }
}
@keyframes pp-bounce {
  0% { transform: translateY(0) scale(1); }
  40% { transform: translateY(-7px) scale(1.025, 0.975); }
  70% { transform: translateY(0) scale(0.985, 1.02); }
  100% { transform: translateY(0) scale(1); }
}
@keyframes pp-groom-nod {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(1.2px) rotate(0.6deg); }
}
@keyframes pp-break-sway {
  0%, 100% { transform: translateY(0) rotate(-1.2deg); }
  50% { transform: translateY(0.8px) rotate(1.2deg); }
}

@media (prefers-reduced-motion: reduce) {
  .pp-stage {
    animation: none !important;
  }
}
</style>
