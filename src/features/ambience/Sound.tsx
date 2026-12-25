import { useSyncExternalStore } from 'react'
import { VolumeX } from 'lucide-react'
import { BK, SiteModel, site } from '../storefront/core'
import { isNight, subscribeTheme } from './appearance'

const listeners = new Set<() => void>()
const subscribe = (notify: () => void) => {
  listeners.add(notify)
  return () => {
    listeners.delete(notify)
  }
}
let audible = false
function announce(on: boolean) {
  if (audible === on) return
  audible = on
  for (const listener of listeners) listener()
}
let toggle = () => {}
const key = 'natureSound'
export function connectSound(signal: AbortSignal, unavailable: () => void) {
  if (!site.audio) return
  const player = document.querySelector<HTMLAudioElement>('#gardenSounds')!
  const preview = SiteModel.preview
  let wanted = !preview && BK.get<boolean>(key, true) !== false
  let pending = false
  let revision = 0
  let suspended = false
  const options = { signal }
  // One player is reused across language changes, dialogs and the day/night boundary.
  const track = () => (isNight() ? '/media/garden-night.mp3' : '/media/garden-day.mp3')
  function pause() {
    revision++
    pending = false
    player.pause()
    announce(false)
  }
  function play(manual = false) {
    if (!wanted || document.hidden || suspended || signal.aborted) return
    const src = track()
    if (player.getAttribute('src') !== src) {
      pause()
      player.src = src
    }
    if (pending || !player.paused) return
    const request = ++revision
    pending = true
    void player
      .play()
      .then(() => {
        if (request !== revision) return
        pending = false
        announce(!player.paused)
      })
      .catch(() => {
        if (request !== revision) return
        pending = false
        announce(false)
        // Browser autoplay policies may require a gesture. Keep the controls usable.
        if (manual) unavailable()
      })
  }
  toggle = () => {
    wanted = !(wanted && (audible || pending))
    if (!preview) BK.set(key, wanted)
    if (wanted) play(true)
    else pause()
  }
  function gesture(e: Event) {
    if (e.target instanceof Element && e.target.closest('[data-nature-sound]')) return
    if (wanted && !audible && !pending) play()
  }
  function resume() {
    if (document.hidden) pause()
    else play()
  }
  document.addEventListener('click', gesture, { ...options, capture: true })
  document.addEventListener(
    'keydown',
    (e) => {
      if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) gesture(e)
    },
    { ...options, capture: true },
  )
  player.addEventListener(
    'pause',
    () => {
      if (player.paused) announce(false)
    },
    options,
  )
  player.addEventListener('error', () => announce(false), options)
  document.addEventListener('visibilitychange', resume, options)
  window.addEventListener(
    'pagehide',
    () => {
      suspended = true
      pause()
    },
    options,
  )
  window.addEventListener(
    'pageshow',
    () => {
      suspended = false
      resume()
    },
    options,
  )
  if (!preview)
    window.addEventListener(
      'storage',
      (e) => {
        if (e.key === BK.storageKey(key) || !e.key) {
          wanted = BK.get<boolean>(key, true) !== false
          if (wanted) play()
          else pause()
        }
      },
      options,
    )
  const off = subscribeTheme(() => play())
  signal.addEventListener(
    'abort',
    () => {
      off()
      pause()
      toggle = () => {}
      player.removeAttribute('src')
      player.load()
    },
    { once: true },
  )
  play()
}
const soundLabel = [
  ['Sound off', 'හඬ අක්‍රියයි', 'ஒலி முடக்கப்பட்டது'],
  ['Sound on', 'හඬ සක්‍රියයි', 'ஒலி இயங்குகிறது'],
]
export function SoundToggle({ lang, compact = false }: { lang: number; compact?: boolean }) {
  const on = useSyncExternalStore(subscribe, () => audible)
  const label = on
    ? ['Mute nature sounds', 'පරිසර හඬ නවතන්න', 'இயற்கை ஒலியை நிறுத்து']
    : ['Play nature sounds', 'පරිසර හඬ අසන්න', 'இயற்கை ஒலியை இயக்கு']
  return (
    <button
      type="button"
      id={compact ? 'quickMute' : 'rsound'}
      className={compact ? '' : 'rsound'}
      aria-pressed={on}
      aria-label={label[lang]}
      title={label[lang]}
      data-nature-sound=""
      onClick={() => toggle()}
    >
      {compact && !on ? (
        <VolumeX aria-hidden="true" />
      ) : (
        <span className="rwaves" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
        </span>
      )}
      {!compact && soundLabel[Number(on)][lang]}
    </button>
  )
}
