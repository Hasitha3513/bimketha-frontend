import { useState } from 'react'
import { type Movement, availableUnits } from '../inventory/stock'
import { money } from '../admin/ui'
import { staff } from '../admin/assignments'
import { EditorForm, choices, useNotice } from '../admin/controls'
import { estimates, submitEstimate, reviewEstimate, evaluateExchange } from './partial'

export function PartialQuote({ receipt }: { receipt: Movement }) {
  const [returns, change] = useState<Record<string, number>>({})
  const [replacements, choose] = useState<Record<string, number>>({})
  const content = window.BimContent
  const describe = (items: Record<string, number>) =>
    Object.entries(items)
      .filter(([, n]) => n > 0)
      .map(([sku, n]) => n + ' × SKU ' + (+sku + 1))
      .join(', ')
  const { notice, run } = useNotice(),
    outlet = receipt.outlet || 'HQ'
  const stock = availableUnits(content, receipt.outlet)
  let quote,
    error = ''
  try {
    quote = evaluateExchange(receipt.outlet || 'HQ', receipt.id, returns, replacements)
  } catch (e) {
    error = (e as Error).message
  }
  return (
    <details className="panel">
      <summary>Partial exchange estimate</summary>
      <p>Policy pending. Compare gross line values only. No stock, tender, points or drawer changes.</p>
      {Object.entries(receipt.units).map(([k, n]) => (
        <label key={k}>
          Return SKU {+k + 1} · sold {-n}
          <input
            type="number"
            min={0}
            max={-n}
            value={returns[k] ?? 0}
            onChange={(e) => change({ ...returns, [k]: +e.target.value })}
          />
        </label>
      ))}
      {content.products.map(
        (p, i) =>
          stock[i] > 0 && (
            <label key={i}>
              Replacement · {p.name[0]} · {money(p.price)}
              <input
                type="number"
                min={0}
                max={stock[i]}
                value={replacements[i] ?? 0}
                onChange={(e) => choose({ ...replacements, [i]: +e.target.value })}
              />
            </label>
          ),
      )}
      <output aria-live="polite">
        {quote
          ? 'Original ' +
            money(quote.original) +
            ' · Replacement ' +
            money(quote.replacement) +
            ' · Gross difference ' +
            money(quote.difference) +
            ' · Refund, discounts and rewards require review.'
          : error}
      </output>
      <button
        type="button"
        onClick={() => {
          change({})
          choose({})
        }}
      >
        Clear estimate
      </button>
      {notice}
      {staff()?.role === 'Outlet manager' && quote && (
        <button
          type="button"
          onClick={() => run(() => submitEstimate(outlet, receipt.id, returns, replacements))}
        >
          Request estimate review
        </button>
      )}
      {estimates(outlet, receipt.id).map((r) => (
        <section key={r.key}>
          <p>
            {r.key} · {r.maker} · {r.decision || 'Pending HQ review'} · {r.reason} · no posting
          </p>
          <p>
            Return {describe(r.returns)} · Replace {describe(r.replacements)} · Gross{' '}
            {money(r.quote.difference)}
          </p>
          {!r.decision && staff() === undefined && (
            <EditorForm
              label="Review estimate only"
              fields={[
                ['decision', 'Decision', choices('Reject', 'Accept estimate')],
                ['reason', 'Review evidence'],
              ]}
              submit={(v) => reviewEstimate(r.key, v.decision, v.reason)}
            />
          )}
        </section>
      ))}
    </details>
  )
}
