import { computed, ref, watch } from 'vue'
import { loadJSON, saveJSON, STORAGE_KEYS } from '../utils/storage'

const notes = ref<string>(loadJSON<string>(STORAGE_KEYS.notes, ''))
const saveState = ref<'idle' | 'saving' | 'saved'>('saved')
let saveTimer: number | undefined

const saveLabel = computed(() => {
  if (saveState.value === 'saving') return '保存中…'
  return '已自动保存'
})

watch(notes, (v) => {
  saveState.value = 'saving'
  if (saveTimer) window.clearTimeout(saveTimer)
  saveTimer = window.setTimeout(() => {
    saveJSON(STORAGE_KEYS.notes, v)
    saveState.value = 'saved'
  }, 400)
})

/** Persist immediately (used before exporting a backup). */
function flushNotes(): void {
  if (saveTimer) {
    window.clearTimeout(saveTimer)
    saveTimer = undefined
  }
  saveJSON(STORAGE_KEYS.notes, notes.value)
  saveState.value = 'saved'
}

function clearNotes(): void {
  if (!notes.value.trim()) return
  if (confirm('确定要清空便签内容吗？')) notes.value = ''
}

export function useNotes() {
  return { notes, saveState, saveLabel, flushNotes, clearNotes }
}
