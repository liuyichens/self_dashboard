<script setup lang="ts">
import { onMounted } from 'vue'
import { useNews } from '../../composables/useNews'
import { isBoilerplateSummary } from '../../utils/news'

const {
  news,
  newsLoading,
  newsError,
  newsFilter,
  filteredNews,
  newsCounts,
  newsUpdatedLabel,
  loadNews,
  openArticle,
  hoursAgo,
  categoryLabel,
} = useNews()

onMounted(() => {
  loadNews()
})
</script>

<template>
  <section id="sec-news" class="panel panel-news">
    <div class="panel-head panel-head-news">
      <div class="panel-title-wrap">
        <span class="panel-icon panel-icon-news" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M4 7h11v10a2 2 0 0 0 2 2H7a3 3 0 0 1-3-3V7Z" />
            <path d="M15 7h5v9a1 1 0 0 1-1 1h-2" />
            <path d="M7.5 10.5h4M7.5 13.5h4" stroke-linecap="round" />
          </svg>
        </span>
        <div>
          <h2 class="panel-title">热点资讯</h2>
          <p class="panel-sub">过去 24–48 小时 · 科技 / AI / 开发 / 开源</p>
        </div>
      </div>
      <div class="news-head-actions">
        <span v-if="newsUpdatedLabel" class="news-updated">{{ newsUpdatedLabel }}</span>
        <button class="btn-ghost btn-ghost-small" type="button" @click="loadNews" :disabled="newsLoading">
          <svg class="refresh-icon" :class="{ spinning: newsLoading }" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M20 7v5h-5" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M20 12a8 8 0 1 1-2.34-5.66L20 9" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          {{ newsLoading ? '刷新中' : '刷新' }}
        </button>
      </div>
    </div>

    <div class="news-filters" aria-label="资讯分类">
      <button class="filter-pill" :class="{ active: newsFilter === 'all' }" @click="newsFilter = 'all'">
        全部 <span class="filter-count">{{ newsCounts.all }}</span>
      </button>
      <button class="filter-pill" :class="{ active: newsFilter === 'ai' }" @click="newsFilter = 'ai'">
        <span class="filter-dot dot-ai" aria-hidden="true"></span>AI <span class="filter-count">{{ newsCounts.ai }}</span>
      </button>
      <button class="filter-pill" :class="{ active: newsFilter === 'dev' }" @click="newsFilter = 'dev'">
        <span class="filter-dot dot-dev" aria-hidden="true"></span>开发 <span class="filter-count">{{ newsCounts.dev }}</span>
      </button>
      <button class="filter-pill" :class="{ active: newsFilter === 'oss' }" @click="newsFilter = 'oss'">
        <span class="filter-dot dot-oss" aria-hidden="true"></span>开源 <span class="filter-count">{{ newsCounts.oss }}</span>
      </button>
      <button class="filter-pill" :class="{ active: newsFilter === 'tech' }" @click="newsFilter = 'tech'">
        <span class="filter-dot dot-tech" aria-hidden="true"></span>科技 <span class="filter-count">{{ newsCounts.tech }}</span>
      </button>
    </div>

    <div class="news-body">
      <div v-if="newsLoading && news.length === 0" class="news-loading">
        <div class="skeleton-list">
          <div v-for="i in 5" :key="i" class="skeleton-item">
            <div class="sk-line sk-line-title"></div>
            <div class="sk-line sk-line-meta"></div>
          </div>
        </div>
        <p class="news-loading-text">正在汇总最新资讯…</p>
      </div>

      <div v-else-if="newsError && news.length === 0" class="news-empty">
        <p class="news-empty-title">获取失败</p>
        <p class="news-empty-desc">{{ newsError }}</p>
        <button class="btn-primary btn-sm" type="button" @click="loadNews">重试</button>
      </div>

      <ul v-else-if="filteredNews.length > 0" class="news-list">
        <li v-for="item in filteredNews" :key="item.id" class="news-item">
          <button class="news-link" type="button" @click="openArticle(item)">
            <div class="news-main">
              <p class="news-title">{{ item.title }}</p>
              <p v-if="item.summary && !isBoilerplateSummary(item.summary)" class="news-summary">{{ item.summary }}</p>
              <div class="news-meta">
                <span class="news-tag" :class="'tag-' + item.category">{{ categoryLabel(item.category) }}</span>
                <span class="news-source">{{ item.sourceLabel }}</span>
                <span class="news-dot-sep" aria-hidden="true">·</span>
                <span class="news-time">{{ hoursAgo(item.publishedAt) }}</span>
                <span class="news-read-hint">页内阅读</span>
              </div>
            </div>
          </button>
          <a
            class="news-arrow news-origin"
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

      <div v-else class="news-empty">
        <p class="news-empty-title">暂无内容</p>
        <p class="news-empty-desc">这个分类下暂时没有 48 小时内的热点。</p>
      </div>
    </div>
    <p class="news-footnote">数据来源：IT之家 / InfoQ / 少数派 / OSCHINA / 奇客Solidot / GitHub Blog / OpenSource.org · 48 小时内 · 点击条目页内阅读全文，点击 ↗ 打开原网页</p>
  </section>
