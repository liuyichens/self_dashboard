<script setup lang="ts">
import { computed } from 'vue'
import { useDailyQuote } from '../../composables/useDailyQuote'
import { useLinks } from '../../composables/useLinks'
import { useNews } from '../../composables/useNews'
import { usePomodoro } from '../../composables/usePomodoro'
import { useTodos } from '../../composables/useTodos'
import { dateKey } from '../../utils/date'

const { todos, doneCount, progressPercent, progressHint } = useTodos()
const { pomoCount, pomoHistory, focusMinutes } = usePomodoro()
const { links } = useLinks()
const { news, bookmarks } = useNews()
const { dailyQuote } = useDailyQuote()

const last7Days = computed(() => {
  const days: { key: string; label: string; count: number; isToday: boolean }[] = []
  const now = new Date()
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
    const key = dateKey(d)
    const count = i === 0 ? pomoCount.value : (pomoHistory.value[key] ?? 0)
    days.push({
      key,
      label: i === 0 ? '今' : `${d.getMonth() + 1}/${d.getDate()}`,
      count,
      isToday: i === 0,
    })
  }
  return days
})

const maxDayCount = computed(() => Math.max(1, ...last7Days.value.map((d) => d.count)))
const total7Days = computed(() => last7Days.value.reduce((sum, d) => sum + d.count, 0))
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
          {{ pomoCount > 0 ? `${focusMinutes} 分钟 × ${pomoCount} 次专注` : `点待办右侧 ▶ 开始 ${focusMinutes} 分钟专注` }}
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
        <p class="stat-hint muted-hint">
          已收藏 {{ bookmarks.length }} 条稍后读
        </p>
      </div>

      <div class="stat-card stat-card-trend">
        <div class="trend-head">
          <p class="stat-label">近 7 天专注趋势</p>
          <span class="trend-total">共 {{ total7Days }} 个番茄</span>
        </div>
        <div class="trend-bars" role="img" aria-label="近 7 天番茄钟完成柱状图">
          <div v-for="day in last7Days" :key="day.key" class="trend-col" :class="{ 'is-today': day.isToday }">
            <span class="trend-count">{{ day.count || '' }}</span>
            <div class="trend-track">
              <div
                class="trend-fill"
                :style="{ height: day.count > 0 ? `${Math.max(14, Math.round((day.count / maxDayCount) * 100))}%` : '4px' }"
                :class="{ 'is-empty': day.count === 0 }"
              ></div>
            </div>
            <span class="trend-day">{{ day.label }}</span>
          </div>
        </div>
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
.stat-card-trend {
  grid-column: 1 / -1;
}
.trend-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}
.trend-head .stat-label {
  margin: 0;
}
.trend-total {
  font-size: 12px;
  color: #7d8580;
  font-variant-numeric: tabular-nums;
}
.trend-bars {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 10px;
  align-items: end;
}
.trend-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.trend-count {
  font-size: 11px;
  color: #6b7670;
  height: 14px;
  line-height: 14px;
  font-variant-numeric: tabular-nums;
}
.trend-track {
  width: 100%;
  max-width: 44px;
  height: 54px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  border-radius: 6px;
  background: var(--rd-track, #eee9e1);
  overflow: hidden;
}
.trend-fill {
  width: 100%;
  border-radius: 6px 6px 0 0;
  background: var(--rd-link, #729f8a);
  transition: height 260ms ease;
}
.trend-fill.is-empty {
  background: rgba(120, 130, 125, 0.22);
}
.trend-col.is-today .trend-day {
  color: var(--rd-link, #4f7f6d);
  font-weight: 700;
}
.trend-day {
  font-size: 11px;
  color: #848c87;
  font-variant-numeric: tabular-nums;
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
