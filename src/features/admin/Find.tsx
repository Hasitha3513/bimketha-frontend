import { useEffect, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { directory } from '../records/directory'
import { allOrders } from '../orders/fulfillment'
import { customers } from '../account/profiles'
import { read } from '../../shared/storage'
export type Destination = { label: string; href: string; detail: string }
export function results(s: string, links: Destination[]) {
  const term = s.trim().toLowerCase(),
    favorite = read<string[]>('favorites', [])
  const quick = directory.map((m) => ({
    label: m.title,
    detail: m.id + ' · ' + m.group,
    href: '#records?module=' + m.id,
    pin: favorite.includes(m.id),
  }))
  if (!term) return [...quick.filter((x) => x.pin), ...links]
  const search = (screen: string, s: string) => '#' + screen + '?q=' + encodeURIComponent(s)
  const all = [
    ...links,
    ...allOrders().map(({ order: o, user }) => ({
      label: o.id,
      detail: 'Order · ' + user.name,
      href: search('orders', o.id),
    })),
    ...customers().map((u) => ({
      label: u.name,
      detail: 'Account · ' + u.ref,
      href: search('customers', u.ref),
    })),
    ...window.BimContent.products.map((p, i) => ({
      label: p.name[0],
      detail: 'Inventory · SKU ' + (i + 1),
      href: search('inventory', p.name[0]),
    })),
    ...quick,
  ]
  return all.filter((x) => (x.label + ' ' + x.detail).toLowerCase().includes(term))
}
export function Find({ links }: { links: Destination[] }) {
  const box = useRef<HTMLDialogElement>(null),
    input = useRef<HTMLInputElement>(null)
  const [q, set] = useState(''),
    [active, toggle] = useState(false)
  const list = active ? results(q, links) : []
  function show() {
    set('')
    toggle(true)
    if (!box.current?.open) box.current?.showModal()
    input.current?.focus()
  }
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        show()
      }
    }
    document.addEventListener('keydown', keys)
    return () => document.removeEventListener('keydown', keys)
  }, [])
  return (
    <>
      <button aria-label="Find pages and records" aria-keyshortcuts="Control+k Meta+k" onClick={show}>
        <Search size={16} /> Find
      </button>
      <dialog className="finder" ref={box} aria-label="Search administration" onClose={() => toggle(false)}>
        <div className="tools">
          <input
            type="search"
            aria-label="Find a page, order, member or product"
            ref={input}
            value={q}
            onChange={(e) => set(e.target.value)}
            placeholder="Search pages, orders, members or products"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && list.length) {
                e.preventDefault()
                box.current?.querySelector('a')?.click()
              }
            }}
          />
          <button onClick={() => box.current?.close()}>Close</button>
        </div>
        <small role="status">
          {q
            ? list.length + (list.length === 1 ? ' match' : ' matches')
            : 'Pinned pages & shortcuts · Ctrl K'}
        </small>
        {list.map((item) => (
          <a key={item.href + item.detail} href={item.href} onClick={() => box.current?.close()}>
            {item.label}
            <small>{item.detail}</small>
          </a>
        ))}
      </dialog>
    </>
  )
}
