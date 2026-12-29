<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useNews } from '../../composables/useNews'
import { useWeeklyNews } from '../../composables/useWeeklyNews'
import { isBoilerplateSummary } from '../../utils/news'

const { openArticle, categoryLabel } = useNews()
const {
  weeklyLoading,
  weeklyError,
  weeklyFilter,
  weeklySources,
  weeklyRange,
  weeklyUpdatedLabel,
  filteredWeekly,
  weeklyCounts,
  loadWeeklyNews,
  monthDay,
} = useWeeklyNews()

const subtitle = computed(() => {
  const label = weeklyRange.value?.label
  return label ? `${label} · 上周热点汇总` : '上周一至周日 · 热点汇总'
})

const distribution = computed(
  () => `AI ${weeklyCounts.value.ai} / 开发 ${weeklyCounts.value.dev} / 开源 ${weeklyCounts.value.oss} / 科技 ${weeklyCounts.value.tech}`,
)

onMounted(() => {
  loadWeeklyNews()
})
</script>

<template>
  <section id="sec-weekly" class="panel panel-weekly">
    <div class="panel-head panel-head-weekly">
      <div class="panel-title-wrap">
        <span class="panel-icon panel-icon-weekly" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M4 19V5M4 19h16" stroke-linecap="round" />
            <path d="M7 15l4-4 3 2.5L19 8" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M15.5 8H19v3.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>
        <div>
          <h2 class="panel-title">上周热点</h2>
          <p class="panel-sub">{{ subtitle }}</p>
        </div>
      </div>
      <div class="weekly-head-actions">
        <span v-if="weeklyUpdatedLabel" class="weekly-updated">{{ weeklyUpdatedLabel }}</span>
        <button class="btn-ghost btn-ghost-small" type="button" @click="loadWeeklyNews" :disabled="weeklyLoading">
          <svg class="refresh-icon" :class="{ spinning: weeklyLoading }" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M20 7v5h-5" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M20 12a8 8 0 1 1-2.34-5.66L20 9" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          {{ weeklyLoading ? '刷新中' : '刷新' }}
        </button>
      </div>
    </div>

    <div class="weekly-stats" aria-label="上周资讯汇总">
      <span class="weekly-stat"><strong>{{ weeklyCounts.all }}</strong> 条精选</span>
      <span class="weekly-stat"><strong>{{ weeklySources.length }}</strong> 个来源</span>
      <span v-if="weeklyCounts.all > 0" class="weekly-stat weekly-stat-wide">分类分布：{{ distribution }}</span>
    </div>

    <div class="news-filters" aria-label="上周资讯分类">
      <button class="filter-pill" :class="{ active: weeklyFilter === 'all' }" @click="weeklyFilter = 'all'">
        全部 <span class="filter-count">{{ weeklyCounts.all }}</span>
      </button>
      <button class="filter-pill" :class="{ active: weeklyFilter === 'ai' }" @click="weeklyFilter = 'ai'">
        <span class="filter-dot dot-ai" aria-hidden="true"></span>AI <span class="filter-count">{{ weeklyCounts.ai }}</span>
      </button>
      <button class="filter-pill" :class="{ active: weeklyFilter === 'dev' }" @click="weeklyFilter = 'dev'">
        <span class="filter-dot dot-dev" aria-hidden="true"></span>开发 <span class="filter-count">{{ weeklyCounts.dev }}</span>
      </button>
      <button class="filter-pill" :class="{ active: weeklyFilter === 'oss' }" @click="weeklyFilter = 'oss'">
        <span class="filter-dot dot-oss" aria-hidden="true"></span>开源 <span class="filter-count">{{ weeklyCounts.oss }}</span>
      </button>
      <button class="filter-pill" :class="{ active: weeklyFilter === 'tech' }" @click="weeklyFilter = 'tech'">
        <span class="filter-dot dot-tech" aria-hidden="true"></span>科技 <span class="filter-count">{{ weeklyCounts.tech }}</span>
      </button>
    </div>

    <div class="weekly-body">
      <div v-if="weeklyLoading && weeklyCounts.all === 0" class="weekly-loading">
        <div class="skeleton-list">
          <div v-for="i in 4" :key="i" class="skeleton-item">
            <div class="sk-line sk-line-title"></div>
            <div class="sk-line sk-line-meta"></div>
          </div>
        </div>
        <p class="weekly-loading-text">正在汇总上周热点…</p>
      </div>

      <div v-else-if="weeklyError && weeklyCounts.all === 0" class="weekly-empty">
        <p class="weekly-empty-title">获取失败</p>
        <p class="weekly-empty-desc">{{ weeklyError }}</p>
        <button class="btn-primary btn-sm" type="button" @click="loadWeeklyNews">重试</button>
      </div>

      <ul v-else-if="filteredWeekly.length > 0" class="weekly-list">
        <li v-for="(item, idx) in filteredWeekly" :key="item.id" class="weekly-item">
          <button class="weekly-link" type="button" @click="openArticle(item)">
            <span class="weekly-rank" :class="{ top: idx < 3 }">{{ idx + 1 }}</span>
            <div class="weekly-main">
              <p class="weekly-title">{{ item.title }}</p>
              <p v-if="item.summary && !isBoilerplateSummary(item.summary)" class="weekly-summary">{{ item.summary }}</p>
              <div class="weekly-meta">
                <span class="weekly-tag" :class="'tag-' + item.category">{{ categoryLabel(item.category) }}</span>
                <span class="weekly-source">{{ item.sourceLabel }}</span>
                <span class="weekly-sep" aria-hidden="true">·</span>
                <span class="weekly-date">{{ monthDay(item.publishedAt) }}</span>
                <span class="weekly-read-hint">页内阅读</span>
              </div>
            </div>
          </button>
          <a
            class="weekly-arrow weekly-origin"
            :href="item.url"
            target="_blank"
            rel="noopener noreferrer"
            title="打开原网页"
            aria-label="打开原网页"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M7 17L17 7M8 7h9v9" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </a>
        </li>
      </ul>

      <div v-else class="weekly-empty">
        <p class="weekly-empty-title">暂无内容</p>
        <p class="weekly-empty-desc">这个分类下上周暂时没有热点资讯。</p>
      </div>
    </div>
    <p class="weekly-footnote">统计范围：上周一 00:00 至周日 24:00（北京时间）· 按时间精选并均衡各来源 · 点击条目页内阅读全文，点击 ↗ 打开原网页</p>
  </section>
