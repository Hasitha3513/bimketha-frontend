import { useState } from 'react'
import {
  aging,
  issue,
  allocatePayment,
  buyAsset,
  depreciate,
  assetReport,
  periodReport,
  setBudget,
  budgets,
  matchBank,
  bankLinks,
} from './operations'
import { Grid, Metrics, money, Export } from '../admin/ui'
import { EditorForm, Tabs, choices, useNotice } from '../admin/controls'
import { today } from '../../shared/storage'
import { book, trial } from './books'
export function FinanceDesk() {
  const docs = aging(),
    assets = assetReport(),
    { run, notice } = useNotice()
  const [input, set] = useState(''),
    [period, choose] = useState(today().slice(0, 7)),
    [centre, select] = useState('')
  const t = periodReport(period, centre)
  const due = (type: string) =>
    docs.filter((x) => x.state === 'Approved' && x.type === type).reduce((n, d) => n + d.open, 0)
  const codes = [
    ...new Set([
      'General',
      ...budgets().map((x) => x.centre),
      ...docs.map((x) => x.centre),
      ...assets.map((x) => x.centre),
    ]),
  ]
  const tax = trial(book()).list.filter((x) => ['Taxes due', 'Recoverable tax'].includes(x.name))
  return (
    <>
      <p className="muted">
        Use sample amounts in whole LKR. Review new postings in Journal review as a different operator.
        Enter the tax rate for each document.
      </p>
      <Tabs
        items={{
          'Invoices & aging': (
            <>
              <Metrics
                values={[
                  ['Invoices due', money(due('Invoice'))],
                  ['Bills due', money(due('Bill'))],
                  ['Overdue', docs.filter((x) => x.late && x.open && x.state === 'Approved').length],
                  ['Net tax payable', money(-tax.reduce((n, x) => n + x.value, 0))],
                ]}
              />
              <EditorForm
                title="New receivable or payable"
                fields={[
                  ['type', 'Type', choices('Invoice', 'Bill')],
                  ['ref', 'Document number'],
                  ['party', 'Company alias'],
                  ['centre', 'Cost centre', 'text', 'General'],
                  ['due', 'Due date', 'date', today()],
                  ['net', 'Before tax', 'count'],
                  ['tax', 'Tax %', 'zero', 0],
                ]}
                label="Submit document"
                submit={(v) =>
                  issue(
                    {
                      ref: v.ref,
                      type: v.type as 'Invoice' | 'Bill',
                      party: v.party,
                      due: v.due,
                      centre: v.centre,
                      amount: +v.net,
                    },
                    +v.tax,
                  )
                }
              />
              <EditorForm
                title="Allocate payment or credit note"
                fields={[
                  [
                    'doc',
                    'Document',
                    docs
                      .filter((d) => d.state === 'Approved' && d.available)
                      .map((d) => [d.id, d.ref + ' · ' + money(d.available)]),
                  ],
                  ['kind', 'Adjustment', choices('Payment', 'Credit')],
                  ['amount', 'Amount with tax', 'count'],
                ]}
                submit={(v) => allocatePayment(v.doc, +v.amount, v.kind as 'Payment' | 'Credit')}
                label="Allocate"
              />
              <Grid head={['Document', 'Company', 'Due', 'Gross', 'Tax', 'Open', 'Status']}>
                {docs.map((d) => (
                  <tr key={d.id}>
                    <td>
                      {d.type} · {d.ref}
                      <small>{d.id}</small>
                    </td>
                    <td>
                      {d.party} · {d.centre}
                    </td>
                    <td>
                      {d.due}
                      <small>
                        {!!d.late && !!d.open && d.state === 'Approved' ? d.late + ' days late' : ''}
                      </small>
                    </td>
                    <td>{money(d.amount + d.tax)}</td>
                    <td>{money(d.tax)}</td>
                    <td>{d.state === 'Approved' ? money(d.open) : '—'}</td>
                    <td>{d.state}</td>
                  </tr>
                ))}
              </Grid>
            </>
          ),
          'Asset register': (
            <>
              <EditorForm
                title="Straight-line depreciation"
                fields={[
                  ['name', 'Asset'],
                  ['centre', 'Cost centre', 'text', 'General'],
                  ['cost', 'Acquisition cost', 'count'],
                  ['residual', 'Residual value', 'zero', 0],
                  ['months', 'Useful months', 'count', 12],
                  ['start', 'Start period', 'month', today().slice(0, 7)],
                ]}
                label="Submit acquisition"
                submit={(v) =>
                  buyAsset({
                    name: v.name,
                    centre: v.centre,
                    cost: +v.cost,
                    residual: +v.residual,
                    months: +v.months,
                    start: v.start,
                  })
                }
              />
              {notice}
              {assets.map((a) => (
                <article key={a.id} className="panel">
                  <h2>
                    {a.name} · {a.state}
                  </h2>
                  <p>
                    {a.centre} · Cost {money(a.cost)} · Book value {money(a.value)} · Residual{' '}
                    {money(a.residual)}
                  </p>
                  {a.due && (
                    <button onClick={() => run(() => depreciate(a.id), 'Submitted for review')}>
                      Depreciate for {a.period} · {money(a.next)}
                    </button>
                  )}
                </article>
              ))}
            </>
          ),
          'Budget & cash flow': (
            <>
              <EditorForm
                title="Plan monthly expenses"
                fields={[
                  ['centre', 'Cost centre', 'text', 'General'],
                  ['month', 'Month', 'month', period],
                  ['limit', 'Expense ceiling', 'count'],
                ]}
                submit={(v) => {
                  setBudget(v.centre, v.month, +v.limit)
                  choose(v.month)
                  select(v.centre)
                }}
                label="Save budget"
              />
              <div className="tools">
                <label>
                  Period
                  <input type="month" value={period} onChange={(e) => choose(e.target.value)} />
                </label>
                <select aria-label="Cost centre" value={centre} onChange={(e) => select(e.target.value)}>
                  <option value="">All centres</option>
                  {codes.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <Export
                  name="period"
                  rows={[
                    ['Journal', 'Description', 'Debit', 'Credit', 'Amount', 'Centre'],
                    ...t.list.map((x) => [
                      x.id,
                      x.detail,
                      x.debit,
                      x.credit,
                      x.amount,
                      x.centre || 'General',
                    ]),
                  ]}
                />
              </div>
              <Metrics
                values={[
                  ['Cash in', money(t.received)],
                  ['Cash out', money(t.spent)],
                  ['Net cash', money(t.received - t.spent)],
                  ['Period result', money(t.result)],
                  ['Budget', money(t.plan)],
                  ['Expenses', money(t.expenses)],
                  ['Remaining', money(t.remaining)],
                  ['Revenue', money(t.sales)],
                ]}
              />
            </>
          ),
          'Statement import': (
            <>
              <section className="panel">
                <h2>Reconcile a sample bank statement</h2>
                <p>
                  Paste one row per line with statement reference, ledger ID and signed LKR amount. Use
                  negative values for payments out. Every row must match before posting.
                </p>
                <textarea
                  style={{ width: '100%' }}
                  rows={6}
                  value={input}
                  aria-label="Statement lines"
                  onChange={(e) => set(e.target.value)}
                  placeholder="STAT-01,JE-12345678,-2500"
                />
                <button
                  onClick={() =>
                    run(() => {
                      matchBank(input)
                      set('')
                    }, 'Statement matched')
                  }
                >
                  Match statement
                </button>
                {notice}
              </section>
              <Grid head={['Statement', 'Journal', 'Amount', 'Operator']}>
                {bankLinks().map((x) => (
                  <tr key={x.ref}>
                    <td>{x.ref}</td>
                    <td>{x.entry}</td>
                    <td>{money(x.amount)}</td>
                    <td>{x.by}</td>
                  </tr>
                ))}
              </Grid>
            </>
          ),
        }}
      />
    </>
  )
}
