import { BK, SiteModel } from '../storefront/core'
import { modes, parseMode, resolveLight, watchClock, type ThemeMode } from './clock'

const query = new URLSearchParams(location.search).get('theme')
const explicit = modes.find((mode) => mode === query)
const preview = SiteModel.preview
function readMode() {
  return parseMode(BK.get<unknown>('theme', 'auto'))
}
let preference: ThemeMode = explicit ?? (preview ? 'auto' : readMode())
if (!preview && explicit) BK.set('theme', explicit)
export let shopNight = resolveLight(preference) === 'dark'
const listeners = new Set<() => void>()
export function subscribeTheme(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
export function appearance() {
  return preference
}
export function isNight() {
  return shopNight
}
function sync(next: ThemeMode) {
  const night = resolveLight(next) === 'dark'
  const root = document.documentElement
  if (preference === next && shopNight === night && root.dataset.appearance === next) return
  preference = next
  shopNight = night
  root.dataset.appearance = next
  root.dataset.shop = night ? 'night' : 'day'
  const meta = document.querySelector<HTMLMetaElement>('meta[name=theme-color]')
  if (meta) meta.content = night ? '#08161d' : '#071f16'
  for (const notify of listeners) notify()
}
export function chooseTheme(mode: ThemeMode) {
  if (!preview) {
    BK.set('theme', mode)
    const url = new URL(location.href)
    if (url.searchParams.has('theme')) {
      url.searchParams.delete('theme')
      history.replaceState(history.state, '', url)
    }
  }
  sync(mode)
}
export function toggleTheme() {
  chooseTheme(shopNight ? 'light' : 'dark')
}
export function watchAppearance(signal: AbortSignal) {
  if (!preview) {
    window.addEventListener(
      'storage',
      (event) => {
        if (!event.key || event.key === BK.storageKey('theme')) sync(readMode())
      },
      { signal },
    )
  }
  watchClock(() => sync(preference), signal)
}
sync(preference)
