<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useCommandPalette } from '../../composables/useCommandPalette'
import { useLinks } from '../../composables/useLinks'
import { useNews } from '../../composables/useNews'
import { PET_VARIANT_OPTIONS, usePagePet } from '../../composables/usePagePet'
import { usePomodoro } from '../../composables/usePomodoro'
import { useSync } from '../../composables/useSync'
import { useTheme } from '../../composables/useTheme'
import { useTodos } from '../../composables/useTodos'
import { scrollToSection } from '../../utils/dom'

interface PaletteItem {
  id: string
  group: string
  title: string
  hint?: string
  keywords?: string
  run: () => void
}

const { paletteOpen, closePalette, togglePalette } = useCommandPalette()
const { todos, toggleTodo } = useTodos()
const { links } = useLinks()
const { news, bookmarks, openArticle } = useNews()
const { theme } = useTheme()
const { pomoPhase, pomoRunning, startFocus, togglePomoRun, stopPomo } = usePomodoro()
const { petVariant, setPetVariant, petHidden, togglePetHidden } = usePagePet()
const { openSyncDialog } = useSync()

const query = ref('')
const activeIndex = ref(0)
const inputRef = ref<HTMLInputElement | null>(null)

const allItems = computed<PaletteItem[]>(() => {
  const items: PaletteItem[] = []

  // 快捷操作
  items.push({
    id: 'act-pomo-start',
    group: '快捷操作',
    title: pomoPhase.value === 'idle' ? '开始自由专注（番茄钟）' : pomoRunning.value ? '暂停番茄钟' : '继续番茄钟',
    hint: 'Enter',
    keywords: 'pomodoro focus timer 专注 番茄 计时',
    run: () => {
      if (pomoPhase.value === 'idle') startFocus()
      else togglePomoRun()
    },
  })
  if (pomoPhase.value !== 'idle') {
    items.push({
      id: 'act-pomo-stop',
      group: '快捷操作',
      title: '结束当前番茄钟',
      keywords: 'stop pomodoro 结束 放弃 停止',
      run: () => stopPomo(),
    })
  }
  items.push({
    id: 'act-pet-toggle',
    group: '桌面宠物',
    title: petHidden.value ? '唤出桌面宠物「皮皮九」' : '收起桌面宠物「皮皮九」',
    keywords: 'pet hide show 宠物 隐藏 唤出 皮皮九',
    run: () => togglePetHidden(),
  })
  for (const opt of PET_VARIANT_OPTIONS) {
    items.push({
      id: `act-pet-${opt.value}`,
      group: '桌面宠物',
      title: `切换宠物风格：${opt.label}`,
      hint: petVariant.value === opt.value ? '当前' : opt.desc,
      keywords: `pet variant style 宠物 风格 ${opt.label} ${opt.value}`,
      run: () => {
        setPetVariant(opt.value)
        if (petHidden.value) togglePetHidden()
      },
    })
  }
  items.push({
    id: 'act-sync',
    group: '快捷操作',
    title: '打开跨浏览器同步设置',
    keywords: 'sync cloud 同步 云端',
    run: () => openSyncDialog(),
  })

  // 主题切换
  const themes: { value: 'notion' | 'macos' | 'aero' | 'dark'; label: string }[] = [
    { value: 'notion', label: 'Notion 主题' },
    { value: 'macos', label: 'macOS 主题' },
    { value: 'aero', label: 'Aero 主题' },
    { value: 'dark', label: '暗色主题' },
  ]
  for (const t of themes) {
    items.push({
      id: `theme-${t.value}`,
      group: '切换主题',
      title: `切换到 ${t.label}`,
      keywords: `theme dark light 主题 ${t.value} ${t.label}`,
      run: () => {
        theme.value = t.value
      },
    })
  }

  // 页面跳转
  const sections = [
    { id: 'sec-todo', title: '跳转到：今日待办' },
    { id: 'sec-pomodoro', title: '跳转到：番茄钟' },
    { id: 'sec-notes', title: '跳转到：便签' },
    { id: 'sec-links', title: '跳转到：快捷入口' },
    { id: 'sec-news', title: '跳转到：热点资讯' },
    { id: 'sec-weekly', title: '跳转到：上周热点' },
    { id: 'sec-summary', title: '跳转到：今日概览' },
  ]
  for (const s of sections) {
    items.push({
      id: `nav-${s.id}`,
      group: '模块导航',
      title: s.title,
      keywords: `jump nav 跳转 ${s.title}`,
      run: () => scrollToSection(s.id),
    })
  }

  // 待办搜索
  for (const t of todos.value.slice(0, 12)) {
    items.push({
      id: `todo-${t.id}`,
      group: '今日待办',
      title: `${t.done ? '✓ ' : ''}${t.text}`,
      hint: t.done ? '点击取消完成' : '点击标记完成',
      keywords: `todo task 待办 ${t.text}`,
      run: () => toggleTodo(t.id),
    })
  }

  // 快捷入口
  for (const l of links.value) {
    items.push({
      id: `link-${l.id}`,
      group: '快捷入口',
      title: l.name,
      hint: l.url,
      keywords: `link bookmark 入口 ${l.name} ${l.url}`,
      run: () => window.open(l.url, '_blank', 'noopener,noreferrer'),
    })
  }

  // 收藏资讯
  for (const b of bookmarks.value.slice(0, 8)) {
    items.push({
      id: `bm-${b.id}`,
      group: '收藏资讯',
      title: b.title,
      hint: b.sourceLabel,
      keywords: `bookmark news read 收藏 稍后读 ${b.title}`,
      run: () => openArticle(b),
    })
  }

  // 最新资讯
  for (const n of news.value.slice(0, 10)) {
    items.push({
      id: `news-${n.id}`,
      group: '热点资讯',
      title: n.title,
      hint: n.sourceLabel,
      keywords: `news 资讯 ${n.title} ${n.sourceLabel}`,
      run: () => openArticle(n),
    })
  }

  return items
})

