<script setup lang="ts">
import { useClock } from '../../composables/useClock'
import ThemeSwitch from '../ui/ThemeSwitch.vue'

const { dateLabel } = useClock()
</script>

<template>
  <header class="topbar">
    <div class="topbar-inner">
      <div class="brand">
        <div class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
            <rect x="3" y="3" width="8" height="8" rx="2.2" fill="#3F7A67" />
            <rect x="13" y="3" width="8" height="4.5" rx="1.5" fill="#D7C5A6" />
            <rect x="13" y="9.5" width="8" height="11.5" rx="2.2" fill="#EAE1D5" />
            <rect x="3" y="13" width="8" height="8" rx="2.2" fill="#C9DAD2" />
          </svg>
        </div>
        <div class="brand-name">
          <span class="brand-title">个人工作台</span>
          <span class="brand-sub">把重要的事放在一处</span>
        </div>
      </div>

      <div class="topbar-right">
        <p class="date-pill">
          <span class="date-dot" aria-hidden="true"></span>
          {{ dateLabel }}
        </p>
        <ThemeSwitch />
      </div>
    </div>
  </header>
</template>

<style scoped>
/* 原版暖色：保持原有直接布局；Notion / macOS / Aero 下由全局样式改为满宽工具栏 */
.topbar-inner {
  display: contents;
}
.topbar-right {
  display: flex;
  align-items: center;
  gap: 16px;
}
/* Top bar */
.topbar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 28px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 14px;
}
.brand-mark {
  width: 42px;
  height: 42px;
  background: #fbf7f1;
  border: 1px solid #e8dfd2;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 6px rgba(60, 45, 20, 0.04);
  flex-shrink: 0;
}
.brand-name {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.brand-title {
  font-size: 20px;
  font-weight: 700;
  color: #2a2f2d;
  letter-spacing: 0.2px;
  line-height: 1.2;
}
.brand-sub {
  font-size: 13px;
  color: #7a817d;
  letter-spacing: 0.1px;
}

.date-pill {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  padding: 10px 16px;
  background: #fbf8f3;
  border: 1px solid #e7ddd0;
  border-radius: 999px;
  font-size: 14px;
  color: #5e6662;
  box-shadow: 0 1px 2px rgba(50, 40, 20, 0.03);
}
.date-dot {
  width: 6px;
  height: 6px;
  background: #7fa68f;
  border-radius: 50%;
  flex-shrink: 0;
}

@media (max-width: 720px) {
    .topbar {
      flex-direction: column;
      align-items: flex-start;
      gap: 14px;
    }
}
</style>
