<script setup lang="ts">
import type { Todo } from '../../types'
import { usePomodoro } from '../../composables/usePomodoro'
import { useTodos } from '../../composables/useTodos'

defineProps<{ todo: Todo }>()

const {
  dragId,
  dropTargetId,
  dropPos,
  startDrag,
  moveDrag,
  endDrag,
  toggleTodo,
  removeTodo,
  cyclePriority,
  priorityTitle,
  setDueDate,
  dueInfo,
} = useTodos()

const { pomoPhase, pomoTaskId, startFocus } = usePomodoro()
</script>

<template>
  <li
    class="todo-item"
    :class="{
      done: todo.done,
      'is-dragging': dragId === todo.id,
      'drop-before': dropTargetId === todo.id && dropPos === 'before',
      'drop-after': dropTargetId === todo.id && dropPos === 'after',
    }"
    :data-todo-id="todo.id"
  >
    <button
      class="icon-btn todo-drag"
      type="button"
      aria-label="拖动排序"
      title="拖动排序"
      @pointerdown="startDrag(todo.id, $event)"
      @pointermove="moveDrag"
      @pointerup="endDrag"
      @pointercancel="endDrag"
    >
      <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
        <circle cx="5.5" cy="4" r="1.2" /><circle cx="10.5" cy="4" r="1.2" />
        <circle cx="5.5" cy="8" r="1.2" /><circle cx="10.5" cy="8" r="1.2" />
        <circle cx="5.5" cy="12" r="1.2" /><circle cx="10.5" cy="12" r="1.2" />
      </svg>
    </button>
    <label class="todo-check">
      <input
        type="checkbox"
        class="todo-checkbox"
        :checked="todo.done"
        @change="toggleTodo(todo.id)"
        :aria-label="`标记 ${todo.text} 为${todo.done ? '未完成' : '完成'}`"
      />
      <span class="todo-check-ui" aria-hidden="true">
        <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M2.2 6.2l2.3 2.3 5.3-5.2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </span>
      <span class="todo-text">{{ todo.text }}</span>
    </label>
    <span
      v-if="dueInfo(todo)"
      class="todo-due"
      :class="dueInfo(todo)?.cls"
      :title="`截止日期：${todo.dueDate}`"
    >{{ dueInfo(todo)?.label }}</span>
    <div class="todo-actions">
      <button
        class="icon-btn todo-flag"
        :class="'p-' + (todo.priority || 'none')"
        type="button"
        @click="cyclePriority(todo.id)"
        :title="priorityTitle(todo.priority)"
        :aria-label="`${todo.text}：${priorityTitle(todo.priority)}`"
      >
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="M6 21V4m0 1h11l-2.2 3.5L17 12H6" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <label
        class="icon-btn todo-date-set"
        :class="{ set: !!todo.dueDate }"
        :title="todo.dueDate ? `截止日期：${todo.dueDate}（点击修改）` : '设置截止日期'"
      >
        <input
          class="todo-date-input"
          type="date"
          :value="todo.dueDate || ''"
          :aria-label="`设置 ${todo.text} 的截止日期`"
          @change="setDueDate(todo.id, $event)"
        />
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <rect x="4" y="5.5" width="16" height="14.5" rx="2.5" />
          <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" stroke-linecap="round" />
        </svg>
      </label>
      <button
        class="icon-btn todo-focus"
        :class="{ active: pomoPhase === 'focus' && pomoTaskId === todo.id }"
        type="button"
        @click="startFocus(todo)"
        :title="pomoPhase === 'focus' && pomoTaskId === todo.id ? '重新开始 25 分钟专注' : '开始 25 分钟专注'"
        :aria-label="`专注 ${todo.text} 25 分钟`"
      >
        <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
          <path d="M8 5.5v13a.8.8 0 0 0 1.2.7l10.4-6.5a.8.8 0 0 0 0-1.4L9.2 4.8A.8.8 0 0 0 8 5.5Z" />
        </svg>
      </button>
      <button class="icon-btn todo-delete" type="button" @click="removeTodo(todo.id)" :aria-label="`删除 ${todo.text}`" title="删除">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M6 6l12 12M18 6 6 18" stroke-linecap="round" />
        </svg>
      </button>
    </div>
  </li>
