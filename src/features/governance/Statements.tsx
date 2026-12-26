import { useState } from 'react'
import { today } from '../../shared/storage'
import { useNotice } from '../admin/controls'
import { outlets } from '../partners/directory'
import { policies, previewPlan, type Plan } from './policy'
import { adjustment, agreement, agentPlan, freeze, members, snapshots, statement, taxes } from './statements'

export function Statements({ kind }: { kind: Plan['kind'] }) {
  const [date, setDate] = useState(today)
  const [invoice, reference] = useState('')
  const [sku, select] = useState('0')
  const [basis, set] = useState('0')
  const [refund, change] = useState('0')
  const { run, notice } = useNotice()
  const products = window.BimContent.products
  const context = { invoice: invoice.trim(), sku, category: String(products[+sku]?.cat) }
  const tax = kind === 'Tax'
  const plans = policies().filter(
    (r) => r.status === 'Approved' && r.kind === kind && r.start <= date && r.end >= date,
  )
  const matches = tax && date ? taxes(context, date) : []
  const subjects = tax
    ? [{ id: context.invoice, name: 'Invoice ' + context.invoice }]
    : kind === 'Royalty'
      ? outlets().filter((x) => x.active && !x.paused)
      : members(0).map((x) => ({ name: x.name, id: x.ref }))
  return (
    <section className="panel" style={{ overflowWrap: 'anywhere' }}>
      <h3>Approved demo · {tax ? 'Invoice preview' : 'Statement preview'}</h3>
      <p>
        No financial posting. {tax ? 'Invoice → Product → Category → All.' : 'Most specific assignment wins.'}{' '}
        Latest approval wins ties. Frozen copies retain their original terms.
      </p>
      <div className="form">
        <label>
          Calculation date
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        {tax && (
          <>
            <label>
              Demo invoice
              <input value={invoice} onChange={(e) => reference(e.target.value)} />
            </label>
            <label>
              Invoice product
              <select value={sku} onChange={(e) => select(e.target.value)}>
                {products.map((p, i) => (
                  <option key={i} value={i}>
                    {p.name[0]} · {p.size}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Invoice basis
              <input type="number" min="0" value={basis} onChange={(e) => set(e.target.value)} />
            </label>
          </>
        )}
        <label>
          Adjustment refund
          <input type="number" min="0" value={refund} onChange={(e) => change(e.target.value)} />
        </label>
      </div>
      {matches.length > 1 && (
        <p role="alert">
          Conflicting scopes · using {matches[0].id} before{' '}
          {matches
            .slice(1)
            .map((x) => x.id)
            .join(', ')}
        </p>
      )}
      {!plans.length && <p>No approved revision for this date.</p>}
      {!subjects.length && <p>No eligible members.</p>}
      {subjects.map((s) => {
        const p = tax ? matches[0] : kind === 'Royalty' ? agreement(s.id, date) : agentPlan(s.id, date)
        if (!p) return <p key={s.id}>{s.name} · No matching approved plan</p>
        if (tax && (!s.id || !basis)) return <p key={s.id}>Enter the invoice reference and amount.</p>
        try {
          const x = tax
            ? { ...previewPlan(p, +basis, date), start: date, end: date }
            : statement(p, s.id, date)
          const delta = adjustment(p, x.base, +refund)
          return (
            <section key={s.id}>
              <strong>
                {s.name} · {p.reference} · {p.mode} · {p.id}
              </strong>
              <p>
                {x.start} – {x.end} · Basis {x.base} · net {x.net} · {kind} {x.amount} · total {x.total}
              </p>
              <p>
                After refund {delta.base} → {delta.amount} · change {delta.change}
              </p>
              <button
                onClick={() =>
                  run(() => freeze(p, date, s.id, x.base, tax ? context : undefined), 'Saved local snapshot')
                }
              >
                Save snapshot · {s.name}
              </button>
            </section>
          )
        } catch (e) {
          return (
            <p key={s.id} role="alert">
              {s.name} · {(e as Error).message}
            </p>
          )
        }
      })}
      {notice}
      <h3>Historical snapshots</h3>
      {snapshots()
        .filter((x) => x.plan.kind === kind)
        .map((x) => (
          <details key={x.id}>
            <summary>
              {x.subject} · {x.start} – {x.end} · {x.plan.reference} · {x.amount}
            </summary>
            <p>
              {x.context &&
                'SKU ' + (+x.context.sku + 1) + ' · Category ' + (+x.context.category + 1) + ' · '}
              {x.plan.id} · {x.plan.mode} · {x.plan.value} · basis {x.base} · net {x.net} · total {x.total}
            </p>
            {+refund >= 0 && +refund <= x.base && (
              <p>Adjustment using saved terms · {adjustment(x.plan, x.base, +refund).change}</p>
            )}
          </details>
        ))}
    </section>
  )
}
