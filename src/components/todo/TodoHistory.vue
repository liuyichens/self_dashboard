<script setup lang="ts">
import { useTodos } from '../../composables/useTodos'

const { archivedGroups, restoreArchived, removeArchived } = useTodos()
</script>

<template>
  <div class="todo-history">
    <div v-for="group in archivedGroups" :key="group.date" class="history-group">
      <p class="history-date">{{ group.label }} <span class="history-count">· {{ group.items.length }} 项</span></p>
      <ul class="history-list">
        <li v-for="item in group.items" :key="item.id + '-' + item.archivedAt" class="history-item">
          <span class="history-flag" :class="'p-' + (item.priority || 'none')" aria-hidden="true"></span>
          <span class="history-text">{{ item.text }}</span>
          <button
            class="icon-btn history-btn"
            type="button"
            @click="restoreArchived(item.id)"
            :title="`恢复「${item.text}」到今日待办`"
            :aria-label="`恢复 ${item.text}`"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M9 14 4 9l5-5" stroke-linecap="round" stroke-linejoin="round" />
              <path d="M4 9h10a6 6 0 0 1 0 12h-3" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
          <button
            class="icon-btn history-btn"
            type="button"
            @click="removeArchived(item.id)"
            title="删除记录"
            :aria-label="`删除 ${item.text} 的归档记录`"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" stroke-linecap="round" />
            </svg>
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
/* Todo history */
.todo-history {
  margin-top: 12px;
  padding-top: 2px;
  border-top: 1px dashed #e8e0d5;
}
.history-group + .history-group { margin-top: 10px; }
.history-date {
  margin: 8px 0 2px;
  font-size: 12px;
  font-weight: 600;
  color: #7c827e;
}
.history-count {
  font-weight: 400;
  color: #9a9f9b;
}
.history-list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.history-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 2px;
  border-radius: 8px;
}
.history-item:hover { background: #faf7f2; }
.history-flag {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
  background: #d7d2c9;
}
.history-flag.p-high { background: #c0554a; }
.history-flag.p-medium { background: #c89b5d; }
.history-flag.p-low { background: #7a94a8; }
.history-text {
  flex: 1;
  min-width: 0;
  font-size: 13px;
  color: #8a8f8b;
  text-decoration: line-through;
  text-decoration-color: #d7d5ce;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.history-btn {
  width: 26px;
  height: 26px;
  opacity: 0.55;
}
.history-item:hover .history-btn { opacity: 1; }

@media (hover: none) {
  .history-btn {
    opacity: 0.85;
  }
}
</style>
