<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useNews } from '../../composables/useNews'
import { useNotes } from '../../composables/useNotes'
import { useTodos } from '../../composables/useTodos'
import { isBoilerplateSummary } from '../../utils/news'

const {
  readerOpen,
  readerLoading,
  readerError,
  readerArticle,
  readerFallback,
  isBookmarked,
  toggleBookmark,
  closeReader,
  openArticle,
  hoursAgo,
} = useNews()
const { todoDraft, addTodo } = useTodos()
const { notes } = useNotes()

const actionHint = ref('')
let hintTimer: number | undefined

const bookmarked = computed(() => isBookmarked(readerFallback.value?.url || readerArticle.value?.url))

function flashHint(msg: string): void {
  actionHint.value = msg
  if (hintTimer) window.clearTimeout(hintTimer)
  hintTimer = window.setTimeout(() => {
    actionHint.value = ''
  }, 2200)
}

function onToggleBookmark(): void {
  const saved = toggleBookmark(readerFallback.value)
  flashHint(saved ? '已加入稍后读收藏' : '已取消收藏')
}

function onSendToTodo(): void {
  const title = readerArticle.value?.title || readerFallback.value?.title
  if (!title) return
  todoDraft.value = `阅读：${title}`
  addTodo()
  flashHint('已转为待办')
}

function onSendToNote(): void {
  const title = readerArticle.value?.title || readerFallback.value?.title
  const url = readerArticle.value?.url || readerFallback.value?.url
  if (!title) return
  const line = `- [${title}](${url ?? ''})`
  notes.value = notes.value.trim() ? `${notes.value.trimEnd()}\n${line}` : line
  flashHint('已摘录到便签')
}

const SCROLL_LOCK_CLASS = 'reader-scroll-lock'

function syncScrollLock(open: boolean): void {
  const root = document.documentElement
  if (open) {
    if (!root.classList.contains(SCROLL_LOCK_CLASS)) {
      const scrollbarGap = Math.max(0, window.innerWidth - root.clientWidth)
      root.style.setProperty('--reader-scrollbar-gap', `${scrollbarGap}px`)
      root.classList.add(SCROLL_LOCK_CLASS)
    }
  } else {
    root.classList.remove(SCROLL_LOCK_CLASS)
    root.style.removeProperty('--reader-scrollbar-gap')
  }
}

function onKeydown(e: KeyboardEvent): void {
  if (e.key === 'Escape' && readerOpen.value) closeReader()
}

watch(readerOpen, syncScrollLock, { immediate: true })

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  if (hintTimer) window.clearTimeout(hintTimer)
  syncScrollLock(false)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="reader">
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
            <p
              v-if="readerFallback?.summary && !isBoilerplateSummary(readerFallback.summary)"
              class="reader-fallback-summary"
            >{{ readerFallback.summary }}</p>
            <a
              v-else-if="isBoilerplateSummary(readerFallback?.summary) && readerFallback?.url"
              class="reader-fallback-summary reader-fallback-link"
              :href="readerFallback.url"
              target="_blank"
              rel="noopener noreferrer"
            >{{ readerFallback.summary }}</a>
            <div class="reader-state-actions">
              <button class="btn-primary btn-sm" type="button" @click="readerFallback && openArticle(readerFallback)">重试</button>
              <a
                v-if="readerFallback?.url"
                class="btn-ghost btn-sm reader-origin-link"
                :href="readerFallback.url"
                target="_blank"
                rel="noopener noreferrer"
              >打开原网页</a>
            </div>
          </div>
        </div>

        <div class="reader-foot">
          <div class="reader-quick-actions">
            <button type="button" class="reader-action-btn" :class="{ 'is-saved': bookmarked }" @click="onToggleBookmark">
              {{ bookmarked ? '★ 已收藏' : '☆ 收藏' }}
            </button>
            <button type="button" class="reader-action-btn" @click="onSendToTodo">转为待办</button>
            <button type="button" class="reader-action-btn" @click="onSendToNote">摘录到便签</button>
            <span v-if="actionHint" class="reader-action-hint">{{ actionHint }}</span>
          </div>
          <a
            v-if="readerArticle?.url"
            class="reader-origin"
            :href="readerArticle.url"
            target="_blank"
            rel="noopener noreferrer"
          >打开原网页</a>
        </div>
      </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* In-page reader */
.reader-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  overscroll-behavior: contain;
  background: var(--rd-overlay);
  backdrop-filter: var(--rd-overlay-blur);
  -webkit-backdrop-filter: var(--rd-overlay-blur);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px 18px;
}
.reader-dialog {
  width: min(820px, 100%);
  max-height: min(88vh, 900px);
  background: var(--rd-surface);
  backdrop-filter: var(--rd-surface-blur);
  -webkit-backdrop-filter: var(--rd-surface-blur);
  border: 1px solid var(--rd-border);
  border-radius: var(--rd-radius);
  box-shadow: var(--rd-shadow);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  will-change: transform, opacity;
}
.reader-head {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 22px 26px 18px;
  background: var(--rd-head);
  backdrop-filter: var(--rd-head-blur);
  -webkit-backdrop-filter: var(--rd-head-blur);
  border-bottom: 1px solid var(--rd-border);
}

