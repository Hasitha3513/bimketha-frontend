import { fragment as panelFields } from '../../shared/markup'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { Fragment } from 'react'

let nav: Root,
  body: Root,
  revision = 0
export function renderInspector(tabs: string[][], current: string, markup: string) {
  nav ??= createRoot(document.getElementById('cNav')!)
  body ??= createRoot(document.getElementById('cFields')!)
  // The preview controller reads the newly mounted inputs immediately after each navigation.
  flushSync(() => {
    nav.render(
      <>
        {tabs.map(([id, label, d]) => (
          <button
            type="button"
            key={id}
            className={id === current ? 'sel' : ''}
            data-act={'tab:' + id}
            aria-current={id === current ? 'page' : undefined}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={d} />
            </svg>
            {label}
          </button>
        ))}
        <a href="admin.html">Back to admin</a>
      </>,
    )
    body.render(<Fragment key={++revision}>{panelFields(markup)}</Fragment>)
  })
}
