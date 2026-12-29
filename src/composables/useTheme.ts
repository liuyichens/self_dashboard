import { computed, ref, watch } from 'vue'
import type { ResolvedTheme, ThemeDarkBase, ThemeOption, ThemePref } from '../types'
import { loadJSON, saveJSON, STORAGE_KEYS } from '../utils/storage'

/**
 * 顶栏只保留三种可见切换：Notion / macOS / 暗色。
 * 原版暖色（warm）与自动（auto）令牌仍保留，但不再出现在切换器中，
 * 已有本地偏好会继续生效。
 */
export const themeOptions: ThemeOption[] = [
  { value: 'notion', label: 'Notion' },
  { value: 'macos', label: 'macOS' },
  { value: 'aero', label: 'Aero' },
  { value: 'dark', label: '暗色' },
]

function normalizePref(value: string): ThemePref {
  return value === 'macos' || value === 'aero' || value === 'warm' || value === 'dark' || value === 'auto'
    ? value
    : 'notion'
}

function normalizeDarkBase(value: string): ThemeDarkBase {
  return value === 'macos' ? 'macos' : 'notion'
}

const savedTheme = loadJSON<string>(STORAGE_KEYS.theme, 'notion')
const theme = ref<ThemePref>(normalizePref(savedTheme))

// 暗色跟随最近一次使用的浅色基底：Notion → Notion 暗色，macOS → macOS 暗色
const savedDarkBase = loadJSON<string>(STORAGE_KEYS.themeDarkBase, 'notion')
const darkBase = ref<ThemeDarkBase>(
  normalizeDarkBase(theme.value === 'macos' ? 'macos' : savedDarkBase),
)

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

// 选择 Notion / macOS 时记住基底，之后切到「暗色」自动匹配对应风格
watch(theme, (pref) => {
  if (pref === 'notion' || pref === 'macos') darkBase.value = pref
})

watch(
  [theme, resolvedTheme, darkBase],
  ([pref, resolved, base]) => {
    const root = document.documentElement
    root.dataset.theme = resolved
    root.dataset.darkBase = base
    saveJSON(STORAGE_KEYS.theme, pref)
    saveJSON(STORAGE_KEYS.themeDarkBase, base)
  },
  { immediate: true },
)

export function useTheme() {
  return { theme, resolvedTheme, darkBase, themeOptions }
}
