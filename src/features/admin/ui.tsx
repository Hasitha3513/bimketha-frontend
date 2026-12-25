import { shopImage } from '../../shared/brand'
import { useState, type ReactNode } from 'react'
import { Download, Search } from 'lucide-react'
import { media } from '../../shared/media'
export const money = (amount: number) => 'Rs. ' + amount.toLocaleString('en-US')
export const photo = (src: string) => (src.startsWith('/bk-image/') ? media(src.slice(10)) : shopImage(src))
export function Grid({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="table">
      <table>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}
export function Empty({ text = 'No records yet.' }: { text?: string }) {
  return <p className="empty">{text}</p>
}
export function Metrics({ values }: { values: [string, string | number][] }) {
  return (
    <div className="metrics">
      {values.map(([name, value]) => (
        <div key={name}>
          <span>{name}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  )
}
export function useSearch(label: string) {
  const [query, update] = useState(() => new URLSearchParams(location.hash.split('?')[1]).get('q') || '')
  const input = (
    <label className="search">
      <Search size={17} />
      <input
        type="search"
        value={query}
        aria-label={label}
        placeholder={label}
        onChange={(e) => update(e.target.value)}
      />
    </label>
  )
  return { input, matches: (s: string) => s.toLowerCase().includes(query.trim().toLowerCase()) }
}
export function Export({ name, rows }: { name: string; rows: unknown[][] }) {
  function download() {
    const csv = rows
      .map((row) =>
        row
          .map((value) => {
            let s = String(value ?? '')
            if (/^\s*[=+@-]/.test(s)) s = "'" + s
            return '"' + s.replaceAll('"', '""') + '"'
          })
          .join(','),
      )
      .join('\r\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
    a.download = 'BimKetha-' + name.replace(/[^\w]+/g, '-') + '.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }
  return (
    <button onClick={download}>
      <Download size={16} />
      Export CSV
    </button>
  )
}
