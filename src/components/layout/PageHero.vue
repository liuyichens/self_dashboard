<script setup lang="ts">
import { useClock } from '../../composables/useClock'

const { greeting, greetingEyebrow, timeHM, timeSec } = useClock()
</script>

<template>
  <section class="hero">
    <div class="hero-main">
      <div class="page-icon" aria-hidden="true">
        <svg viewBox="0 0 32 32" width="30" height="30" fill="none">
          <rect x="4" y="4" width="24" height="24" rx="5" fill="currentColor" opacity="0.1" />
          <rect x="4.5" y="4.5" width="23" height="23" rx="4.5" stroke="currentColor" stroke-opacity="0.28" />
          <rect x="10" y="10" width="12" height="3" rx="1" fill="currentColor" />
          <rect x="10" y="16" width="9" height="2.4" rx="1" fill="currentColor" opacity="0.55" />
          <rect x="10" y="20.5" width="11" height="2.4" rx="1" fill="currentColor" opacity="0.35" />
        </svg>
      </div>
      <p class="greeting-eyebrow">{{ greetingEyebrow }}</p>
      <h1 class="greeting">
        {{ greeting }}，<span class="greeting-name">今天也从容一点</span>
      </h1>
      <p class="hero-note">
        这里是你的个人空间。记录要做的事，收好常用入口，随手记下灵感，也看看外面的世界在发生什么。
      </p>
    </div>
    <div class="hero-clock" aria-label="当前时间">
      <svg class="clock-glyph" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12l3 2" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      <div class="clock-time">
        <span class="clock-hhmm">{{ timeHM }}</span>
        <span class="clock-sec">{{ timeSec }}</span>
      </div>
      <p class="clock-caption">本地时间</p>
    </div>
  </section>
</template>

<style scoped>
/* Hero */
.hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 32px;
  padding: 10px 4px 28px;
  margin-bottom: 10px;
  border-bottom: 1px solid #e6ddd0;
}
.hero-main {
  min-width: 0;
}
.greeting-eyebrow {
  margin: 0 0 10px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 1.6px;
  color: #8a857d;
  text-transform: uppercase;
}
.greeting {
  margin: 0;
  font-size: 34px;
  line-height: 1.25;
  font-weight: 700;
  color: #2a2f2d;
  letter-spacing: -0.2px;
}
.greeting-name {
  color: #527a6a;
}
.hero-note {
  margin: 14px 0 0;
  font-size: 15px;
  color: #6f7773;
  max-width: 640px;
  line-height: 1.75;
}
.hero-clock {
  text-align: right;
  flex-shrink: 0;
  padding-bottom: 4px;
}
.clock-time {
  display: flex;
  align-items: baseline;
  justify-content: flex-end;
  gap: 6px;
  font-variant-numeric: tabular-nums;
}
.clock-hhmm {
  font-size: 44px;
  font-weight: 700;
  line-height: 1;
  color: #2f3633;
  letter-spacing: -1px;
}
.clock-sec {
  font-size: 18px;
  font-weight: 500;
  color: #9a958d;
  min-width: 24px;
}
.clock-caption {
  margin: 8px 2px 0 0;
  font-size: 12px;
  color: #8c8881;
  letter-spacing: 0.4px;
}

@media (max-width: 980px) {
    .hero {
      flex-direction: column;
      align-items: flex-start;
    }
    .hero-clock {
      text-align: left;
    }
    .clock-time {
      justify-content: flex-start;
    }
}

@media (max-width: 720px) {
    .greeting {
      font-size: 28px;
    }
    .clock-hhmm {
      font-size: 38px;
    }
}
</style>
