import { useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { LockKeyhole, Sprout, X } from 'lucide-react'
import { fragment } from '../../shared/markup'
import { askBim, bimPortrait, greetings, muteGreetings } from './identity'
import { useGreeting } from './useGreeting'
import { WavingHand } from './WavingHand'
import './companion.css'

type Props = { lang: number; membersOnly: boolean; greetings: boolean }

export function BimLauncher({ lang, membersOnly, greetings: enabled }: Props) {
  const label = askBim[lang] || askBim[0]
  const launcher = useRef<HTMLButtonElement>(null)
  const { index, bubble, hide, mute } = useGreeting(enabled)
  useLayoutEffect(() => {
    const hint = bubble.current
    if (!hint || !document.querySelector('#header.pinned')) return
    // Measure the final box, independent of its entrance animation. Leave product actions usable.
    const anchor = hint.parentElement!.getBoundingClientRect()
    const left = anchor.left + hint.offsetLeft
    const top = anchor.top + hint.offsetTop
    let lift = 0
    for (const control of document.querySelectorAll('#products .product > .row, #flashSales .fsBuy')) {
      const box = control.getBoundingClientRect()
      if (box.right <= left || box.left >= left + hint.offsetWidth || box.bottom <= top) continue
      lift = Math.max(lift, top + hint.offsetHeight - box.top + 12)
    }
    hint.style.translate = lift > 0 && top - lift > 86 ? '0 -' + lift + 'px' : ''
  }, [index, lang, bubble])
  function dismiss() {
    launcher.current?.focus({ preventScroll: true })
    mute()
  }
  // Keep fixed positioning independent of the sticky header's backdrop filter.
  return createPortal(
    <div
      className="bimCompanion"
      onKeyDown={e => {
        if (index !== null && e.key === 'Escape') dismiss()
      }}
    >
      <button
        type="button"
        ref={launcher}
        className="bimLauncher"
        data-shop-click="Club.open('assistant')"
        aria-label={label}
        aria-haspopup="dialog"
        onClick={hide}
      >
        {index === null && (
          <span className="bimHint" aria-hidden="true">
            {membersOnly && <LockKeyhole className="guestOnly" />}
            {label}
          </span>
        )}
        <span className="bim-ai-wrapper" aria-hidden="true">
          <span className="glow-ring" />
          <span className="ambient-halo" />
          {fragment(bimPortrait)}
          {index !== null && <WavingHand />}
          <span className="status-dot" />
        </span>
      </button>
      {index !== null && (
        <div ref={bubble} className="bimGreeting">
          <button
            type="button"
            className="bimSay"
            aria-haspopup="dialog"
            onClick={() => launcher.current?.click()}
          >
            <span><Sprout aria-hidden="true" />BIM AI</span>
            {greetings[index][lang]}
          </button>
          <button type="button" className="bimMute" onClick={dismiss} aria-label={muteGreetings[lang]}>
            <X aria-hidden="true" />
          </button>
        </div>
      )}
    </div>,
    document.body,
  )
}
