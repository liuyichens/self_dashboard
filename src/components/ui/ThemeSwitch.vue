<script setup lang="ts">
import { useTheme } from '../../composables/useTheme'

const { theme, themeOptions } = useTheme()
</script>

<template>
  <div class="theme-switch" role="group" aria-label="界面主题">
    <button
      v-for="opt in themeOptions"
      :key="opt.value"
      type="button"
      :aria-pressed="theme === opt.value"
      :title="opt.title"
      :aria-label="opt.title ? `${opt.label}（${opt.title}）` : opt.label"
      @click="theme = opt.value"
    >
      {{ opt.label }}
    </button>
  </div>
</template>

<style scoped>
.theme-switch {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  background: var(--t-surface);
  border: 1px solid var(--t-hairline);
  border-radius: var(--t-radius-control);
}
.theme-switch button {
  height: 32px;
  padding: 0 16px;
  border: 0;
  border-radius: var(--t-radius-control);
  background: transparent;
  color: var(--t-ink-faint);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.4;
  transition: background 150ms ease, color 150ms ease;
}
.theme-switch button:hover {
  color: var(--t-ink);
}
.theme-switch button[aria-pressed="true"] {
  background: var(--t-primary);
  color: var(--t-on-primary);
}
</style>