</template>

<style scoped>
.panel-head-weekly {
  align-items: flex-start;
}
.weekly-head-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
  padding-top: 4px;
}
.weekly-updated {
  font-size: 12px;
  color: #8a8f8a;
  white-space: nowrap;
}
.refresh-icon {
  flex-shrink: 0;
}
.refresh-icon.spinning {
  animation: spin 0.9s linear infinite;
}
@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.weekly-stats {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.weekly-stat {
  display: inline-flex;
  align-items: baseline;
  gap: 5px;
  padding: 5px 10px;
  background: #f7f4ef;
  border: 1px solid #e6ddd1;
  border-radius: 8px;
  font-size: 12px;
  color: #6f7772;
}
.weekly-stat strong {
  font-size: 14px;
  color: #3f6a5a;
  font-variant-numeric: tabular-nums;
}
.weekly-stat-wide {
  background: transparent;
  border-color: transparent;
  color: #8a908b;
}

.news-filters {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.filter-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  background: #f7f4ef;
  border: 1px solid #e6ddd1;
  border-radius: 999px;
  font-size: 13px;
  color: #666d69;
  transition: all 160ms ease;
}
.filter-pill:hover {
  background: #f1ece4;
  border-color: #dacebe;
}
.filter-pill.active {
  background: #edf3f0;
  border-color: #bfd2c8;
  color: #3f6f5e;
}
.filter-count {
  font-size: 12px;
  color: #8e9490;
  font-variant-numeric: tabular-nums;
}
.filter-pill.active .filter-count {
  color: #6a8f82;
}
.filter-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}
.dot-ai { background: #7aa6c2; }
.dot-dev { background: #8aa87a; }
.dot-oss { background: #c48a9b; }
.dot-tech { background: #d09b73; }

.weekly-body {
  min-height: 160px;
}
.weekly-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 20px;
}
.weekly-item {
  position: relative;
  min-width: 0;
  border-bottom: 1px solid #efe8de;
}
.weekly-link {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  width: 100%;
  padding: 14px 4px;
  min-width: 0;
  background: transparent;
  border: none;
  text-align: left;
  transition: background-color 160ms ease;
}
.weekly-link:hover {
  background: #faf7f2;
}
.weekly-rank {
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  margin-top: 1px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: #f1ece4;
  color: #8a8f8a;
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.weekly-rank.top {
  background: #3f7a67;
  color: #fff;
}
.weekly-main {
  min-width: 0;
  flex: 1;
}
.weekly-title {
  margin: 0;
  font-size: 14px;
  line-height: 1.7;
  color: #313735;
  font-weight: 500;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.weekly-link:hover .weekly-title {
  color: #3f6a5a;
}
.weekly-summary {
  margin: 6px 0 0;
  font-size: 13px;
  line-height: 1.7;
  color: #777f7a;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.weekly-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  flex-wrap: wrap;
  font-size: 12px;
  color: #868d89;
}
.weekly-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  border: 1px solid transparent;
}
.tag-ai {
  color: #587f99;
  background: #eef4f8;
  border-color: #d9e7f0;
}
.tag-dev {
  color: #648058;
  background: #f1f6ee;
  border-color: #dfe9d8;
}
.tag-oss {
  color: #8f4a5e;
  background: #fbf0f3;
  border-color: #f0dbe2;
}
.tag-tech {
  color: #a06a4a;
  background: #f9f3ee;
  border-color: #efe0d3;
}
.weekly-source {
  font-weight: 500;
  color: #757d78;
}
.weekly-sep {
  color: #b8bdb9;
}
.weekly-date {
  color: #848a86;
}
.weekly-read-hint {
  margin-left: 2px;
  font-size: 11px;
  color: #5e8b78;
  background: #eef4f0;
  padding: 1px 7px;
  border-radius: 999px;
  opacity: 0;
  transition: opacity 160ms ease;
}
.weekly-link:hover .weekly-read-hint,
.weekly-link:focus-visible .weekly-read-hint {
  opacity: 1;
}
.weekly-arrow {
  position: absolute;
  right: 6px;
  top: 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 6px;
  color: #b7bcba;
  text-decoration: none;
  transition: all 160ms ease;
}
.weekly-item:hover .weekly-arrow,
.weekly-arrow:focus-visible {
  color: #7f968a;
  transform: translate(1px, -1px);
}
.weekly-arrow:hover {
  background: #edf3f0;
  color: #3f6a5a;
}
.weekly-origin {
  opacity: 0.45;
}
.weekly-item:hover .weekly-origin,
.weekly-origin:focus-visible {
  opacity: 1;
}

.weekly-footnote {
  margin: 14px 2px 0;
  font-size: 12px;
  color: #939894;
}

.weekly-loading {
  padding: 10px 0;
}
.skeleton-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 20px;
}
.skeleton-item {
  padding: 16px 4px;
  border-bottom: 1px solid #efe8de;
}
.sk-line {
  height: 10px;
  background: linear-gradient(90deg, #f0ebe4 25%, #f7f3ee 37%, #f0ebe4 63%);
  background-size: 400% 100%;
  border-radius: 6px;
  animation: shimmer 1.2s ease-in-out infinite;
}
.sk-line-title {
  width: 88%;
  height: 12px;
  margin-bottom: 10px;
}
.sk-line-meta {
  width: 45%;
}
@keyframes shimmer {
  0% { background-position: 100% 0; }
  100% { background-position: 0 0; }
}
.weekly-loading-text {
  margin: 14px 0 0;
  font-size: 13px;
  color: #868d88;
  text-align: center;
}
.weekly-empty {
  padding: 28px 20px;
  text-align: center;
  background: #faf8f4;
  border: 1px dashed #e5ddd1;
  border-radius: 12px;
}
.weekly-empty-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: #5b625e;
}
.weekly-empty-desc {
  margin: 8px 0 14px;
  font-size: 13px;
  color: #848a86;
}

@media (max-width: 720px) {
  .weekly-list,
  .skeleton-list {
    grid-template-columns: 1fr;
  }
  .weekly-head-actions {
    width: 100%;
    justify-content: space-between;
  }
  .panel-head-weekly {
    flex-direction: column;
    align-items: flex-start;
  }
}

@media (max-width: 420px) {
  .weekly-meta {
    gap: 6px;
  }
}
</style>
