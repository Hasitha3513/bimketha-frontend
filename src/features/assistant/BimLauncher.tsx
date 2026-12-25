import { createPortal } from 'react-dom'
import { LockKeyhole } from 'lucide-react'
import { fragment } from '../../shared/markup'
import { askBim, bimPortrait } from './identity'
import './companion.css'

type Props = { lang: number; membersOnly: boolean }

export function BimLauncher({ lang, membersOnly }: Props) {
  const label = askBim[lang] || askBim[0]
  // Keep fixed positioning independent of the sticky header's backdrop filter.
  return createPortal(
    <button
      type="button"
      className="bimLauncher"
      data-shop-click="Club.open('assistant')"
      aria-label={label}
      aria-haspopup="dialog"
    >
      <span className="bimHint" aria-hidden="true">
        {membersOnly && <LockKeyhole className="guestOnly" />}
        {label}
      </span>
      <span className="bim-ai-wrapper" aria-hidden="true">
        <span className="glow-ring" />
        <span className="ambient-halo" />
        {fragment(bimPortrait)}
        <span className="status-dot" />
      </span>
    </button>,
    document.body,
  )
}
