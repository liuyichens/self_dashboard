/** Web Audio chime + Web Notification helpers for the focus timer. */

let audioCtx: AudioContext | null = null

export function playChime(times = 1): void {
  try {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    const ctx = audioCtx ?? (audioCtx = new Ctor())
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    const t0 = ctx.currentTime + 0.02
    for (let i = 0; i < times; i += 1) {
      const t = t0 + i * 0.42
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(i % 2 === 0 ? 880 : 1046.5, t)
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(0.16, t + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.32)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.36)
    }
  } catch {
    /* audio is best-effort */
  }
}

export function closeAudio(): void {
  if (!audioCtx) return
  audioCtx.close().catch(() => {})
  audioCtx = null
}

export function requestNotifyPermission(): void {
  try {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {})
    }
  } catch {
    /* notifications are optional */
  }
}

const NOTIFY_ICON = '/icons/icon-192.png'

export function sendNotification(title: string, body: string): void {
  try {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistration()
        .then((reg) => {
          if (reg && 'showNotification' in reg) {
            return reg.showNotification(title, { body, icon: NOTIFY_ICON, badge: NOTIFY_ICON, tag: 'pomodoro' })
          }
          new Notification(title, { body, icon: NOTIFY_ICON, tag: 'pomodoro' })
          return undefined
        })
        .catch(() => {
          try {
            new Notification(title, { body, icon: NOTIFY_ICON, tag: 'pomodoro' })
          } catch {
            /* ignore */
          }
        })
      return
    }
    new Notification(title, { body, icon: NOTIFY_ICON, tag: 'pomodoro' })
  } catch {
    /* ignore */
  }
}
