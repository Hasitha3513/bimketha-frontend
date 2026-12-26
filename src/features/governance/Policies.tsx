import { useState } from 'react'
import { today, operator, ensure } from '../../shared/storage'
import { EditorForm, useNotice } from '../admin/controls'
import {
  guidance,
  reviseGuidance,
  policies,
  draft,
  modes,
  previewPlan,
  type Plan,
  type Revision,
  reviewPlan,
  terms,
  revisionKey,
  sampleBands,
  parts,
} from './policy'
import { outlets } from '../partners/directory'
import { activeUser } from '../account/profiles'
import { adjustment, agreement, period, members, royaltyBasis, statement, snapshots } from './statements'
import { Statements } from './Statements'
export { royaltyBasis }

// Pending legacy agreements can still be inspected separately from approved terms.
export function Royalty({ outlet, memberView = false }: { outlet: string; memberView?: boolean }) {
  const site = outlets().find((o) => o.id === outlet)
  if (
    memberView &&
    (!site?.active ||
      site.paused ||
      site.owner !== activeUser()?.ref ||
      !members(1).some((u) => u.ref === site.owner))
  )
    return null
  const plan = agreement(outlet, today())
  const pending = memberView
    ? undefined
    : policies().find(
        (p) =>
          p.kind === 'Royalty' &&
          p.status === 'Pending approval' &&
          (!p.member || p.member === site?.owner) &&
          (!p.outlet || p.outlet === outlet),
      )
  const saved = snapshots().filter(
    (s) => s.plan.kind === 'Royalty' && s.subject === outlet && (!memberView || s.owner === site?.owner),
  )
  if (!plan && !pending && !saved.length) return null
  const sample = pending && royaltyBasis(outlet, pending)
  const sales = plan && royaltyBasis(outlet, period(plan, today()))
  return (
    <section>
      {plan && sales !== undefined && (
        <p>
          Demo · {plan.reference} · {plan.id} · {plan.mode} · {plan.start} – {plan.end} ·{' '}
          {plan.period || 'Monthly'} · {plan.value} {['Percent', 'Combined'].includes(plan.mode) ? '%' : ''} ·
          fixed {plan.fixed || 0} · min {plan.minimum || 0} · max {plan.cap || 'none'} ·{' '}
          {plan.bands?.map((b) => b.from + ' @ ' + b.rate + '%').join(', ') ||
            (plan.mode === 'Progressive' ? 'above ' + plan.threshold + ' at ' + plan.upper + '%' : '')}{' '}
          {sales < 0 ? 'Review negative turnover' : sales + ' → ' + statement(plan, outlet, today()).amount} ·
          no posting
        </p>
      )}
      {pending && sample !== undefined && (
        <p>
          Demo · Pending approval · {pending.id} · {pending.start} – {pending.end} ·{' '}
          {sample < 0
            ? 'Review negative turnover'
            : sample + ' → ' + previewPlan(pending, sample, pending.end).amount}{' '}
          · no posting
        </p>
      )}
      {saved.map((s) => (
        <p key={s.id}>
          Demo statement · {s.plan.reference} · {s.start} – {s.end} · {s.base} → {s.amount}
        </p>
      ))}
    </section>
  )
}

const initial = (kind: Plan['kind']): Plan => ({
  kind,
  mode: 'Disabled',
  value: 0,
  threshold: 0,
  upper: 0,
  start: today(),
  end: today(),
  name: kind + ' demo',
  description: '',
  reference: kind + ' sample',
  scope: 'All',
  target: '',
  period: 'Monthly',
  basis: 'Eligible',
})
const targets = (scope: Plan['scope']) =>
  scope === 'Product'
    ? window.BimContent.products.map((p) => p.name[0] + ' ' + p.size)
    : window.BimContent.categories.map((c) => c[0])

