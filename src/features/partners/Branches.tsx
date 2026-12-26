import { localTime } from '../operations/settings'
import { useState } from 'react'
import { outlets } from './network'
import { attendance, branchSummary, correct, rates, reviewRate, proposeRate } from './contracts'
import { branchOpen } from '../operations/corrections'
import { identity } from '../operations/authority'
import { staff } from '../admin/assignments'
import { choices, EditorForm, skuOptions, useNotice } from '../admin/controls'
import { today } from '../../shared/storage'
import { approved } from '../orders/fulfillment'
import { customers } from '../account/profiles'
export function Branches() {
  const a = staff(),
    sites = outlets().filter((o) => branchOpen(o.id) && (!a || a.outlet === o.id))
  const [id, select] = useState(sites[0]?.id || '')
  const [period, set] = useState([today(), today()])
  const site = sites.find((o) => o.id === id),
    s = site && branchSummary(id, period[0], period[1])
  const { notice, run } = useNotice()
  return (
    <>
      {!a && (
        <EditorForm
          title="Dated rate proposal"
          fields={[
            ['kind', 'Price list', choices('Retail', 'Supply', 'Trade')],
            [
              'party',
              'Outlet or wholesale customer',
              [
                ...sites.map((o) => [o.id, o.name] as [string, string]),
                ...customers()
                  .filter((u) => approved(u, 2))
                  .map((u) => [u.ref, u.ref + ' · Trade'] as [string, string]),
              ],
            ],
            ['sku', 'Product', skuOptions()],
            ['price', 'Unit price', 'count'],
            ['min', 'Minimum · retail 1, trade 10 or more', 'count', 1],
            ['from', 'Start', 'date', today()],
            ['until', 'End', 'date', today()],
          ]}
          label="Propose price"
          submit={(v) => proposeRate(v.kind, v.party, +v.sku, +v.price, +v.min, v.from, v.until)}
        />
      )}
      {notice}
      {rates()
        .filter((r) => !a || r.party === a.outlet)
        .map((r) => (
          <p key={r.id}>
            {r.party} · {r.kind} · SKU {r.sku + 1} · {r.price} × {r.min}+ · {r.from} – {r.until} · {r.state}
            {!a &&
              r.state === 'Pending' &&
              r.maker !== identity() &&
              [true, false].map((ok) => (
                <button key={String(ok)} onClick={() => run(() => reviewRate(r.id, ok))}>
                  {ok ? 'Approve price' : 'Reject price'}
                </button>
              ))}
          </p>
        ))}
      <h2>Outlet activity</h2>
      {!sites.length ? (
        <p>No active locations.</p>
      ) : (
        <label>
          Branch
          <select value={id} onChange={(e) => select(e.target.value)}>
            {sites.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {s && (
        <>
          <EditorForm
            fields={[
              ['from', 'From', 'date', period[0]],
              ['until', 'Through', 'date', period[1]],
            ]}
            label="Review period"
            submit={(v) => {
              branchSummary(id, v.from, v.until)
              set([v.from, v.until])
            }}
          />
          <h3>Net sales Rs. {s.net}</h3>
          {s.rows.map((r) => (
            <p key={r.id}>
              {r.id} · {r.customer || 'Guest'} · {localTime(r.at)} · {r.sale} ·{' '}
              {r.reversed ? 'Reversal' : 'Sale'}
            </p>
          ))}
          <p>
            Local demand suggestion ·{' '}
            {s.review.length
              ? 'Compare recent net units with available stock'
              : 'No items with period demand above stock'}
          </p>
          {s.review.map((r) => (
            <p key={r.sku}>
              SKU {r.sku + 1} · sold {r.sold} · remaining {r.left}
            </p>
          ))}
          <h3>Attendance from shifts</h3>
          {attendance(id).map((r) => (
            <details key={r.id}>
              <summary>
                {r.cashier} · {localTime(r.start)} ·{' '}
                {r.end
                  ? (r.corrections[0]?.minutes ?? Math.round((r.end - r.start) / 60000)) + ' min'
                  : 'Open'}
              </summary>
              {r.corrections.map((c, i) => (
                <p key={i}>
                  {c.by} · {c.minutes} · {c.reason}
                </p>
              ))}
              {r.end && (
                <EditorForm
                  fields={[
                    ['minutes', 'Correct minutes', 'zero'],
                    ['reason', 'Reason'],
                  ]}
                  submit={(v) => correct(id, r.id, +v.minutes, v.reason)}
                />
              )}
            </details>
          ))}
        </>
      )}
    </>
  )
}
