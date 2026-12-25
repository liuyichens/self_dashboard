<script setup lang="ts">
import { usePomodoro } from '../../composables/usePomodoro'

const { pomoPhase, pomoRunning, pomoTaskText, pomoRemainLabel, pomoPercent, togglePomoRun, stopPomo } =
  usePomodoro()
</script>

<template>
  <div
    v-if="pomoPhase !== 'idle'"
    class="pomo-bar"
    :class="['pomo-' + pomoPhase, { 'is-paused': !pomoRunning }]"
    role="group"
    aria-label="专注计时器"
  >
    <div class="pomo-info">
      <span class="pomo-dot" aria-hidden="true"></span>
      <div class="pomo-text">
        <p class="pomo-label">
          {{ pomoPhase === 'focus' ? '专注中' : '休息一下' }}<template v-if="!pomoRunning"> · 已暂停</template>
        </p>
        <p class="pomo-task">{{ pomoPhase === 'focus' ? pomoTaskText : '起身活动一下，喝口水，看看远处。' }}</p>
      </div>
    </div>
    <p class="pomo-clock" role="timer" :aria-label="`剩余 ${pomoRemainLabel}`">{{ pomoRemainLabel }}</p>
    <div class="pomo-actions">
      <button class="btn-ghost btn-ghost-small" type="button" @click="togglePomoRun">
        {{ pomoRunning ? '暂停' : '继续' }}
      </button>
      <button class="btn-ghost btn-ghost-small" type="button" @click="stopPomo">
        {{ pomoPhase === 'focus' ? '放弃' : '跳过休息' }}
      </button>
    </div>
    <div class="pomo-progress" aria-hidden="true">
      <div class="pomo-progress-bar" :style="{ width: pomoPercent + '%' }"></div>
    </div>
  </div>
</template>

<style scoped>
/* Pomodoro */
.pomo-bar {
  position: relative;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 14px;
  margin-bottom: 14px;
  padding: 12px 14px 15px;
  background: #eef4f0;
  border: 1px solid #d6e4dc;
  border-radius: 12px;
  overflow: hidden;
}
.pomo-info {
  flex: 1 1 180px;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}
.pomo-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #3f7a67;
  box-shadow: 0 0 0 4px rgba(63, 122, 103, 0.14);
  animation: pomoPulse 1.8s ease-in-out infinite;
  flex-shrink: 0;
}
.pomo-bar.pomo-break {
  background: #f7f1e7;
  border-color: #eadfce;
}
.pomo-bar.pomo-break .pomo-dot {
  background: #c89b5d;
  box-shadow: 0 0 0 4px rgba(200, 155, 93, 0.16);
}
.pomo-bar.is-paused .pomo-dot {
  animation: none;
  opacity: 0.45;
}
.pomo-text {
  min-width: 0;
}
.pomo-label {
  margin: 0;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: #3f6a5a;
}
.pomo-bar.pomo-break .pomo-label { color: #8a7448; }
.pomo-task {
  margin: 2px 0 0;
  font-size: 14px;
  color: #2f3532;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pomo-clock {
  margin: 0;
  font-size: 28px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: #2f3532;
}
.pomo-bar.is-paused .pomo-clock { opacity: 0.55; }
.pomo-actions {
  display: flex;
  align-items: center;
  gap: 2px;
  margin-left: auto;
}
.pomo-progress {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
  background: rgba(63, 122, 103, 0.12);
}
.pomo-bar.pomo-break .pomo-progress { background: rgba(200, 155, 93, 0.16); }
.pomo-progress-bar {
  height: 100%;
  background: #3f7a67;
  transition: width 400ms linear;
}
.pomo-bar.pomo-break .pomo-progress-bar { background: #c89b5d; }
@keyframes pomoPulse {
  0%,
  100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.55; transform: scale(0.82); }
}
</style>
