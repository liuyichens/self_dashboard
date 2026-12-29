<script setup lang="ts">
import { useDailyQuote } from '../../composables/useDailyQuote'
import { useLinks } from '../../composables/useLinks'
import { useNews } from '../../composables/useNews'
import { usePomodoro } from '../../composables/usePomodoro'
import { useTodos } from '../../composables/useTodos'

const { todos, doneCount, progressPercent, progressHint } = useTodos()
const { pomoCount } = usePomodoro()
const { links } = useLinks()
const { news } = useNews()
const { dailyQuote } = useDailyQuote()
</script>

<template>
  <section id="sec-summary" class="panel panel-summary">
    <div class="panel-head">
      <div class="panel-title-wrap">
        <span class="panel-icon panel-icon-summary" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">
            <circle cx="12" cy="12" r="8" />
            <path d="M12 8v5l3 2" stroke-linecap="round" />
          </svg>
        </span>
        <div>
          <h2 class="panel-title">今日概览</h2>
          <p class="panel-sub">你的小状态板</p>
        </div>
      </div>
    </div>

    <div class="summary-grid">
      <div class="stat-card">
        <p class="stat-label">待办完成</p>
        <p class="stat-value">
          <span class="stat-num">{{ doneCount }}</span>
          <span class="stat-denom">/ {{ todos.length }}</span>
        </p>
        <div class="progress-track" aria-hidden="true">
          <div class="progress-bar" :style="{ width: progressPercent + '%' }"></div>
        </div>
        <p class="stat-hint">{{ progressHint }}</p>
      </div>

      <div class="stat-card">
        <p class="stat-label">今日专注</p>
        <p class="stat-value">
          <span class="stat-num">{{ pomoCount }}</span>
          <span class="stat-denom">个番茄</span>
        </p>
        <p class="stat-hint muted-hint">
          {{ pomoCount > 0 ? '25 分钟 × ' + pomoCount + ' 次专注' : '点待办右侧 ▶ 开始 25 分钟专注' }}
        </p>
      </div>

      <div class="stat-card">
        <p class="stat-label">快捷入口</p>
        <p class="stat-value">
          <span class="stat-num">{{ links.length }}</span>
          <span class="stat-denom">个</span>
        </p>
        <p class="stat-hint muted-hint">把常用工具收在手边</p>
      </div>

      <div class="stat-card">
        <p class="stat-label">今日资讯</p>
        <p class="stat-value">
          <span class="stat-num">{{ news.length }}</span>
          <span class="stat-denom">条</span>
        </p>
        <p class="stat-hint muted-hint">48 小时内科技 / AI / 开发 / 开源</p>
      </div>

      <div class="stat-card stat-card-quote">
        <p class="stat-label">今日一句</p>
        <p class="quote-text">“{{ dailyQuote }}”</p>
        <p class="stat-hint muted-hint">慢慢来，但别停。</p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}
.stat-card {
  padding: 18px 18px 16px;
  background: #fbf9f5;
  border: 1px solid #ebe2d7;
  border-radius: 12px;
  min-width: 0;
}
.stat-label {
  margin: 0 0 10px;
  font-size: 13px;
  color: #757d78;
}
.stat-value {
  margin: 0;
  display: flex;
  align-items: baseline;
  gap: 4px;
  color: #2f3633;
}
.stat-num {
  font-size: 30px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.5px;
  font-variant-numeric: tabular-nums;
}
.stat-denom {
  font-size: 14px;
  color: #7e8581;
  margin-left: 2px;
}
.progress-track {
  margin-top: 14px;
  height: 6px;
  background: #ece6dc;
  border-radius: 999px;
  overflow: hidden;
}
.progress-bar {
  height: 100%;
  background: #729f8a;
  border-radius: 999px;
  transition: width 220ms ease;
  min-width: 0;
}
.stat-hint {
  margin: 10px 0 0;
  font-size: 12px;
  color: #6f8a7d;
  line-height: 1.6;
}
.muted-hint {
  color: #858c88;
}
.stat-card-quote {
  grid-column: 1 / -1;
  background: #f9f6f1;
}
.quote-text {
  margin: 0;
  font-size: 15px;
  line-height: 1.8;
  color: #4a5551;
  font-weight: 500;
}

@media (max-width: 1120px) {
  @media (max-width: 1120px) {
    .summary-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
}

@media (max-width: 720px) {
    .summary-grid {
      grid-template-columns: 1fr;
    }
}
</style>
