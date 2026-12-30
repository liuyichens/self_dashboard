/**
 * localStorage keys for every persisted slice of the dashboard.
 * Keys are versioned so the data shape can evolve without wiping user data.
 */
export const STORAGE_KEYS = {
  todos: 'dashboard.todos.v1',
  todoArchive: 'dashboard.todoArchive.v1',
  pomodoro: 'dashboard.pomodoro.v1',
  pomodoroSettings: 'dashboard.pomodoroSettings.v1',
  links: 'dashboard.links.v1',
  notes: 'dashboard.notes.v1',
  theme: 'dashboard.theme.v1',
  themeDarkBase: 'dashboard.themeDarkBase.v1',
  pet: 'dashboard.pet.v1',
  petPos: 'dashboard.pet.pos.v1',
  petVariant: 'dashboard.pet.variant.v1',
  petHidden: 'dashboard.pet.hidden.v1',
  hourlyReminder: 'dashboard.reminder.hourly.v1',
  pomodoroHistory: 'dashboard.pomodoroHistory.v1',
  bookmarks: 'dashboard.bookmarks.v1',
} as const

export const BACKUP_KEY_SET = new Set<string>(Object.values(STORAGE_KEYS))

export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function saveJSON(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage may be unavailable (private mode / quota) */
  }
}
