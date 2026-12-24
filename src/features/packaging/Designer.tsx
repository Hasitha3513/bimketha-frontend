import { useState, useMemo } from 'react'
import { read } from '../../shared/storage'
import { useNotice } from '../admin/controls'
import { Grid, money } from '../admin/ui'
import { jobs, requestPrint, printable, lookupBatch, type Design } from './labels'
declare global {
  interface Window {
    QREncoder: new (
      v: number,
      level: number,
    ) => {
      addData: (text: string) => void
      make: () => void
      getModuleCount: () => number
      isDark: (y: number, x: number) => boolean
    }
  }
}
export function Code({ url }: { url: string }) {
  const qr = useMemo(() => {
    const q = new window.QREncoder(-1, 0)
    q.addData(url)
    q.make()
    const n = q.getModuleCount()
    let path = ''
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) if (q.isDark(y, x)) path += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z'
    return { path, box: '0 0 ' + (n + 8) + ' ' + (n + 8) }
  }, [url])
  return (
    <svg
      aria-label="QR"
      role="img"
      viewBox={qr.box}
      style={{ background: 'white', width: '24mm', maxWidth: '100%' }}
      shapeRendering="crispEdges"
    >
      <path fill="black" d={qr.path} />
    </svg>
  )
}
export function Designer() {
  const [design, update] = useState<Design>(() =>
      read('labelDesign', { width: 70, heading: 'BIM KETHA', price: true, accent: '#144b38' }),
    ),
    [selected, pick] = useState(''),
    [count, copies] = useState(1),
    [reason, set] = useState('')
  const lots = printable(),
    { notice, run } = useNotice()
  const key = (x: (typeof lots)[number]) => JSON.stringify([x.sku, x.code, x.batchId])
  const lot = lots.find((x) => key(x) === selected) || lots[0],
    product = lot && window.BimContent.products[lot.sku]
  const url = lot
    ? location.origin + '/?' + new URLSearchParams({ discover: 'passport', batch: lot.code })
    : ''
  const batch = lot && lookupBatch(lot.code)
  return (
    <>
      <section className="panel">
        <h2>Label designer</h2>
        {lot ? (
          <>
            <div className="form">
              <label>
                Available lot
                <select
                  value={key(lot)}
                  onChange={(e) => {
                    pick(e.target.value)
                    set('')
                    copies(1)
                  }}
                >
                  {lots.map((x) => (
                    <option key={key(x)} value={key(x)}>
                      {x.code} · {window.BimContent.products[x.sku].name[0]} · {x.quantity} packs
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Label heading
                <input
                  maxLength={50}
                  value={design.heading}
                  onChange={(e) => update({ ...design, heading: e.target.value })}
                />
              </label>
              <label>
                Label width
                <select
                  value={design.width}
                  onChange={(e) => update({ ...design, width: +e.target.value })}
                >
                  {[50, 70, 100].map((n) => (
                    <option key={n} value={n}>
                      {n} mm
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Ink
                <input
                  type="color"
                  value={design.accent}
                  onChange={(e) => update({ ...design, accent: e.target.value })}
                />
              </label>
              <label>
                Copies
                <input
                  type="number"
                  min={1}
                  max={Math.min(lot.quantity, 100)}
                  value={count}
                  onChange={(e) => copies(+e.target.value)}
                />
              </label>
              <label>
                Reprint reason
                <input value={reason} maxLength={160} onChange={(e) => set(e.target.value)} />
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={design.price}
                  onChange={(e) => update({ ...design, price: e.target.checked })}
                />{' '}
                Show price
              </label>
            </div>
            <div className="labelSheet">
              {Array.from({ length: Math.min(100, Math.max(1, count)) }, (_, i) => (
                <article
                  className="packLabel"
                  key={i}
                  style={{ width: design.width + 'mm', borderColor: design.accent }}
                >
                  <b style={{ color: design.accent }}>{design.heading}</b>
                  <strong>{product.name[0]}</strong>
                  <span>
                    {batch ? batch.size + ' g' : product.size} {design.price && money(product.price)}
                  </span>
                  <Code url={url} />
                  <span>
                    SKU-{lot.sku + 1} · {lot.code}
                  </span>
                  {lot.expiry && <span>Best before {lot.expiry}</span>}
                </article>
              ))}
            </div>
            <div className="actions">
              <button
                className="primary"
                onClick={() =>
                  run(() => {
                    requestPrint(lot.sku, lot.code, count, design, reason)
                    set('')
                    window.print()
                  }, 'Print dialog requested')
                }
              >
                Print labels
              </button>
              <a target="_blank" rel="noopener" href={url}>
                Preview passport
              </a>
            </div>
            {notice}
          </>
        ) : (
          <p>No eligible lots. Check stock and expiry.</p>
        )}
      </section>
      <h2>Label requests</h2>
      <p>A request records the print dialog. Check the printer for completed copies.</p>
      <Grid head={['Lot', 'Copies', 'Operator', 'Requested', 'Reason', 'Layout']}>
        {jobs().map((j) => (
          <tr key={j.id}>
            <td>{j.code}</td>
            <td>{j.copies}</td>
            <td>{j.operator}</td>
            <td>{new Date(j.at).toLocaleString()}</td>
            <td>{j.reason}</td>
            <td>
              <button
                onClick={() => {
                  update(j.design)
                  const entry = lots.find((x) => x.sku === j.sku && x.code === j.code)
                  if (entry) pick(key(entry))
                }}
              >
                Reuse design
              </button>
            </td>
          </tr>
        ))}
      </Grid>
    </>
  )
}
