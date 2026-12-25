import { useState } from 'react'
import { today } from '../../shared/storage'
import { choices, EditorForm, useNotice } from '../admin/controls'
import { guidance, reviseGuidance, policies, draft, modes, previewPlan, type Plan } from './policy'
import { leaders } from '../partners/agent'
import { journal } from '../inventory/stock'
import { outlets } from '../partners/network'
export function royaltyBasis(outlet: string, p: Plan) {
  return journal()
    .filter((m) => {
      const day = new Date(m.at + 19800000).toISOString().slice(0, 10)
      return m.outlet === outlet && m.sale && day >= p.start && day <= p.end
    })
    .reduce((n, m) => n + m.sale!, 0)
}
export function Royalty({ outlet }: { outlet: string }) {
  const plan = policies().find((p) => p.kind === 'Royalty' && p.status === 'Pending approval')
  if (!plan) return null
  const sales = royaltyBasis(outlet, plan)
  return (
    <p>
      Demo · {plan.id} · {plan.start} – {plan.end} · {sales} →{' '}
      {sales < 0 ? 'Review negative turnover' : previewPlan(plan, sales, plan.end).amount} · no posting
    </p>
  )
}
export function Policies() {
  const [kind, set] = useState<Plan['kind']>('Bonus'),
    [revision, load] = useState('')
  const [summary, show] = useState('')
  const r = policies().find((p) => p.id === revision)
  const instructions = guidance()
  const { notice, run } = useNotice()
  return (
    <>
      <h2>Commercial previews · no posting</h2>
      <p>
        Sample inputs only. Fixed and threshold values are LKR. Progressive rates apply below and above the
        threshold separately. Preview uses the selected period end. Restoring creates a new draft. Pending
        revisions carry no authority.
      </p>
      <label>
        Policy
        <select
          value={kind}
          onChange={(e) => {
            load('')
            show('')
            set(e.target.value as Plan['kind'])
          }}
        >
          {Object.keys(modes).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </label>
      <EditorForm
        key={kind + revision}
        fields={[
          ['mode', 'Mode', choices(...modes[kind]), r?.mode],
          ['value', 'Value or percentage', 'zero', r?.value ?? 0],
          ['threshold', 'Threshold LKR', 'zero', r?.threshold ?? 0],
          ['upper', 'Upper rate %', 'zero', r?.upper ?? 0],
          ['from', 'From', 'date', r?.start || today()],
          ['end', 'Through', 'date', r?.end || today()],
          ['amount', 'Sample basis', 'zero', 0],
          ['action', 'Next', choices('Preview', 'Save draft', 'Request approval')],
        ]}
        label="Calculate"
        submit={(v) => {
          const plan = {
            kind,
            mode: v.mode,
            start: v.from,
            end: v.end,
            value: +v.value,
            threshold: +v.threshold,
            upper: +v.upper,
          }
          const x = previewPlan(plan, +v.amount, plan.end)
          if (v.action === 'Request approval' && !confirm('Submit a demonstration preview only?'))
            return 'Cancelled'
          if (v.action !== 'Preview') draft(plan, v.action === 'Request approval')
          show('Basis ' + x.base + ' · net ' + x.net + ' · ' + kind + ' ' + x.amount + ' · total ' + x.total)
          return 'Calculated'
        }}
      />
      <p role="status">{summary}</p>
      {notice}
      {policies()
        .filter((x) => x.kind === kind)
        .map((p) => (
          <details className="panel" key={p.id}>
            <summary>
              {p.id} · {p.status} · {p.mode} · {p.start} – {p.end}
            </summary>
            <p>
              Value {p.value} · threshold {p.threshold} · upper {p.upper}%
            </p>
            <button onClick={() => load(p.id)}>Edit copy</button>
            <button onClick={() => run(() => draft(p), 'Restored as draft')}>Restore as draft</button>
            {kind === 'Bonus' &&
              leaders(p.start, p.end).map((x) => (
                <p key={x.agent}>
                  {x.agent} · {x.sales} → {previewPlan(p, x.sales, p.end).amount}
                </p>
              ))}
          </details>
        ))}
      {kind === 'Royalty' &&
        outlets().map((o) => (
          <section key={o.id}>
            {o.name}
            <Royalty outlet={o.id} />
          </section>
        ))}
      <details>
        <summary>Delivery and refund guidance · unpublished</summary>
        <EditorForm
          key={instructions[0]?.id || 'new'}
          fields={[
            ['delivery', 'Delivery guidance', 'text', instructions[0]?.delivery],
            ['refund', 'Refund guidance', 'text', instructions[0]?.refund],
          ]}
          label="Save guidance draft"
          submit={(v) => reviseGuidance(instructions[0]?.id || '', v.delivery, v.refund)}
        />
        {instructions.map((row) => (
          <p key={row.id}>
            {row.id} · {row.delivery} · {row.refund}
          </p>
        ))}
      </details>
    </>
  )
}
