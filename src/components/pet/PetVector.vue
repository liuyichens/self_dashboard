<script setup lang="ts">
import { computed } from 'vue'
import type { PetPomoMode } from '../../composables/usePagePet'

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

const isFocus = computed(() => props.pomoMode === 'focus' || props.pomoMode === 'focus-paused')
const isBreak = computed(() => props.pomoMode === 'break' || props.pomoMode === 'break-paused')
const isPaused = computed(() => props.pomoMode === 'focus-paused' || props.pomoMode === 'break-paused')
const eyesClosed = computed(() => props.sleeping || props.blinking)
const eyesHappy = computed(() => !props.sleeping && props.happy)
</script>

<template>
  <svg
    class="pv-svg"
    :class="{
      'is-sleeping': sleeping,
      'is-happy': happy,
      'is-hungry': hungry,
      'is-licking': licking,
      'is-dragging': dragging,
      'is-focus': isFocus,
      'is-break': isBreak,
      'is-paused': isPaused,
    }"
    viewBox="0 0 140 140"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <!-- 地面柔和投影 -->
    <ellipse class="pv-shadow" cx="70" cy="123" rx="34" ry="7" />

    <!-- 睡觉姿态：蜷缩成小圆团 -->
    <g v-if="sleeping" class="pv-sleep-group">
      <!-- 尾巴绕身 -->
      <path
        class="pv-tail-curl"
        d="M104 102c8-2 13-11 7-17-4-4-11-1-12 5"
        stroke="var(--pv-fur)"
        stroke-width="10"
        stroke-linecap="round"
        fill="none"
      />
      <!-- 身体 -->
      <ellipse cx="68" cy="100" rx="38" ry="22" fill="var(--pv-fur)" stroke="var(--pv-outline)" stroke-width="2.4" />
      <!-- 胸腹白毛 -->
      <ellipse cx="62" cy="106" rx="22" ry="12" fill="var(--pv-belly)" />
      <!-- 背部浅纹 -->
      <path d="M62 81c4 3 8 3 12 0M76 83c3 3 7 3 10 0" stroke="var(--pv-stripe)" stroke-width="2.6" stroke-linecap="round" opacity="0.55" />
      <!-- 头部（趴在爪上） -->
      <g transform="translate(-8, 2)">
        <path d="M36 96l-3-16 14 8" fill="var(--pv-fur)" stroke="var(--pv-outline)" stroke-width="2.3" stroke-linejoin="round" />
        <path d="M72 90l9-12-2 17" fill="var(--pv-fur)" stroke="var(--pv-outline)" stroke-width="2.3" stroke-linejoin="round" />
        <path d="M39 91l-1-8 7 5" fill="var(--pv-ear-inner)" />
        <path d="M72 88l5-6-1 8" fill="var(--pv-ear-inner)" />
        <ellipse cx="56" cy="99" rx="22" ry="16" fill="var(--pv-fur)" stroke="var(--pv-outline)" stroke-width="2.4" />
        <ellipse cx="56" cy="104" rx="14" ry="9" fill="var(--pv-belly)" />
        <!-- 闭眼 -->
        <path d="M44 98c2.5 2.5 6 2.5 8.5 0" stroke="var(--pv-outline)" stroke-width="2.2" stroke-linecap="round" />
        <path d="M60 98c2.5 2.5 6 2.5 8.5 0" stroke="var(--pv-outline)" stroke-width="2.2" stroke-linecap="round" />
        <!-- 腮红 -->
        <ellipse cx="42" cy="104" rx="4" ry="2.2" fill="var(--pv-blush)" opacity="0.55" />
        <ellipse cx="70" cy="104" rx="4" ry="2.2" fill="var(--pv-blush)" opacity="0.55" />
        <!-- 鼻子与小嘴 -->
        <path d="M54 102.5h4l-2 2.4-2-2.4Z" fill="var(--pv-nose)" />
        <path d="M56 105c-1.4 1.8-3.4 1.8-4.5 0.6M56 105c1.4 1.8 3.4 1.8 4.5 0.6" stroke="var(--pv-outline)" stroke-width="1.6" stroke-linecap="round" />
      </g>
      <!-- 前爪 -->
      <ellipse cx="38" cy="116" rx="9" ry="5.5" fill="var(--pv-belly)" stroke="var(--pv-outline)" stroke-width="2.2" />
      <ellipse cx="64" cy="117" rx="9" ry="5.5" fill="var(--pv-belly)" stroke="var(--pv-outline)" stroke-width="2.2" />
    </g>

    <!-- 常规端坐 / 互动 / 专注 / 拖拽姿态 -->
    <g v-else class="pv-body-group">
      <!-- 尾巴（独立枢轴平滑摇摆） -->
      <g class="pv-tail">
        <path
          d="M95 106c15-2 24-13 21-26-2-8-10-10-11-3-1 6 5 11-1 18-3 3-7 4-11 4"
          stroke="var(--pv-outline)"
          stroke-width="12.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          fill="none"
        />
        <path
          d="M95 106c15-2 24-13 21-26-2-8-10-10-11-3-1 6 5 11-1 18-3 3-7 4-11 4"
          stroke="var(--pv-fur)"
          stroke-width="8"
          stroke-linecap="round"
          stroke-linejoin="round"
          fill="none"
        />
        <circle cx="106" cy="77" r="3.8" fill="var(--pv-belly)" />
      </g>

      <!-- 身体 -->
      <g class="pv-torso">
        <path
          d="M44 74c-4 14-6 31-3 43 2 6 12 8 29 8s27-2 29-8c3-12 1-29-3-43"
          fill="var(--pv-fur)"
          stroke="var(--pv-outline)"
          stroke-width="2.5"
          stroke-linejoin="round"
        />
        <!-- 肚皮白毛 -->
        <path
          d="M53 79c-3 12-4 28-1 38 4 4 32 4 36 0 3-10 2-26-1-38Z"
          fill="var(--pv-belly)"
        />
        <!-- 项圈与小铃铛 -->
        <path
          d="M49 77c12 6 30 6 42 0"
          stroke="var(--pv-collar)"
          stroke-width="5.2"
          stroke-linecap="round"
        />
        <circle cx="70" cy="83.5" r="4.8" fill="var(--pv-bell)" stroke="var(--pv-outline)" stroke-width="1.8" />
        <circle cx="70" cy="84" r="1.2" fill="var(--pv-outline)" />

        <!-- 后腿小脚 / 拖拽时垂脚 -->
        <g v-if="dragging" class="pv-dangle-paws">
          <ellipse cx="52" cy="126" rx="7.5" ry="9" fill="var(--pv-belly)" stroke="var(--pv-outline)" stroke-width="2.2" />
          <ellipse cx="88" cy="126" rx="7.5" ry="9" fill="var(--pv-belly)" stroke="var(--pv-outline)" stroke-width="2.2" />
          <ellipse cx="58" cy="108" rx="6.5" ry="9" fill="var(--pv-belly)" stroke="var(--pv-outline)" stroke-width="2.1" transform="rotate(14 58 108)" />
          <ellipse cx="82" cy="108" rx="6.5" ry="9" fill="var(--pv-belly)" stroke="var(--pv-outline)" stroke-width="2.1" transform="rotate(-14 82 108)" />
        </g>
        <g v-else>
          <!-- 左前爪 -->
          <g :class="{ 'pv-lick-paw': licking && lickTarget === 'paw' }">
            <ellipse cx="56" cy="117" rx="8.5" ry="7" fill="var(--pv-belly)" stroke="var(--pv-outline)" stroke-width="2.2" />
            <path d="M53.5 119.5v2.2M58.5 119.5v2.2" stroke="var(--pv-outline)" stroke-width="1.5" stroke-linecap="round" opacity="0.6" />
          </g>
          <!-- 右前爪 -->
          <ellipse cx="84" cy="117" rx="8.5" ry="7" fill="var(--pv-belly)" stroke="var(--pv-outline)" stroke-width="2.2" />
          <path d="M81.5 119.5v2.2M86.5 119.5v2.2" stroke="var(--pv-outline)" stroke-width="1.5" stroke-linecap="round" opacity="0.6" />
        </g>

        <!-- 休息模式：捧着一杯热茶 -->
        <g v-if="isBreak && !dragging" class="pv-mug" transform="translate(61, 95)">
          <rect x="0" y="6" width="18" height="15" rx="3.5" fill="var(--pv-mug)" stroke="var(--pv-outline)" stroke-width="2" />
          <path d="M18 10h3a3.2 3.2 0 0 1 0 6h-3" stroke="var(--pv-outline)" stroke-width="2" fill="none" />
          <path class="pv-steam pv-steam-1" d="M6 3c-1.5-2 1.5-3.5 0-5.5" stroke="var(--pv-steam)" stroke-width="1.6" stroke-linecap="round" />
          <path class="pv-steam pv-steam-2" d="M12 2c-1.5-2 1.5-3.5 0-5.5" stroke="var(--pv-steam)" stroke-width="1.6" stroke-linecap="round" />
        </g>
      </g>

      <!-- 头部 -->
      <g class="pv-head">
        <!-- 左耳 -->
        <g class="pv-ear pv-ear-l">
          <path d="M40 44L33 17l24 14" fill="var(--pv-fur)" stroke="var(--pv-outline)" stroke-width="2.5" stroke-linejoin="round" />
          <path d="M41 40l-4-16 14 9" fill="var(--pv-ear-inner)" />
        </g>
        <!-- 右耳 -->
        <g class="pv-ear pv-ear-r">
          <path d="M100 44l7-27-24 14" fill="var(--pv-fur)" stroke="var(--pv-outline)" stroke-width="2.5" stroke-linejoin="round" />
          <path d="M99 40l4-16-14 9" fill="var(--pv-ear-inner)" />
        </g>

        <!-- 脸部轮廓 -->
        <ellipse cx="70" cy="54" rx="34" ry="27" fill="var(--pv-fur)" stroke="var(--pv-outline)" stroke-width="2.5" />
        <!-- 额头花纹 -->
        <path d="M63 30c2 5 12 5 14 0" stroke="var(--pv-stripe)" stroke-width="3" stroke-linecap="round" opacity="0.5" />
        <path d="M70 28v7" stroke="var(--pv-stripe)" stroke-width="3" stroke-linecap="round" opacity="0.5" />
        <!-- 脸颊白毛 -->
        <path d="M45 60c0-10 11-16 25-16s25 6 25 16c0 12-11 19-25 19s-25-7-25-19Z" fill="var(--pv-belly)" />

        <!-- 眼睛 -->
        <g v-if="eyesHappy">
          <path d="M51 55c2.5-4.5 7.5-4.5 10 0" stroke="var(--pv-outline)" stroke-width="2.6" stroke-linecap="round" />
          <path d="M79 55c2.5-4.5 7.5-4.5 10 0" stroke="var(--pv-outline)" stroke-width="2.6" stroke-linecap="round" />
        </g>
        <g v-else-if="eyesClosed">
          <path d="M51 54c2.5 2.4 7.5 2.4 10 0" stroke="var(--pv-outline)" stroke-width="2.4" stroke-linecap="round" />
          <path d="M79 54c2.5 2.4 7.5 2.4 10 0" stroke="var(--pv-outline)" stroke-width="2.4" stroke-linecap="round" />
        </g>
        <g v-else>
          <ellipse cx="56" cy="53" rx="5.2" ry="5.6" fill="var(--pv-eye)" />
          <ellipse cx="84" cy="53" rx="5.2" ry="5.6" fill="var(--pv-eye)" />
          <circle cx="57.7" cy="51.2" r="2" fill="#fff" />
          <circle cx="85.7" cy="51.2" r="2" fill="#fff" />
          <circle cx="54.2" cy="55.2" r="0.9" fill="#fff" opacity="0.8" />
          <circle cx="82.2" cy="55.2" r="0.9" fill="#fff" opacity="0.8" />
        </g>

        <!-- 专注模式：小圆眼镜 -->
        <g v-if="isFocus" class="pv-glasses">
          <circle cx="56" cy="53" r="9.2" fill="rgba(74,144,226,0.08)" stroke="var(--pv-accent)" stroke-width="2" />
          <circle cx="84" cy="53" r="9.2" fill="rgba(74,144,226,0.08)" stroke="var(--pv-accent)" stroke-width="2" />
          <path d="M65.2 53h9.6" stroke="var(--pv-accent)" stroke-width="2" stroke-linecap="round" />
        </g>

        <!-- 腮红 -->
        <ellipse cx="45" cy="60" rx="5" ry="2.8" fill="var(--pv-blush)" :opacity="happy ? 0.85 : 0.42" />
        <ellipse cx="95" cy="60" rx="5" ry="2.8" fill="var(--pv-blush)" :opacity="happy ? 0.85 : 0.42" />

        <!-- 鼻子与嘴巴 -->
        <path d="M67 59.5h6l-3 3.2-3-3.2Z" fill="var(--pv-nose)" />
        <path
          v-if="hungry"
          d="M66.5 67c2-2.2 5-2.2 7 0"
          stroke="var(--pv-outline)"
          stroke-width="1.9"
          stroke-linecap="round"
        />
        <path
          v-else
          d="M70 62.7c-1.8 2.6-4.5 2.8-6 1.2M70 62.7c1.8 2.6 4.5 2.8 6 1.2"
          stroke="var(--pv-outline)"
          stroke-width="1.9"
          stroke-linecap="round"
        />
        <!-- 舔毛时的小舌头 -->
        <ellipse
          v-if="licking || happy"
          cx="70"
          cy="66.2"
          rx="2.6"
          ry="2.2"
          fill="#ff8da1"
        />

        <!-- 胡须 -->
        <g stroke="var(--pv-outline)" stroke-width="1.4" stroke-linecap="round" opacity="0.5">
          <path d="M35 56l11 2M34 62l11 0" />
          <path d="M105 56l-11 2M106 62l-11 0" />
        </g>
      </g>
    </g>
  </svg>
