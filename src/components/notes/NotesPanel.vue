<script setup lang="ts">
import { useNotes } from '../../composables/useNotes'

const { notes, saveState, saveLabel, clearNotes } = useNotes()
</script>

<template>
  <section id="sec-notes" class="panel panel-notes">
    <div class="panel-head">
      <div class="panel-title-wrap">
        <span class="panel-icon panel-icon-notes" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M7 4h7l4 4v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
            <path d="M14 4v4h4M8.5 13h7M8.5 16.5h4.5" stroke-linecap="round" />
          </svg>
        </span>
        <div>
          <h2 class="panel-title">便签</h2>
          <p class="panel-sub">随手记，自动保存</p>
        </div>
      </div>
      <span class="save-indicator" :class="saveState">
        <span class="save-dot" aria-hidden="true"></span>
        {{ saveLabel }}
      </span>
    </div>

    <div class="notes-wrap">
      <label class="sr-only" for="notes-area">便签内容</label>
      <textarea
        id="notes-area"
        v-model="notes"
        class="notes-area"
        placeholder="在这里写点什么…&#10;&#10;比如：&#10;- 今天的灵感&#10;- 临时备忘&#10;- 一个想法的草稿"
        spellcheck="false"
      ></textarea>
      <div class="notes-footer">
        <span class="notes-count">{{ notes.length }} 字</span>
        <button class="btn-ghost btn-ghost-small" type="button" @click="clearNotes" :disabled="!notes.trim()">
          清空
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Notes */
.panel-notes {
  min-height: 320px;
}
.save-indicator {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #7f8a84;
  padding-top: 6px;
  white-space: nowrap;
}
.save-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #9bb7a6;
  transition: background-color 180ms ease;
}
.save-indicator.saving .save-dot {
  background: #d2b07a;
}
.notes-wrap {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}
.notes-area {
  width: 100%;
  flex: 1;
  min-height: 220px;
  padding: 16px;
  background: #fcfaf6;
  border: 1px solid #ddd3c6;
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.85;
  color: #363c39;
  resize: vertical;
  transition: border-color 160ms ease, box-shadow 160ms ease, background-color 160ms ease;
}
.notes-area::placeholder {
  color: #a8ada7;
}
.notes-area:hover {
  border-color: #cec0ab;
}
.notes-area:focus {
  outline: none;
  border-color: #9fbeb0;
  background: #fff;
  box-shadow: 0 0 0 3px rgba(79, 127, 109, 0.08);
}
.notes-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 10px;
  padding: 0 2px;
}
.notes-count {
  font-size: 12px;
  color: #8d918d;
  font-variant-numeric: tabular-nums;
}
</style>
