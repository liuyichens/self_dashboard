<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { useNews } from '../../composables/useNews'

const {
  readerOpen,
  readerLoading,
  readerError,
  readerArticle,
  readerFallback,
  closeReader,
  openArticle,
  hoursAgo,
} = useNews()

function onKeydown(e: KeyboardEvent): void {
  if (e.key === 'Escape' && readerOpen.value) closeReader()
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="readerOpen"
      class="reader-overlay"
      role="dialog"
      aria-modal="true"
      :aria-label="readerArticle?.title || readerFallback?.title || '资讯阅读'"
      @click.self="closeReader"
    >
      <div class="reader-dialog">
        <div class="reader-head">
          <div class="reader-head-main">
            <p class="reader-eyebrow">
              <span v-if="readerFallback">{{ readerFallback.sourceLabel }}</span>
              <span v-if="readerFallback" class="reader-sep" aria-hidden="true">·</span>
              <span v-if="readerFallback">{{ hoursAgo(readerFallback.publishedAt) }}</span>
              <span v-if="readerArticle?.byline" class="reader-sep" aria-hidden="true">·</span>
              <span v-if="readerArticle?.byline">{{ readerArticle.byline }}</span>
            </p>
            <h2 class="reader-title">{{ readerArticle?.title || readerFallback?.title }}</h2>
          </div>
          <button class="reader-close icon-btn" type="button" aria-label="关闭阅读窗口" title="关闭 (Esc)" @click="closeReader">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M6 6l12 12M18 6 6 18" stroke-linecap="round" />
            </svg>
          </button>
        </div>

        <div class="reader-body">
          <div v-if="readerLoading" class="reader-state">
            <div class="reader-spinner" aria-hidden="true"></div>
            <p>正在读取正文…</p>
          </div>

          <div v-else-if="readerArticle" class="reader-content" v-html="readerArticle.content"></div>

          <div v-else class="reader-state">
            <p class="reader-state-title">正文暂不可用</p>
            <p class="reader-state-desc">{{ readerError }}</p>
            <p v-if="readerFallback?.summary" class="reader-fallback-summary">{{ readerFallback.summary }}</p>
            <button class="btn-primary btn-sm" type="button" @click="readerFallback && openArticle(readerFallback)">重试</button>
          </div>
        </div>

        <div class="reader-foot">
          <span class="reader-foot-note">在页内阅读 · 不跳转原站点</span>
          <a v-if="readerArticle" class="reader-origin" :href="readerArticle.url" target="_blank" rel="noopener noreferrer">打开原网页</a>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
/* In-page reader */
.reader-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(33, 36, 34, 0.46);
  backdrop-filter: blur(3px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px 18px;
}
.reader-dialog {
  width: min(820px, 100%);
  max-height: min(88vh, 900px);
  background: #fffdf9;
  border: 1px solid #e6dccf;
  border-radius: 16px;
  box-shadow: 0 24px 60px rgba(28, 24, 18, 0.22);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.reader-head {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 22px 26px 18px;
  border-bottom: 1px solid #ebe2d7;
}
.reader-head-main {
  flex: 1;
  min-width: 0;
}
.reader-eyebrow {
  margin: 0 0 8px;
  font-size: 12px;
  color: #858d88;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.reader-sep {
  color: #c2c7c3;
}
.reader-title {
  margin: 0;
  font-size: 22px;
  line-height: 1.45;
  font-weight: 700;
  color: #2b322f;
  letter-spacing: -0.1px;
}
.reader-close {
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  opacity: 0.7;
}
.reader-close:hover {
  opacity: 1;
}
.reader-body {
  flex: 1;
  overflow-y: auto;
  padding: 24px 34px 32px;
}
.reader-state {
  min-height: 220px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  text-align: center;
  color: #7b827d;
  font-size: 14px;
}
.reader-state-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #4a524e;
}
.reader-state-desc {
  margin: 0;
  font-size: 13px;
  color: #8b918d;
}
.reader-fallback-summary {
  max-width: 620px;
  margin: 6px 0 10px;
  padding: 16px 18px;
  background: #faf7f2;
  border: 1px solid #ece3d7;
  border-radius: 10px;
  font-size: 14px;
  line-height: 1.85;
  color: #4e5652;
  text-align: left;
}
.reader-spinner {
  width: 28px;
  height: 28px;
  border: 2.5px solid #e3e9e5;
  border-top-color: #5f8d79;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
.reader-content {
  font-size: 16px;
  line-height: 1.95;
  color: #333a36;
}
.reader-content :deep(p) {
  margin: 0 0 1.2em;
}
.reader-content :deep(h1),
.reader-content :deep(h2),
.reader-content :deep(h3) {
  margin: 1.5em 0 0.7em;
  line-height: 1.45;
  color: #26302c;
}
.reader-content :deep(h1) { font-size: 22px; }
.reader-content :deep(h2) { font-size: 19px; }
.reader-content :deep(h3) { font-size: 17px; }
.reader-content :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 8px;
  margin: 12px 0;
}
.reader-content :deep(a) {
  color: #3f7a67;
  text-decoration: underline;
  text-underline-offset: 2px;
}
.reader-content :deep(blockquote) {
  margin: 1.2em 0;
  padding: 4px 16px;
  border-left: 3px solid #c8d8cf;
  background: #f8f6f1;
  color: #5b655f;
}
.reader-content :deep(ul),
.reader-content :deep(ol) {
  padding-left: 1.5em;
  margin: 0 0 1.2em;
}
.reader-content :deep(pre) {
  background: #f4f1eb;
  padding: 14px;
  border-radius: 8px;
  overflow-x: auto;
  font-size: 13px;
}
.reader-content :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 1em 0;
}
.reader-content :deep(td),
.reader-content :deep(th) {
  border: 1px solid #e5dcd0;
  padding: 8px 10px;
}
.reader-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 26px;
  border-top: 1px solid #ebe2d7;
  background: #faf7f2;
  font-size: 12px;
  color: #8a918c;
}
.reader-origin {
  color: #628875;
  text-decoration: underline;
  text-underline-offset: 2px;
}
.reader-origin:hover {
  color: #3f6a5a;
}

@media (max-width: 720px) {
  .reader-overlay {
    padding: 0;
    align-items: flex-end;
  }
  .reader-dialog {
    max-height: 94vh;
    border-radius: 16px 16px 0 0;
  }
  .reader-head {
    padding: 18px 18px 14px;
  }
  .reader-title {
    font-size: 18px;
  }
  .reader-body {
    padding: 18px 18px 26px;
  }
  .reader-foot {
    padding: 12px 18px;
  }
}
</style>
