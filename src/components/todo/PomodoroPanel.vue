<script setup lang="ts">
import { computed } from 'vue'
import { usePomodoro } from '../../composables/usePomodoro'

const {
  pomoPhase,
  pomoRunning,
  pomoRemainLabel,
  pomoPercent,
  pomoCount,
  pomoTaskText,
  focusMinutes,
  breakMinutes,
  setFocusMinutes,
  setBreakMinutes,
  startFocus,
  togglePomoRun,
  stopPomo,
} = usePomodoro()

const RING_RADIUS = 52
const RING_CIRC = 2 * Math.PI * RING_RADIUS

const isIdle = computed(() => pomoPhase.value === 'idle')
const displayTime = computed(() => {
  if (isIdle.value) return `${String(focusMinutes.value).padStart(2, '0')}:00`
  return pomoRemainLabel.value
})
const progress = computed(() => (isIdle.value ? 0 : pomoPercent.value))
const dashOffset = computed(() => RING_CIRC * (1 - progress.value / 100))

const phaseLabel = computed(() => {
  if (pomoPhase.value === 'idle') return '准备开始'
  if (pomoPhase.value === 'focus') return pomoRunning.value ? '专注中' : '专注已暂停'
  return pomoRunning.value ? '休息中' : '休息已暂停'
})

const taskLine = computed(() => {
  if (pomoPhase.value === 'break') return '起身活动一下，喝口水，看看远处。'
  if (pomoPhase.value === 'focus') return pomoTaskText.value || '自由专注'
  return '设置好时长，开始一段不被打扰的专注吧。'
})

const settingsNote = computed(() =>
  isIdle.value
    ? '修改后立即生效，设置会自动保存'
    : '当前计时不受影响，新时长将在下一轮生效',
)

function onFocusChange(e: Event): void {
  const input = e.target as HTMLInputElement
  setFocusMinutes(input.value)
  input.value = String(focusMinutes.value)
}

function onBreakChange(e: Event): void {
  const input = e.target as HTMLInputElement
  setBreakMinutes(input.value)
  input.value = String(breakMinutes.value)
}
</script>

