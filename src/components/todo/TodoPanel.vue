<script setup lang="ts">
import { usePomodoro } from '../../composables/usePomodoro'
import { useTodos } from '../../composables/useTodos'
import PomodoroBar from './PomodoroBar.vue'
import TodoHistory from './TodoHistory.vue'
import TodoItem from './TodoItem.vue'

const {
  todos,
  archive,
  todoDraft,
  showHistory,
  addTodo,
  archiveDone,
  doneCount,
  todoFooterHint,
} = useTodos()

const { pomoPhase } = usePomodoro()
</script>

<template>
  <section id="sec-todo" class="panel panel-todo">
    <div class="panel-head">
      <div class="panel-title-wrap">
        <span class="panel-icon panel-icon-todo" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M9 7h11M9 12h11M9 17h11" stroke-linecap="round" />
            <path d="M4 7.5l1.2 1.2L7.5 6.2M4 12.5l1.2 1.2 2.3-2.5M4 17.5l1.2 1.2 2.3-2.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>
        <div>
          <h2 class="panel-title">今日待办</h2>
          <p class="panel-sub">专注最重要的几件事</p>
        </div>
      </div>
      <div class="panel-meta">
        <span class="meta-badge">{{ doneCount }}/{{ todos.length }} 已完成</span>
      </div>
    </div>

    <div class="todo-input-row">
      <label class="input-wrap" for="todo-input">
        <span class="sr-only">添加待办</span>
        <span class="input-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M12 5v14M5 12h14" stroke-linecap="round" />
          </svg>
        </span>
        <input
          id="todo-input"
          v-model="todoDraft"
          class="text-input"
          type="text"
          placeholder="写下要做的事，按回车添加…"
          maxlength="80"
          @keyup.enter="addTodo"
        />
      </label>
      <button class="btn-primary" type="button" @click="addTodo" :disabled="!todoDraft.trim()">
        添加
      </button>
    </div>

    <PomodoroBar v-if="pomoPhase !== 'idle'" />

    <div class="todo-list" :class="{ 'is-empty': todos.length === 0 }">
      <ul v-if="todos.length > 0" class="todo-ul">
        <TodoItem v-for="todo in todos" :key="todo.id" :todo="todo" />
      </ul>

      <div v-else class="empty-state">
        <div class="empty-illu" aria-hidden="true">
          <svg viewBox="0 0 64 64" width="56" height="56" fill="none">
            <circle cx="32" cy="32" r="22" fill="#F3EEE7" />
            <path d="M22 33l7 7 13-15" stroke="#9BB8A8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </div>
        <p class="empty-title">还没有待办</p>
        <p class="empty-desc">把脑子里的事写下来，轻松一点。</p>
      </div>
    </div>

    <div v-if="todos.length > 0 || archive.length > 0" class="todo-footer">
      <div class="todo-footer-actions">
        <button
          class="btn-ghost btn-ghost-small"
          type="button"
          @click="archiveDone"
          :disabled="doneCount === 0"
        >
          归档已完成
        </button>
        <button
          v-if="archive.length > 0"
          class="btn-ghost btn-ghost-small"
          type="button"
          :aria-expanded="showHistory"
          @click="showHistory = !showHistory"
        >
          {{ showHistory ? '收起历史' : `历史 ${archive.length}` }}
        </button>
      </div>
      <span class="todo-hint">{{ todoFooterHint }}</span>
    </div>

    <TodoHistory v-if="showHistory && archive.length > 0" />
  </section>
</template>

<style scoped>
.input-wrap {
  position: relative;
  display: block;
  flex: 1;
  min-width: 0;
}
.input-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: #9aa29c;
  pointer-events: none;
}

/* Todo */
.todo-input-row {
  display: flex;
  align-items: stretch;
  gap: 10px;
  margin-bottom: 14px;
}
.todo-list {
  flex: 1;
  min-height: 220px;
}
.todo-list.is-empty {
  display: flex;
  align-items: center;
  justify-content: center;
}
.todo-ul {
  list-style: none;
  margin: 0;
  padding: 0;
}

.empty-state {
  text-align: center;
  padding: 28px 20px 18px;
}
.empty-illu {
  display: inline-flex;
  margin-bottom: 10px;
}
.empty-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: #5b625e;
}
.empty-desc {
  margin: 6px 0 0;
  font-size: 13px;
  color: #8a8f8b;
}

.todo-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 10px;
  padding-top: 12px;
  border-top: 1px dashed #e8e0d5;
}
.todo-hint {
  font-size: 12px;
  color: #8e928e;
}
.todo-footer-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px;
}

@media (max-width: 720px) {
    .todo-input-row {
      flex-direction: column;
      align-items: stretch;
    }
}
</style>