</template>

<style scoped>
.pv-svg {
  --pv-fur: #7c8999;
  --pv-stripe: #5a6573;
  --pv-belly: #faf8f5;
  --pv-outline: #2f3842;
  --pv-eye: #2a333c;
  --pv-ear-inner: #f1b6bd;
  --pv-blush: #ff9eb2;
  --pv-nose: #e88d9c;
  --pv-collar: #4f7f6d;
  --pv-bell: #f2c45a;
  --pv-accent: var(--rd-link, #4a90e2);
  --pv-mug: #fff8ee;
  --pv-steam: #9fb0c0;
  --pv-shadow: rgba(30, 38, 48, 0.16);

  width: 100%;
  height: 100%;
  display: block;
  overflow: visible;
  pointer-events: none;
}

/* 主题自适应配色 */
:global(html[data-theme='notion']) .pv-svg {
  --pv-fur: #6c7a89;
  --pv-collar: #3f7a67;
  --pv-outline: #2c343d;
}
:global(html[data-theme='macos']) .pv-svg {
  --pv-fur: #7b8aa0;
  --pv-collar: #007aff;
  --pv-accent: #007aff;
}
:global(html[data-theme='aero']) .pv-svg {
  --pv-fur: #6d89ad;
  --pv-collar: #3b82f6;
  --pv-accent: #3b82f6;
}
:global(html[data-theme='dark']) .pv-svg {
  --pv-fur: #8b9bb0;
  --pv-stripe: #5f6f82;
  --pv-belly: #eef1f4;
  --pv-outline: #1e242b;
  --pv-collar: #5c9eff;
  --pv-accent: #6aa9ff;
  --pv-shadow: rgba(0, 0, 0, 0.42);
}

.pv-shadow {
  fill: var(--pv-shadow);
  transition: transform 260ms ease, opacity 260ms ease;
  transform-origin: 70px 123px;
}
.pv-svg.is-dragging .pv-shadow {
  transform: scale(0.75);
  opacity: 0.4;
}

.pv-torso {
  transform-origin: 70px 118px;
  animation: pv-breathe 3.4s ease-in-out infinite;
}
.pv-head {
  transform-origin: 70px 72px;
  animation: pv-head-bob 3.4s ease-in-out infinite;
}
.pv-tail {
  transform-origin: 94px 104px;
  animation: pv-tail-wag 2.8s ease-in-out infinite;
}
.pv-ear-l {
  transform-origin: 45px 38px;
  animation: pv-ear-twitch 6.5s ease-in-out infinite;
}
.pv-ear-r {
  transform-origin: 95px 38px;
}
.pv-sleep-group {
  transform-origin: 70px 118px;
  animation: pv-sleep 4.6s ease-in-out infinite;
}
.pv-lick-paw {
  transform-origin: 56px 115px;
  animation: pv-paw-lick 0.9s ease-in-out infinite;
}
.pv-dangle-paws {
  transform-origin: 70px 100px;
  animation: pv-dangle 0.65s ease-in-out infinite alternate;
}

.pv-svg.is-happy .pv-body-group {
  animation: pv-happy-hop 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) 1;
  transform-origin: 70px 122px;
}
.pv-svg.is-happy .pv-tail {
  animation-duration: 0.7s;
}
.pv-svg.is-licking .pv-head {
  animation: pv-head-lick 0.9s ease-in-out infinite;
}
.pv-svg.is-focus .pv-torso,
.pv-svg.is-focus .pv-head {
  animation-duration: 4.8s;
}
.pv-svg.is-paused .pv-torso,
.pv-svg.is-paused .pv-head,
.pv-svg.is-paused .pv-tail {
  animation-play-state: paused;
}

