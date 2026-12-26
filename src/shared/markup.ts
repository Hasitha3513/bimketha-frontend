import { createElement, type ReactNode } from 'react'
// Only internal view builders supply markup. Their dynamic strings are HTML-escaped.

const names: Record<string, string> = {
  class: 'className',
  autoplay: 'autoPlay',
  playsinline: 'playsInline',
  inputmode: 'inputMode',
  enterkeyhint: 'enterKeyHint',
  crossorigin: 'crossOrigin',
  fetchpriority: 'fetchPriority',
  'stroke-width': 'strokeWidth',
  'shape-rendering': 'shapeRendering',
  'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin',
  'fill-rule': 'fillRule',
  'clip-rule': 'clipRule',
  'stroke-dasharray': 'strokeDasharray',
  'stroke-dashoffset': 'strokeDashoffset',
  'fill-opacity': 'fillOpacity',
  'stroke-opacity': 'strokeOpacity',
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
const empty = new Set(['area', 'track', 'col', 'img', 'input', 'hr', 'br', 'source', 'wbr'])
function field(node: ChildNode, key: number): ReactNode {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent
  if (!(node instanceof Element) || ['script', 'iframe', 'object', 'embed'].includes(node.localName))
    return null
  const attrs: Record<string, unknown> = { key }
  for (const { name, value } of node.attributes) {
    if (/^on/i.test(name) || name === 'selected') continue
    if (['href','src','xlink:href','action','formaction'].includes(name) &&
      /^(?:javascript:|vbscript:|data:text\/html)/i.test(value.replace(/[\x00-\x20]/g,''))) continue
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
        'autoplay',
        'muted',
        'loop',
        'playsinline',
        'inert',
        'controls',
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
export function fragment(markup: string) {
  const fragment = document.createElement('template')
  fragment.innerHTML = markup
  return Array.from(fragment.content.childNodes, field)
}