export function Policies() {
  const [p, set] = useState(() => initial('Bonus'))
  const [dirty, mark] = useState(false)
  const [source, load] = useState<string>()
  const [key, track] = useState(revisionKey)
  const [next, action] = useState('Preview')
  const [base, amount] = useState('0')
  const [refund, reverse] = useState('0')
  const [summary, show] = useState('')
  const [error, fail] = useState('')
  const instructions = guidance()
  const { run, notice } = useNotice()
  const kind = p.kind,
    tax = kind === 'Tax',
    bonus = kind === 'Bonus'
  const rows = policies().filter((r) => r.kind === kind)
  const change = (v: Partial<Plan>) => {
    if (!dirty) track(revisionKey())
    set({ ...p, ...v })
    mark(true)
    show('')
    fail('')
  }
  function reset(value: Plan, parent?: string) {
    if (dirty && !confirm('Discard unsaved policy changes?')) return
    set(value)
    load(parent)
    track(revisionKey())
    mark(false)
    amount('0')
    reverse('0')
    action('Preview')
    show('')
    fail('')
  }
  const number = (field: 'value' | 'threshold' | 'upper' | 'cap' | 'minimum' | 'fixed', label: string) => (
    <label>
      {label}
      <input
        required
        type="number"
        min="0"
        step={field === 'value' ? '0.01' : '1'}
        value={Number.isNaN(p[field]) ? '' : (p[field] ?? 0)}
        onChange={(e) => change({ [field]: e.target.valueAsNumber })}
      />
    </label>
  )
  function calculate() {
    fail('')
    show('')
    try {
      ensure(p.name?.trim() && p.reference?.trim(), 'Enter a name and reference.')
      ensure(base !== '' && refund !== '', 'Complete the amounts.')
      if (p.member)
        ensure(
          members(bonus ? 0 : 1).some((u) => u.ref === p.member),
          'This member is no longer eligible.',
        )
      if (p.outlet)
        ensure(
          outlets().some((o) => o.active && o.id === p.outlet && (!p.member || p.member === o.owner)),
          'Check the outlet assignment.',
        )
      const x = previewPlan(p, +base, p.end)
      const delta = adjustment(p, +base, +refund)
      const detail = ['Whole amount', 'Progressive'].includes(p.mode)
        ? parts(p, +base)
            .map((b) => b.units + ' × ' + b.rate + '% = ' + b.amount.toFixed(2))
            .join(' + ')
        : p.mode === 'Combined'
          ? (p.fixed || 0) + ' + ' + base + ' × ' + p.value + '%'
          : ['Threshold', 'Monthly target'].includes(p.mode)
            ? 'Target ' + p.threshold + ' · award ' + p.value
            : ['Disabled', 'Royalty-free', 'Exempt', 'Zero rate'].includes(p.mode)
              ? 'No charge or award'
              : p.mode === 'Fixed'
                ? 'Fixed ' + p.value
                : base + ' at ' + p.value + '%'
      let saved = ''
      if (next !== 'Preview') {
        if (next === 'Request approval' && !confirm('Submit a demonstration preview only?')) return
        saved = draft(p, next === 'Request approval', key, source)
        track(revisionKey())
        mark(false)
      }
      show(
        'Basis ' +
          x.base +
          ' · net ' +
          x.net +
          ' · ' +
          kind +
          ' ' +
          x.amount +
          ' · total ' +
          x.total +
          ' | ' +
          p.mode +
          ' · ' +
          detail +
          ' | After refund ' +
          delta.base +
          ' → ' +
          delta.amount +
          ' · change ' +
          delta.change +
          (saved ? ' · Saved ' + saved : ''),
      )
    } catch (e) {
      fail((e as Error).message)
    }
  }
  return (
    <>
      <h2>Commercial previews · no posting</h2>
      <p>
        Fictional LKR values only. Preview uses the period end. A second operator reviews requests. No
        automatic transfers or checkout changes.
      </p>
      <section className="panel" style={{ overflowWrap: 'anywhere' }}>
        <label>
          Policy
          <select value={kind} onChange={(e) => reset(initial(e.target.value as Plan['kind']))}>
            {Object.keys(modes).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            calculate()
          }}
        >
          <div className="form">
            <label>
              Configuration name
              <input
                required
                maxLength={100}
                value={p.name || ''}
                onChange={(e) => change({ name: e.target.value })}
              />
            </label>
            <label>
              {tax ? 'Tax identifier' : bonus ? 'Bonus reference' : 'Agreement reference'}
              <input
                required
                maxLength={80}
                value={p.reference || ''}
                onChange={(e) => change({ reference: e.target.value })}
              />
            </label>
            <label>
              Description
              <input
                maxLength={240}
                value={p.description || ''}
                onChange={(e) => change({ description: e.target.value })}
              />
            </label>
            <label>
              Mode
              <select
                value={p.mode}
                onChange={(e) => {
                  const mode = e.target.value
                  change({
                    mode,
                    bands:
                      mode === 'Whole amount'
                        ? p.bands || sampleBands()
                        : mode === 'Progressive'
                          ? p.bands
                          : undefined,
                    period: !bonus && ['Fixed', 'Combined'].includes(mode) ? 'Monthly' : p.period,
                  })
                }}
              >
                {modes[kind].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            {number('value', 'Value or percentage')}
            {p.mode === 'Combined' && number('fixed', 'Fixed fee LKR')}
            {!tax && (
              <>
                <label>
                  {bonus ? 'Eligible agent' : 'Franchise'}
                  <select
                    value={p.member || ''}
                    onChange={(e) => change({ member: e.target.value, outlet: '' })}
                  >
                    <option value="">All eligible</option>
                    {members(bonus ? 0 : 1).map((u) => (
                      <option key={u.ref} value={u.ref}>
                        {u.name} · {u.ref}
                      </option>
                    ))}
                  </select>
                </label>
                {bonus ? (
                  <label>
                    Sales basis
                    <select
                      value={p.basis}
                      onChange={(e) => change({ basis: e.target.value as Plan['basis'] })}
                    >
                      <option value="Eligible">Eligible delivered sales</option>
                      <option>Order total</option>
                    </select>
                  </label>
                ) : (
                  <>
                    <label>
                      Outlet
                      <select value={p.outlet || ''} onChange={(e) => change({ outlet: e.target.value })}>
                        <option value="">All eligible outlets</option>
                        {outlets()
                          .filter((o) => o.active && (!p.member || o.owner === p.member))
                          .map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.name}
                            </option>
                          ))}
                      </select>
                    </label>
                    <label>
                      Settlement period
                      <select
                        value={p.period}
                        disabled={['Fixed', 'Combined'].includes(p.mode)}
                        onChange={(e) => change({ period: e.target.value as Plan['period'] })}
                      >
                        <option>Monthly</option>
                        <option>Agreement</option>
                      </select>
                    </label>
                  </>
                )}
                {number('minimum', bonus ? 'Minimum sales LKR' : 'Minimum royalty LKR')}
                {number('cap', 'Maximum LKR (0 = uncapped)')}
                {!p.bands &&
                  number('threshold', p.mode === 'Monthly target' ? 'Monthly target LKR' : 'Threshold LKR')}
                {!p.bands && number('upper', 'Upper rate %')}
              </>
            )}
            {tax && (
              <>
                <label>
                  Tax scope
                  <select
                    value={p.scope || 'All'}
                    onChange={(e) => change({ scope: e.target.value as Plan['scope'], target: '' })}
                  >
                    {['All', 'Category', 'Product', 'Invoice'].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                {p.scope === 'Invoice' ? (
                  <label>
                    Invoice reference
                    <input required value={p.target} onChange={(e) => change({ target: e.target.value })} />
                  </label>
                ) : (
                  (p.scope === 'Product' || p.scope === 'Category') && (
                    <label>
                      Assignment
                      <select required value={p.target} onChange={(e) => change({ target: e.target.value })}>
                        <option value="">Select</option>
                        {targets(p.scope).map((t, i) => (
                          <option value={i} key={i}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </label>
                  )
                )}
              </>
            )}
            <label>
              From
              <input
                type="date"
                required
                value={p.start}
                onChange={(e) => change({ start: e.target.value })}
              />
            </label>
            <label>
              Through
              <input type="date" required value={p.end} onChange={(e) => change({ end: e.target.value })} />
            </label>
          </div>
          <p>
            Fixed, threshold and monthly target use an LKR amount. Percent and combined use a rate.
            Progressive splits the basis at each boundary. Whole amount applies one rate to the full basis.
          </p>
          {p.mode === 'Progressive' && (
            <button type="button" onClick={() => change({ bands: p.bands ? undefined : sampleBands() })}>
              {p.bands ? 'Use one threshold' : 'Use editable tiers'}
            </button>
          )}
          {p.bands?.map((b, i) => (
            <div className="form" key={i}>
              {(['from', 'rate'] as const).map((k) => (
                <label key={k}>
                  Tier {i + 1} {k === 'from' ? 'start LKR' : 'rate %'}
                  <input
                    type="number"
                    min="0"
                    required
                    step={k === 'rate' ? '0.01' : '1'}
                    value={Number.isNaN(b[k]) ? '' : b[k]}
                    onChange={(e) =>
                      change({
                        bands: p.bands!.map((x, j) => (i === j ? { ...x, [k]: e.target.valueAsNumber } : x)),
                      })
                    }
                  />
                </label>
              ))}
              {i > 0 && p.bands!.length > 2 && (
                <button type="button" onClick={() => change({ bands: p.bands!.filter((_, j) => i !== j) })}>
                  Remove tier {i + 1}
                </button>
              )}
            </div>
          ))}
          {p.bands && (
            <button
              type="button"
              onClick={() => change({ bands: [...p.bands!, { from: p.bands!.at(-1)!.from + 1, rate: 0 }] })}
            >
              Add tier
            </button>
          )}
          <div className="form">
            <label>
              Sample basis
              <input
                required
                type="number"
                min="0"
                value={base}
                onChange={(e) => {
                  amount(e.target.value)
                  show('')
                }}
              />
            </label>
            <label>
              Sample refund
              <input
                required
                type="number"
                min="0"
                value={refund}
                onChange={(e) => {
                  reverse(e.target.value)
                  show('')
                }}
              />
            </label>
            <label>
              Next
              <select value={next} onChange={(e) => action(e.target.value)}>
                <option>Preview</option>
                <option>Save draft</option>
                <option>Request approval</option>
              </select>
            </label>
            <button className="primary" type="submit">
              Calculate
            </button>
            <button type="button" onClick={() => reset(initial(kind))}>
              Reset
            </button>
          </div>
        </form>
        {error && <p role="alert">{error}</p>}
        <p role="status">{summary}</p>
      </section>
      <h3>Revision history · {operator()}</h3>
      {!rows.length && <p>No revisions saved.</p>}
      {rows.map((r) => (
        <History
          key={r.id}
          row={r}
          edit={() => reset({ ...initial(kind), ...terms(r) }, r.id)}
          refresh={() => {
            if (!dirty) track(revisionKey())
          }}
        />
      ))}
      <Statements kind={kind} />
      {kind === 'Royalty' &&
        outlets().map((o) => (
          <section key={o.id}>
            {o.name}
            <Royalty outlet={o.id} />
          </section>
        ))}
      {notice}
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

function History({ row: r, edit, refresh }: { row: Revision; edit: () => void; refresh: () => void }) {
  const [reason, set] = useState('')
  const { run, notice } = useNotice()
  const update = (status: 'Pending approval' | 'Approved' | 'Rejected') =>
    run(() => {
      reviewPlan(r, status, reason)
      refresh()
    }, status)
  return (
    <details className="panel" style={{ overflowWrap: 'anywhere' }}>
      <summary>
        {r.id} · {r.status} · {r.mode} · {r.start} – {r.end} · {r.name}
      </summary>
      <p>
        Maker {r.by || 'Legacy'} · {r.reviewer} {r.reason} {r.parent && ' · From ' + r.parent}
      </p>
      <p>
        {Object.entries(terms(r))
          .map(([k, v]) =>
            k === 'bands' ? r.bands?.map((b) => b.from + ' @ ' + b.rate + '%').join(', ') : k + ' ' + v,
          )
          .join(' · ')}
      </p>
      <button onClick={edit}>Edit copy</button>
      <button
        onClick={() =>
          run(() => {
            draft(terms(r), false, revisionKey(), r.id)
            refresh()
          }, 'Restored as draft')
        }
      >
        Restore as draft
      </button>
      {r.status === 'Draft' && r.by === operator() && (
        <button onClick={() => update('Pending approval')}>Submit for review</button>
      )}
      {r.status === 'Pending approval' && r.by && r.by !== operator() && (
        <>
          <label>
            Review reason
            <input value={reason} onChange={(e) => set(e.target.value)} />
          </label>
          <button onClick={() => update('Approved')}>Approve demo</button>
          <button onClick={() => update('Rejected')}>Reject demo</button>
        </>
      )}
      {notice}
    </details>
  )
}
