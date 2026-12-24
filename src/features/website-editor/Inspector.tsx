import { createElement, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { Fragment } from 'react'

// Only internal panel builders supply markup. Their dynamic strings are HTML-escaped.

const names: Record<string, string> = {
  class: 'className',
  for: 'htmlFor',
  maxlength: 'maxLength',
  readonly: 'readOnly',
  tabindex: 'tabIndex',
  autofocus: 'autoFocus',
  autocomplete: 'autoComplete',
  minlength: 'minLength',
  colspan: 'colSpan',
  srcset: 'srcSet',
  checked: 'defaultChecked',
}
const empty = new Set(['img', 'input', 'hr', 'br', 'source', 'wbr'])
function field(node: ChildNode, key: number): ReactNode {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent
  if (!(node instanceof Element) || ['script', 'iframe', 'object', 'embed'].includes(node.localName))
    return null
  const attrs: Record<string, unknown> = { key }
  for (const { name, value } of node.attributes) {
    if (/^on/i.test(name) || name === 'selected') continue
    if (name === 'style') {
      const style = (node as HTMLElement).style
      attrs.style = Object.fromEntries(
        Array.from(style, (k) => [
          k.startsWith('--') ? k : k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()),
          style.getPropertyValue(k),
        ]),
      )
    } else if (name === 'value' && node.localName !== 'option' && node.localName !== 'button')
      attrs.defaultValue = value
    else
      attrs[names[name] || name] = [
        'checked',
        'required',
        'hidden',
        'disabled',
        'readonly',
        'multiple',
        'open',
        'autofocus',
      ].includes(name)
        ? true
        : value
  }
  const tag = node.localName
  if (tag === 'select') attrs.defaultValue = (node as HTMLSelectElement).value
  if (tag === 'textarea') attrs.defaultValue = node.textContent
  if (empty.has(tag) || tag === 'textarea') return createElement(tag, attrs)
  return createElement(tag, attrs, Array.from(node.childNodes, field))
}
function panelFields(markup: string) {
  const fragment = document.createElement('template')
  fragment.innerHTML = markup
  return Array.from(fragment.content.childNodes, field)
}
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
