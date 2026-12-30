<script setup lang="ts">
import { useClock } from '../../composables/useClock'
import { useCommandPalette } from '../../composables/useCommandPalette'
import { useSync } from '../../composables/useSync'
import ThemeSwitch from '../ui/ThemeSwitch.vue'

const { dateLabel } = useClock()
const { openPalette } = useCommandPalette()
const { status, statusLabel, connected, openSyncDialog } = useSync()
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
        <button
          class="cmd-trigger"
          type="button"
          title="打开命令面板 (Ctrl/Cmd + K)"
          @click="openPalette"
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" stroke-linecap="round" />
          </svg>
          <span class="cmd-trigger-text">搜索 / 命令</span>
          <kbd class="cmd-trigger-kbd">⌘K</kbd>
        </button>

        <button
          v-if="connected"
          class="sync-pill"
          :class="`is-${status}`"
          type="button"
          :title="`云端同步：${statusLabel}（点击设置）`"
          @click="openSyncDialog"
        >
          <span class="sync-pill-dot" aria-hidden="true"></span>
          <span class="sync-pill-label">{{ statusLabel }}</span>
        </button>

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
  gap: 12px;
  flex-wrap: wrap;
}
.cmd-trigger {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 36px;
  padding: 0 11px;
  border-radius: 999px;
  border: 1px solid var(--rd-border, #e7ddd0);
  background: var(--rd-surface, #fbf8f3);
  color: var(--rd-ink-muted, #69716d);
  font-size: 12.5px;
  cursor: pointer;
  transition: border-color 150ms ease, color 150ms ease, background-color 150ms ease;
}
.cmd-trigger:hover {
  border-color: var(--rd-link, #409eff);
  color: var(--rd-ink-strong, #26302c);
}
.cmd-trigger-kbd {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10.5px;
  padding: 1px 5px;
  border-radius: 4px;
  border: 1px solid var(--rd-border, #dfd5c8);
  color: var(--rd-ink-faint, #8a918c);
  background: var(--rd-soft, #f3efe9);
}
.sync-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--rd-border, #e7ddd0);
  background: var(--rd-surface, #fbf8f3);
  color: var(--rd-ink-muted, #69716d);
  font-size: 11.5px;
  cursor: pointer;
  transition: border-color 150ms ease, color 150ms ease;
}
.sync-pill:hover {
  border-color: var(--rd-link, #409eff);
  color: var(--rd-ink-strong, #26302c);
}
.sync-pill-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #9aa39e;
}
.sync-pill.is-synced .sync-pill-dot {
  background: #4f9d73;
}
.sync-pill.is-syncing .sync-pill-dot {
  background: #4a90e2;
  animation: sync-pulse 1.1s ease-in-out infinite;
}
.sync-pill.is-error .sync-pill-dot {
  background: #d96b6b;
}
@keyframes sync-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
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
  .cmd-trigger-text,
  .cmd-trigger-kbd {
    display: none;
  }
  .cmd-trigger {
    width: 34px;
    height: 34px;
    padding: 0;
    justify-content: center;
  }
}
</style>