.pv-steam {
  animation: pv-steam-rise 2.1s ease-in-out infinite;
}
.pv-steam-2 {
  animation-delay: 0.7s;
}

@keyframes pv-breathe {
  0%, 100% { transform: scale(1, 1); }
  50% { transform: scale(1.022, 0.985); }
}
@keyframes pv-head-bob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(1.6px); }
}
@keyframes pv-tail-wag {
  0%, 100% { transform: rotate(-6deg); }
  50% { transform: rotate(9deg); }
}
@keyframes pv-ear-twitch {
  0%, 88%, 100% { transform: rotate(0deg); }
  92% { transform: rotate(-8deg); }
  96% { transform: rotate(3deg); }
}
@keyframes pv-sleep {
  0%, 100% { transform: scale(1, 1); }
  50% { transform: scale(1.02, 0.96); }
}
@keyframes pv-paw-lick {
  0%, 100% { transform: translate(0, 0) rotate(0deg); }
  50% { transform: translate(6px, -34px) rotate(-22deg); }
}
@keyframes pv-head-lick {
  0%, 100% { transform: rotate(0deg) translateY(0); }
  50% { transform: rotate(-4deg) translateY(4px); }
}
@keyframes pv-dangle {
  0% { transform: rotate(-4deg); }
  100% { transform: rotate(4deg); }
}
@keyframes pv-happy-hop {
  0% { transform: translateY(0) scale(1); }
  40% { transform: translateY(-9px) scale(1.04, 0.96); }
  75% { transform: translateY(0) scale(0.98, 1.03); }
  100% { transform: translateY(0) scale(1); }
}
@keyframes pv-steam-rise {
  0% { opacity: 0; transform: translateY(2px); }
  45% { opacity: 0.75; }
  100% { opacity: 0; transform: translateY(-5px); }
}

@media (prefers-reduced-motion: reduce) {
  .pv-torso,
  .pv-head,
  .pv-tail,
  .pv-ear-l,
  .pv-sleep-group,
  .pv-lick-paw,
  .pv-dangle-paws,
  .pv-body-group,
  .pv-steam {
    animation: none !important;
  }
}
</style>
