export const modes = ['auto', 'light', 'dark'] as const
export type ThemeMode = (typeof modes)[number]
export type Light = Exclude<ThemeMode, 'auto'>
export const parseMode = (value: unknown): ThemeMode =>
  value === 'dark' || value === 'light' ? value : 'auto'

// Deliberately use the device clock. Promotions and festivals keep their own Colombo clock.
export function resolveLight(mode: ThemeMode, date = new Date()): Light {
  if (mode !== 'auto') return mode
  const hour = date.getHours()
  return hour >= 6 && hour < 18 ? 'light' : 'dark'
}

// Re-evaluate at the next minute boundary, including after a change in the device timezone.
export function watchClock(update: () => void, signal: AbortSignal) {
  let timer: number | undefined
  function tick() {
    window.clearTimeout(timer)
    if (signal.aborted || document.hidden) return
    update()
    timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000))
  }
  document.addEventListener('visibilitychange', tick, { signal })
  window.addEventListener('pageshow', tick, { signal })
  window.addEventListener('focus', tick, { signal })
  signal.addEventListener('abort', () => window.clearTimeout(timer), { once: true })
  tick()
}
