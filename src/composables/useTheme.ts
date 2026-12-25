import { computed, ref, watch } from 'vue'
import type { ResolvedTheme, ThemeOption, ThemePref } from '../types'
import { loadJSON, saveJSON, STORAGE_KEYS } from '../utils/storage'

export const themeOptions: ThemeOption[] = [
  { value: 'notion', label: 'Notion' },
  { value: 'warm', label: '原版' },
  { value: 'dark', label: '暗色' },
  { value: 'auto', label: '自动', title: '跟随系统外观' },
]

function normalizePref(value: string): ThemePref {
  return value === 'warm' || value === 'dark' || value === 'auto' ? value : 'notion'
}

const savedTheme = loadJSON<string>(STORAGE_KEYS.theme, 'notion')
const theme = ref<ThemePref>(normalizePref(savedTheme))

const media =
  typeof window !== 'undefined' && 'matchMedia' in window
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null
const systemDark = ref(media ? media.matches : false)
if (media) {
  media.addEventListener('change', (e) => {
    systemDark.value = e.matches
  })
}

const resolvedTheme = computed<ResolvedTheme>(() =>
  theme.value === 'auto' ? (systemDark.value ? 'dark' : 'notion') : theme.value,
)

watch(
  [theme, resolvedTheme],
  ([pref, resolved]) => {
    document.documentElement.dataset.theme = resolved
    saveJSON(STORAGE_KEYS.theme, pref)
  },
  { immediate: true },
)

export function useTheme() {
  return { theme, resolvedTheme, themeOptions }
}
