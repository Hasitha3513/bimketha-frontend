import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Check, Clock3, Sun, Moon } from 'lucide-react'
import { appearance, chooseTheme, isNight, subscribeTheme } from './appearance'
import { modes } from './clock'
import './appearance.css'

const labels = {
  heading: ['Appearance', 'පෙනුම', 'தோற்றம்'],
  auto: ['Auto', 'ස්වයංක්‍රීය', 'தானியங்கி'],
  light: ['Light', 'ආලෝක', 'ஒளி'],
  dark: ['Dark', 'අඳුරු', 'இருள்'],
  clock: ['Your device time', 'ඔබේ උපාංගයේ වේලාව', 'உங்கள் சாதன நேரம்'],
  hours: [
    'Light from 6 am to 6 pm. Dark at night.',
    'උදේ 6 සිට සවස 6 දක්වා ආලෝක මාදිලිය. රාත්‍රියේ අඳුරු මාදිලිය.',
    'காலை 6 முதல் மாலை 6 வரை ஒளி முறை. இரவில் இருள் முறை.',
  ],
}
export function ThemePicker({ lang }: { lang: number }) {
  const [open, show] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const mode = useSyncExternalStore(subscribeTheme, appearance)
  const night = useSyncExternalStore(subscribeTheme, isNight)
  const text = (key: keyof typeof labels) => labels[key][lang] || labels[key][0]
  const selected = text(mode) + (mode === 'auto' ? ' · ' + text(night ? 'dark' : 'light') : '')
  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    const outside = (event: Event) => {
      if (!host.current?.contains(event.target as Node)) show(false)
    }
    for (const event of ['pointerdown', 'focusin'])
      document.addEventListener(event, outside, { signal: controller.signal })
    document.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') {
          show(false)
          trigger.current?.focus()
        }
      },
      { signal: controller.signal },
    )
    return () => controller.abort()
  }, [open])
  return (
    <div className="bkAppearance" ref={host}>
      <button
        ref={trigger}
        type="button"
        className="shopTheme"
        aria-label={text('heading') + ' · ' + selected}
        title={text('heading') + ' · ' + selected}
        aria-expanded={open}
        aria-controls="bkAppearanceOptions"
        onClick={() => show(!open)}
      >
        {night ? <Moon /> : <Sun />}
        {mode === 'auto' && (
          <i aria-hidden="true">
            <Clock3 />
          </i>
        )}
      </button>
      {open && (
        <div id="bkAppearanceOptions" role="group" aria-label={text('heading')}>
          <div className="bkAppearanceHeading">
            <strong>{text('heading')}</strong>
            <small>{text('clock')}</small>
          </div>
          <div className="bkAppearanceChoices">
            {modes.map((key) => {
              const Icon = key === 'auto' ? Clock3 : key === 'light' ? Sun : Moon
              return (
                <button
                  type="button"
                  key={key}
                  data-appearance-choice={key}
                  aria-pressed={key === mode}
                  onClick={() => {
                    chooseTheme(key)
                    show(false)
                    trigger.current?.focus()
                  }}
                >
                  <Icon />
                  {text(key)}
                  {key === mode && <Check className="bkSelected" />}
                </button>
              )
            })}
          </div>
          <p>{text('hours')}</p>
        </div>
      )}
    </div>
  )
}