/* 弹层入场 / 离场：遮罩淡入，窗口柔和上浮 + 轻微回弹 */
.reader-enter-active,
.reader-leave-active {
  transition: opacity var(--dur-base, 260ms) var(--ease-out, ease);
}
.reader-enter-from,
.reader-leave-to {
  opacity: 0;
}
.reader-enter-active .reader-dialog {
  transition:
    transform 360ms var(--ease-spring, ease),
    opacity 240ms var(--ease-out, ease);
}
.reader-enter-from .reader-dialog {
  opacity: 0;
  transform: translateY(18px) scale(0.965);
}
.reader-leave-active .reader-dialog {
  transition:
    transform 200ms cubic-bezier(0.4, 0, 1, 1),
    opacity 160ms ease;
}
.reader-leave-to .reader-dialog {
  opacity: 0;
  transform: translateY(8px) scale(0.98);
}
.reader-head-main {
  flex: 1;
  min-width: 0;
}
.reader-eyebrow {
  margin: 0 0 8px;
  font-size: 12px;
  color: var(--rd-ink-muted);
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.reader-sep {
  color: var(--rd-border);
}
.reader-title {
  margin: 0;
  font-size: 22px;
  line-height: 1.45;
  font-weight: 700;
  color: var(--rd-ink-strong);
  letter-spacing: -0.1px;
}
.reader-close {
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  color: var(--rd-ink-muted);
  border-radius: 8px;
  opacity: 0.75;
}
.reader-close:hover {
  background: var(--rd-soft);
  color: var(--rd-ink-strong);
  opacity: 1;
}
.reader-body {
  flex: 1;
  overflow-y: auto;
  overscroll-behavior: contain;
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
  color: var(--rd-ink-muted);
  font-size: 14px;
}
.reader-state-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--rd-ink-strong);
}
.reader-state-desc {
  margin: 0;
  font-size: 13px;
  color: var(--rd-ink-faint);
}
.reader-fallback-summary {
  max-width: 620px;
  margin: 6px 0 10px;
  padding: 16px 18px;
  background: var(--rd-soft);
  border: 1px solid var(--rd-border);
  border-radius: 10px;
  font-size: 14px;
  line-height: 1.85;
  color: var(--rd-ink);
  text-align: left;
}
.reader-fallback-link {
  display: inline-block;
  color: var(--rd-link);
  font-weight: 500;
  text-decoration: underline;
  text-underline-offset: 3px;
  transition: background-color 160ms ease, border-color 160ms ease;
}
.reader-fallback-link:hover {
  background: var(--rd-soft);
  border-color: var(--rd-link);
}
.reader-state-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 6px;
}
.reader-origin-link {
  text-decoration: none;
}
.reader-spinner {
  width: 28px;
  height: 28px;
  border: 2.5px solid var(--rd-track);
  border-top-color: var(--rd-link);
  border-radius: 50%;
  animation: reader-spin 0.8s linear infinite;
}
@keyframes reader-spin {
  to { transform: rotate(360deg); }
}
.reader-content {
  font-size: 16px;
  line-height: 1.95;
  color: var(--rd-ink);
  animation: reader-content-in var(--dur-base, 260ms) var(--ease-out, ease);
}
@keyframes reader-content-in {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: none; }
}
.reader-state {
  animation: reader-content-in var(--dur-base, 260ms) var(--ease-out, ease);
}
.reader-content :deep(p) {
  margin: 0 0 1.2em;
}
.reader-content :deep(h1),
.reader-content :deep(h2),
.reader-content :deep(h3) {
  margin: 1.5em 0 0.7em;
  line-height: 1.45;
  color: var(--rd-ink-strong);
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
  color: var(--rd-link);
  text-decoration: underline;
  text-underline-offset: 2px;
}
.reader-content :deep(blockquote) {
  margin: 1.2em 0;
  padding: 4px 16px;
  border-left: 3px solid var(--rd-link);
  background: var(--rd-soft);
  color: var(--rd-ink-muted);
}
.reader-content :deep(ul),
.reader-content :deep(ol) {
  padding-left: 1.5em;
  margin: 0 0 1.2em;
}
.reader-content :deep(pre) {
  background: var(--rd-code);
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
  border: 1px solid var(--rd-border);
  padding: 8px 10px;
}
.reader-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 26px;
  border-top: 1px solid var(--rd-border);
  background: var(--rd-head);
  font-size: 12px;
  color: var(--rd-ink-faint);
}
.reader-quick-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.reader-action-btn {
  height: 28px;
  padding: 0 10px;
  border-radius: 7px;
  border: 1px solid var(--rd-border);
  background: var(--rd-surface);
  color: var(--rd-ink);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 140ms ease, color 140ms ease, background-color 140ms ease;
}
.reader-action-btn:hover {
  border-color: var(--rd-link);
  color: var(--rd-link);
}
.reader-action-btn.is-saved {
  border-color: #e5a93c;
  color: #b7791f;
  background: rgba(229, 169, 60, 0.1);
}
.reader-action-hint {
  font-size: 12px;
  color: var(--rd-link);
}
.reader-origin {
  color: var(--rd-link);
  text-decoration: underline;
  text-underline-offset: 2px;
  white-space: nowrap;
}
.reader-origin:hover {
  color: var(--rd-link-hover);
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