<template>
  <section id="sec-pomodoro" class="panel panel-pomodoro">
    <div class="panel-head">
      <div class="panel-title-wrap">
        <span class="panel-icon panel-icon-pomodoro" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">
            <circle cx="12" cy="13" r="7.5" />
            <path d="M12 9.5V13l2.4 1.6M9.5 3h5M12 3v2.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>
        <div>
          <h2 class="panel-title">番茄钟</h2>
          <p class="panel-sub">自定义专注与休息时长，专注一段时间后放松一下</p>
        </div>
      </div>
      <div class="panel-meta">
        <span class="meta-badge">今日 {{ pomoCount }} 个番茄</span>
      </div>
    </div>

    <div class="pomo-module" :class="['is-' + pomoPhase, { 'is-paused': !pomoRunning && !isIdle }]">
      <div class="pomo-timer">
        <svg class="pomo-ring" viewBox="0 0 120 120" aria-hidden="true">
          <circle class="pomo-ring-track" cx="60" cy="60" :r="RING_RADIUS" />
          <circle
            class="pomo-ring-fill"
            cx="60"
            cy="60"
            :r="RING_RADIUS"
            :stroke-dasharray="RING_CIRC"
            :stroke-dashoffset="dashOffset"
            transform="rotate(-90 60 60)"
          />
        </svg>
        <div class="pomo-timer-text">
          <p class="pomo-clock" role="timer" :aria-label="`剩余 ${displayTime}`">{{ displayTime }}</p>
          <p class="pomo-phase">{{ phaseLabel }}</p>
        </div>
      </div>

      <div class="pomo-main">
        <p class="pomo-task">{{ taskLine }}</p>
        <div class="pomo-controls">
          <button v-if="isIdle" class="btn-primary" type="button" @click="startFocus()">
            开始专注
          </button>
          <template v-else>
            <button class="btn-primary" type="button" @click="togglePomoRun">
              {{ pomoRunning ? '暂停' : '继续' }}
            </button>
            <button class="btn-ghost" type="button" @click="stopPomo">
              {{ pomoPhase === 'focus' ? '放弃' : '跳过休息' }}
            </button>
          </template>
        </div>
        <p class="pomo-tip">
          {{ pomoPhase === 'focus' ? '专注结束后会自动进入休息倒计时' : '休息结束后可以开始下一轮专注' }}
        </p>
      </div>

      <div class="pomo-settings">
        <label class="pomo-setting">
          <span class="pomo-setting-label">专注时长</span>
          <span class="pomo-input-wrap">
            <input
              class="pomo-input"
              type="number"
              min="1"
              max="180"
              step="1"
              :value="focusMinutes"
              aria-label="专注时长（分钟）"
              @change="onFocusChange"
            />
            <span class="pomo-unit">分钟</span>
          </span>
        </label>
        <label class="pomo-setting">
          <span class="pomo-setting-label">休息时长</span>
          <span class="pomo-input-wrap">
            <input
              class="pomo-input"
              type="number"
              min="1"
              max="60"
              step="1"
              :value="breakMinutes"
              aria-label="休息时长（分钟）"
              @change="onBreakChange"
            />
            <span class="pomo-unit">分钟</span>
          </span>
        </label>
        <p class="pomo-settings-note">{{ settingsNote }}</p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.pomo-module {
  --pomo-accent: var(--n-accent, var(--accent, #3f7a67));
  --pomo-soft: var(--n-accent-soft, var(--accent-soft, #e7f1ed));
  --pomo-surface: var(--n-surface, var(--paper-2, #fbf7f1));
  --pomo-border: var(--n-border, var(--line, #e6ddd1));
  --pomo-ink: var(--n-ink, var(--ink, #2f3532));
  --pomo-muted: var(--n-ink-muted, var(--muted, #6f7773));
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 18px 24px;
}
.pomo-module.is-break {
  --pomo-accent: #c89b5d;
  --pomo-soft: #f7f1e7;
}
.pomo-module.is-paused {
  --pomo-accent: var(--n-ink-faint, var(--muted, #7a817d));
}
.pomo-timer {
  position: relative;
  width: 124px;
  height: 124px;
  flex-shrink: 0;
}
.pomo-ring {
  width: 100%;
  height: 100%;
  display: block;
}
.pomo-ring-track {
  fill: none;
  stroke: var(--pomo-border);
  stroke-width: 8;
}
.pomo-ring-fill {
  fill: none;
  stroke: var(--pomo-accent);
  stroke-width: 8;
  stroke-linecap: round;
  transition: stroke-dashoffset 400ms linear, stroke 200ms ease;
}
.pomo-timer-text {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  pointer-events: none;
}
.pomo-clock {
  margin: 0;
  font-size: 27px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--pomo-ink);
}
.pomo-phase {
  margin: 0;
  font-size: 11px;
  font-weight: 600;
  color: var(--pomo-muted);
}
.pomo-module.is-focus .pomo-phase,
.pomo-module.is-break .pomo-phase {
  color: var(--pomo-accent);
}
.pomo-main {
  min-width: 0;
}
.pomo-task {
  margin: 0 0 10px;
  font-size: 15px;
  font-weight: 500;
  line-height: 1.6;
  color: var(--pomo-ink);
  overflow-wrap: anywhere;
}
.pomo-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.pomo-tip {
  margin: 10px 0 0;
  font-size: 12px;
  color: var(--pomo-muted);
}
.pomo-settings {
  min-width: 190px;
  padding: 12px 14px;
  border: 1px solid var(--pomo-border);
  border-radius: 10px;
  background: var(--pomo-surface);
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.pomo-setting {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 12.5px;
  color: var(--pomo-muted);
}
.pomo-setting-label {
  white-space: nowrap;
}
.pomo-input-wrap {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--pomo-muted);
  font-size: 12px;
}
.pomo-input {
  width: 56px;
  height: 30px;
  padding: 0 6px;
  border: 1px solid var(--pomo-border);
  border-radius: 7px;
  background: var(--n-canvas, var(--paper, #fffdf9));
  color: var(--pomo-ink);
  font-size: 13px;
  font-weight: 600;
  text-align: center;
  font-variant-numeric: tabular-nums;
  outline: none;
  transition: border-color 160ms ease, box-shadow 160ms ease;
}
.pomo-input:focus {
  border-color: var(--pomo-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--pomo-accent) 16%, transparent);
}
.pomo-settings-note {
  margin: 0;
  font-size: 11px;
  line-height: 1.5;
  color: var(--pomo-muted);
  opacity: 0.85;
}

@media (max-width: 760px) {
  .pomo-module {
    grid-template-columns: 1fr;
    justify-items: center;
    text-align: center;
    gap: 14px;
  }
  .pomo-main {
    width: 100%;
  }
  .pomo-controls {
    justify-content: center;
  }
  .pomo-settings {
    width: 100%;
    min-width: 0;
  }
  .pomo-setting {
    justify-content: center;
    gap: 10px;
  }
}
</style>