const filteredItems = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return allItems.value.slice(0, 18)
  return allItems.value
    .filter((it) => {
      const hay = `${it.title} ${it.hint ?? ''} ${it.group} ${it.keywords ?? ''}`.toLowerCase()
      return hay.includes(q)
    })
    .slice(0, 24)
})

watch(filteredItems, () => {
  activeIndex.value = 0
})

watch(paletteOpen, (open) => {
  if (open) {
    query.value = ''
    activeIndex.value = 0
    void nextTick(() => inputRef.value?.focus())
  }
})

function execute(item: PaletteItem | undefined): void {
  if (!item) return
  closePalette()
  item.run()
}

function onKeydown(e: KeyboardEvent): void {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    togglePalette()
    return
  }
  if (!paletteOpen.value) return
  if (e.key === 'Escape') {
    e.preventDefault()
    closePalette()
  } else if (e.key === 'ArrowDown') {
    e.preventDefault()
    if (filteredItems.value.length > 0) {
      activeIndex.value = (activeIndex.value + 1) % filteredItems.value.length
    }
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    if (filteredItems.value.length > 0) {
      activeIndex.value = (activeIndex.value - 1 + filteredItems.value.length) % filteredItems.value.length
    }
  } else if (e.key === 'Enter') {
    e.preventDefault()
    execute(filteredItems.value[activeIndex.value])
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <Transition name="cmd-fade">
      <div
        v-if="paletteOpen"
        class="cmd-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="命令面板"
        @click.self="closePalette"
      >
        <div class="cmd-dialog">
          <div class="cmd-input-row">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" stroke-linecap="round" />
            </svg>
            <input
              ref="inputRef"
              v-model="query"
              class="cmd-input"
              type="text"
              placeholder="搜索待办、入口、资讯，或输入命令（切换主题 / 宠物 / 番茄钟）…"
              autocomplete="off"
              spellcheck="false"
            />
            <kbd class="cmd-kbd">Esc</kbd>
          </div>

          <ul v-if="filteredItems.length > 0" class="cmd-list" role="listbox">
            <li v-for="(item, idx) in filteredItems" :key="item.id">
              <button
                type="button"
                class="cmd-item"
                :class="{ 'is-active': idx === activeIndex }"
                @mouseenter="activeIndex = idx"
                @click="execute(item)"
              >
                <span class="cmd-group">{{ item.group }}</span>
                <span class="cmd-title">{{ item.title }}</span>
                <span v-if="item.hint" class="cmd-hint">{{ item.hint }}</span>
              </button>
            </li>
          </ul>
          <p v-else class="cmd-empty">没有找到匹配的结果</p>

          <div class="cmd-foot">
            <span>↑↓ 选择</span>
            <span>Enter 执行</span>
            <span>⌘K / Ctrl+K 打开</span>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.cmd-overlay {
  position: fixed;
  inset: 0;
  z-index: 140;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 12vh 16px 24px;
  background: rgba(18, 22, 26, 0.42);
  backdrop-filter: blur(3px);
}
.cmd-dialog {
  width: min(600px, 100%);
  border-radius: 14px;
  border: 1px solid var(--rd-border, #e5ddd2);
  background: var(--rd-surface, #fffdf9);
  color: var(--rd-ink, #2c3330);
  box-shadow: 0 24px 64px rgba(15, 20, 26, 0.24);
  overflow: hidden;
}
.cmd-input-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 13px 16px;
  border-bottom: 1px solid var(--rd-border, #ebe2d7);
  color: var(--rd-ink-muted, #7b827d);
}
.cmd-input {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--rd-ink-strong, #222926);
  font-size: 14px;
  outline: none;
}
.cmd-input::placeholder {
  color: var(--rd-ink-faint, #9aa19d);
}
.cmd-kbd {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10.5px;
  padding: 2px 6px;
  border-radius: 5px;
  border: 1px solid var(--rd-border, #e2dad0);
  color: var(--rd-ink-faint, #8a918c);
  background: var(--rd-soft, #f6f3ee);
}
.cmd-list {
  list-style: none;
  margin: 0;
  padding: 6px;
  max-height: 360px;
  overflow-y: auto;
}
.cmd-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--rd-ink, #2f3633);
  text-align: left;
  cursor: pointer;
  transition: background-color 110ms ease;
}
.cmd-item.is-active {
  background: var(--rd-soft, #f2eee8);
}
.cmd-group {
  flex-shrink: 0;
  font-size: 10.5px;
  font-weight: 600;
  color: var(--rd-link, #409eff);
  background: rgba(64, 158, 255, 0.1);
  border-radius: 999px;
  padding: 2px 7px;
}
.cmd-title {
  flex: 1;
  min-width: 0;
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cmd-hint {
  flex-shrink: 0;
  max-width: 150px;
  font-size: 11px;
  color: var(--rd-ink-faint, #8e9490);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cmd-empty {
  margin: 0;
  padding: 28px 16px;
  text-align: center;
  font-size: 13px;
  color: var(--rd-ink-faint, #8e9490);
}
.cmd-foot {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 8px 14px;
  border-top: 1px solid var(--rd-border, #ebe2d7);
  background: var(--rd-soft, #faf7f2);
  font-size: 11px;
  color: var(--rd-ink-faint, #8e9490);
}

.cmd-fade-enter-active,
.cmd-fade-leave-active {
  transition: opacity 150ms ease;
}
.cmd-fade-enter-from,
.cmd-fade-leave-to {
  opacity: 0;
}
</style>
