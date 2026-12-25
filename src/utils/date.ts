/** Local calendar day as YYYY-MM-DD. */
export function dateKey(input: Date | number = new Date()): string {
  const d = input instanceof Date ? input : new Date(input)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y || 1970, (m || 1) - 1, d || 1)
}

export function weekdayLabel(d: Date): string {
  return ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][d.getDay()]
}

/** "今天" / "昨天" / "12月24日 星期三" / "2025年12月24日" */
export function friendlyDate(key: string, today: string): string {
  if (key === today) return '今天'
  const y = parseDateKey(today)
  y.setDate(y.getDate() - 1)
  if (key === dateKey(y)) return '昨天'
  const d = parseDateKey(key)
  const md = `${d.getMonth() + 1}月${d.getDate()}日`
  return key.slice(0, 4) === today.slice(0, 4) ? `${md} ${weekdayLabel(d)}` : `${d.getFullYear()}年${md}`
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0')
}