</template>

<style scoped>
.todo-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 4px;
  border-bottom: 1px solid #efe8de;
  transition: background-color 160ms ease;
}
.todo-item:last-child {
  border-bottom: none;
}
.todo-item:hover {
  background: #faf7f2;
}
.todo-check {
  display: inline-flex;
  align-items: flex-start;
  gap: 12px;
  flex: 1;
  min-width: 0;
  cursor: pointer;
  padding: 2px 0;
}
.todo-checkbox {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}
.todo-check-ui {
  width: 20px;
  height: 20px;
  margin-top: 1px;
  border: 1.5px solid #cfc6b8;
  border-radius: 6px;
  background: #fff;
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all 160ms ease;
}
.todo-check-ui svg {
  opacity: 0;
  transform: scale(0.6);
  transition: all 140ms ease;
}
.todo-check:hover .todo-check-ui {
  border-color: #98b5a5;
}
.todo-checkbox:checked + .todo-check-ui {
  background: #5e8f7b;
  border-color: #5e8f7b;
}
.todo-checkbox:checked + .todo-check-ui svg {
  opacity: 1;
  transform: scale(1);
}
.todo-text {
  font-size: 15px;
  color: #333936;
  line-height: 1.6;
  word-break: break-word;
  padding-top: 1px;
  transition: color 160ms ease;
}
.todo-item.done .todo-text {
  color: #9aa19b;
  text-decoration: line-through;
  text-decoration-color: #d7d5ce;
}

.todo-delete {
  opacity: 0.2;
}
.todo-item:hover .todo-delete,
.todo-delete:focus-visible {
  opacity: 1;
}

/* Todo enhancements: drag, priority, due date */
.todo-item {
  position: relative;
}
.todo-drag {
  width: 22px;
  height: 30px;
  opacity: 0;
  cursor: grab;
  color: #b3b8b3;
  touch-action: none;
}
.todo-item:hover .todo-drag,
.todo-drag:focus-visible {
  opacity: 0.75;
}
.todo-drag:active {
  cursor: grabbing;
}
.todo-item.is-dragging {
  opacity: 0.45;
}
.todo-item.drop-before::before,
.todo-item.drop-after::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  height: 2px;
  border-radius: 2px;
  background: #3f7a67;
  pointer-events: none;
  z-index: 1;
}
.todo-item.drop-before::before { top: -1px; }
.todo-item.drop-after::after { bottom: -1px; }

.todo-due {
  flex-shrink: 0;
  padding: 1px 8px;
  border-radius: 999px;
  background: #f1ece4;
  color: #7c756c;
  font-size: 12px;
  line-height: 1.6;
  white-space: nowrap;
}
.todo-due.today { background: #e7f1ed; color: #3f6a5a; }
.todo-due.soon { background: #f3efe2; color: #8a7448; }
.todo-due.overdue { background: #f7e6e2; color: #a5504a; }

.todo-actions {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}
.todo-flag,
.todo-date-set,
.todo-focus {
  opacity: 0;
}
.todo-flag:not(.p-none),
.todo-date-set.set,
.todo-focus.active {
  opacity: 1;
}
.todo-item:hover .todo-flag,
.todo-item:hover .todo-date-set,
.todo-item:hover .todo-focus,
.todo-flag:focus-visible,
.todo-date-set:focus-within,
.todo-focus:focus-visible {
  opacity: 1;
}
.todo-flag.p-high { color: #c0554a; }
.todo-flag.p-medium { color: #c89b5d; }
.todo-flag.p-low { color: #7a94a8; }
.todo-flag.p-none { color: #b3b8b3; }
.todo-date-set {
  position: relative;
  cursor: pointer;
}
.todo-date-input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  opacity: 0;
  cursor: pointer;
}
.todo-date-set.set { color: #6f8a7d; }
.icon-btn.todo-focus:hover,
.icon-btn.todo-focus.active {
  color: #3f7a67;
}
.icon-btn.todo-focus:hover { background: #e7f1ed; }

/* Touch devices: keep todo actions visible (no hover) */
@media (hover: none) {
  .todo-drag,
  .todo-flag,
  .todo-date-set,
  .todo-focus,
  .todo-delete {
    opacity: 0.85;
  }
}
</style>