</template>

<style scoped>
.panel-head-news {
  align-items: flex-start;
}
.news-head-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
  padding-top: 4px;
}
.news-updated {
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

.news-body {
  min-height: 180px;
}
.news-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 20px;
}
.news-item {
  position: relative;
  min-width: 0;
  border-bottom: 1px solid #efe8de;
}
.news-link {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  width: 100%;
  padding: 14px 4px;
  min-width: 0;
  background: transparent;
  border: none;
  text-align: left;
  transition: background-color 160ms ease;
}
.news-link:hover {
  background: #faf7f2;
}
.news-main {
  min-width: 0;
  flex: 1;
}
.news-title {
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
.news-link:hover .news-title {
  color: #3f6a5a;
}
.news-summary {
  margin: 6px 0 0;
  font-size: 13px;
  line-height: 1.7;
  color: #777f7a;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.news-read-hint {
  margin-left: 2px;
  font-size: 11px;
  color: #5e8b78;
  background: #eef4f0;
  padding: 1px 7px;
  border-radius: 999px;
  opacity: 0;
  transition: opacity 160ms ease;
}
.news-link:hover .news-read-hint,
.news-link:focus-visible .news-read-hint {
  opacity: 1;
}
.news-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  flex-wrap: wrap;
  font-size: 12px;
  color: #868d89;
}
.news-tag {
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
.news-source {
  font-weight: 500;
  color: #757d78;
}
.news-dot-sep {
  color: #b8bdb9;
}
.news-time, .news-points {
  color: #848a86;
}
.news-arrow {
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
.news-item:hover .news-arrow,
.news-arrow:focus-visible {
  color: #7f968a;
  transform: translate(1px, -1px);
}
.news-arrow:hover {
  background: #edf3f0;
  color: #3f6a5a;
}
.news-origin {
  opacity: 0.45;
}
.news-item:hover .news-origin,
.news-origin:focus-visible {
  opacity: 1;
}

.news-footnote {
  margin: 14px 2px 0;
  font-size: 12px;
  color: #939894;
}

/* News loading / empty */
.news-loading {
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
.news-loading-text {
  margin: 14px 0 0;
  font-size: 13px;
  color: #868d88;
  text-align: center;
}
.news-empty {
  padding: 28px 20px;
  text-align: center;
  background: #faf8f4;
  border: 1px dashed #e5ddd1;
  border-radius: 12px;
}
.news-empty-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: #5b625e;
}
.news-empty-desc {
  margin: 8px 0 14px;
  font-size: 13px;
  color: #848a86;
}


@media (max-width: 720px) {
    .news-list {
      grid-template-columns: 1fr;
    }
    .skeleton-list {
      grid-template-columns: 1fr;
    }
}

@media (max-width: 720px) {
    .news-head-actions {
      width: 100%;
      justify-content: space-between;
    }
    .panel-head-news {
      flex-direction: column;
      align-items: flex-start;
    }
}

@media (max-width: 420px) {
    .news-meta {
      gap: 6px;
    }
}
</style>
