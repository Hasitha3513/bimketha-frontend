import {canReview} from '../operations/authority'
import { Reconciliation } from './Reconciliation'
import { staff } from '../admin/assignments'
import { FinanceDesk } from './FinanceDesk'
import { unmatch } from './operations'
import { useState } from 'react'
import { read, save, operator } from '../../shared/storage'
import { EditorForm, choices, Tabs, useNotice } from '../admin/controls'
import { Grid, Export, money, Metrics, useSearch } from '../admin/ui'
import { book, trial, journals, raise, decide, chart, closed, closeThrough, type AccountKey } from './books'
export function Finance() {
  const actor=staff()
  const rows = book(),
    t = trial(rows),
    manual = journals(),
    account = choices(...Object.keys(chart))
  const [group, choose] = useState('All'),
    { matches, input } = useSearch('Search journal or account')
  const { run, notice } = useNotice(),
    matched = read<string[]>('matches', [])
  const visible = rows.filter(
    (x) =>
      (group === 'All' || x.debit === group || x.credit === group) &&
      matches(x.detail + x.debit + x.credit + x.id),
  )
  const ledger = (
    <>
      <div className="tools">
        {input}
        <select aria-label="Filter account" value={group} onChange={(e) => choose(e.target.value)}>
          {['All', ...Object.keys(chart)].map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
        <Export
          name="ledger"
          rows={[
            ['Reference', 'Narration', 'Debit', 'Credit', 'Amount', 'Reconciled'],
            ...visible.map((x) => [x.id, x.detail, x.debit, x.credit, x.amount, matched.includes(x.id)]),
          ]}
        />
      </div>
      <Grid head={['Source', 'Details', 'Debit', 'Credit', 'LKR', 'Bank match']}>
        {visible.map((r) => (
          <tr key={r.id}>
            <td>
              {r.id}
              <small>{r.at ? new Date(r.at).toLocaleDateString() : '—'}</small>
            </td>
            <td>{r.detail}</td>
            <td>{r.debit}</td>
            <td>{r.credit}</td>
            <td>{money(r.amount)}</td>
            <td>
              {actor?.role!=='Finance reviewer' && [r.debit, r.credit].includes('Bank') && (
                <button
                  onClick={() =>
                    run(() =>
                      matched.includes(r.id) ? unmatch(r.id) : save('matches', [...matched, r.id]),
                    )
                  }
                >
                  {matched.includes(r.id) ? 'Unmatch' : 'Reconcile'}
                </button>
              )}
            </td>
          </tr>
        ))}
      </Grid>
    </>
  )
  const statements = (
    <>
      <Metrics
        values={[
          ['Assets', money(t.assets)],
          ['Liabilities', money(t.liabilities)],
          ['Equity with result', money(t.equity + t.result)],
          ['Difference', money(t.assets - t.liabilities - t.equity - t.result)],
        ]}
      />
      <Grid head={['Account', 'Class', 'Debit', 'Credit']}>
        {t.list.map((x) => (
          <tr key={x.name}>
            <td>{x.name}</td>
            <td>{x.kind}</td>
            <td>{x.value > 0 ? money(x.value) : '—'}</td>
            <td>{x.value < 0 ? money(-x.value) : '—'}</td>
          </tr>
        ))}
      </Grid>
    </>
  )
  return (
    <>
      <Metrics
        values={[
          ['Sales', money(t.sales)],
          ['Posted expenses', money(t.expenses)],
          ['Net result', money(t.result)],
          ['Cash and bank', money(t.cash)],
        ]}
      />
      <p className="muted">
        Illustrative LKR books. Use Financial operations to record bills, payments, assets and sample tax.
        Sales and approved journals appear in the ledger.
      </p>
      <Tabs
        items={{
          Ledger: ledger,
          'Liabilities & settlements': <Reconciliation/>,
          ...(actor?.role==='Finance reviewer'?{}:{'Financial operations': <FinanceDesk />}),
          'Trial balance': statements,
          'Journal review': (
            <>
              {!actor && <div className="tools">
                <label>
                  Demo operator{' '}
                  <select value={operator()} onChange={(e) => save('operator', e.target.value)}>
                    <option>Manager</option>
                    <option>Accounts</option>
                    <option>Reviewer</option>
                  </select>
                </label>
              </div>}
              {actor?.role!=='Finance reviewer' && <EditorForm
                title="Manual journal"
                fields={[
                  ['detail', 'Narration'],
                  ['debit', 'Debit', account, 'Operating expense'],
                  ['credit', 'Credit', account, 'Bank'],
                  ['amount', 'LKR', 'count'],
                ]}
                submit={(v) => raise(v.detail, v.debit as AccountKey, v.credit as AccountKey, +v.amount)}
                label="Submit for review"
              />}
              {notice}
              <p>Switch demo operator to review a different maker’s journal.</p>
              {manual.map((r) => (
                <section className="panel" key={r.id}>
                  <div className="line">
                    <strong>
                      {r.detail} · {money(r.amount)}
                    </strong>
                    <span className="tag">{r.status}</span>
                  </div>
                  <p>
                    {r.debit} / {r.credit} · {r.by} {r.checked && '→ ' + r.checked}
                  </p>
                  {r.status === 'Pending' && actor?.role!=='Finance operator' && (
                    <div className="actions">
                      {['Approve', 'Reject'].map((s, i) => (
                        <button
                          disabled={!canReview(r.id,r.by)}
                          key={s}
                          onClick={() => run(() => decide(r.id, !i), s + ' · ' + r.id)}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              ))}
              {!actor && <EditorForm
                title={'Close manual posting periods · ' + (closed() || 'None closed')}
                fields={[['date', 'Through', 'date']]}
                label="Close through date"
                submit={(v) => closeThrough(v.date)}
              />}
            </>
          ),
        }}
      />
    </>
  )
}
