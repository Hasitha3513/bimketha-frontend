import { clockDraft, clockDecision, reportZone, settingsHistory } from './settings'
import { disputes, investigate } from '../finance/adjustments'
import { directory, rows as entries } from '../records/directory'
import { allOrders } from '../orders/fulfillment'
import { Insights } from '../analytics/Insights'
import { Programs } from '../partners/Programs'
import { Quality } from '../governance/Quality'
import { Recovery } from '../governance/Recovery'
import { Policies } from '../governance/Policies'
import { Campaigns } from '../engagement/Campaigns'
import { Branches } from '../partners/Branches'
import { Adjustments } from '../finance/Adjustments.tsx'
import { Devices } from '../pos/Devices.tsx'
import { Routes } from '../delivery/Routes.tsx'
import { Corrections } from './Corrections.tsx'
import { useState } from 'react'
import { staff, assignments } from '../admin/assignments'
import { EditorForm, Tabs, choices, useNotice } from '../admin/controls'
import { today, operator, save } from '../../shared/storage'
import { journals, decide } from '../finance/books'
import { statements, reviewStatement } from '../finance/reconciliation'
import { grants, delegate, revoke, canReview, identity } from './authority'

function Approvals() {
  const [filter, set] = useState('Pending'),
    [query, search] = useState('')
  const rows = [
    ...settingsHistory()
      .filter((r) => r.status !== 'Draft')
      .map((r) => ({
        id: r.id,
        by: r.by,
        status: r.status,
        detail: 'Report zone · ' + r.zone + ' · ' + r.from,
        review: r.reviewer,
        reason: r.reason,
      })),
    ...disputes().map((r) => ({
      id: r.id,
      by: r.by,
      status: ['Open', 'Investigating'].includes(r.state) ? 'Pending' : r.state,
      detail: r.state + ' · ' + r.statement + ' · ' + r.amount,
      review: r.history.at(-1),
      reason: r.note,
    })),
    ...journals().map((r) => ({
      id: r.id,
      by: r.by,
      status: r.status,
      detail: r.detail + ' · ' + r.debit + ' / ' + r.credit + ' · ' + r.amount,
      review: r.checked,
      reason: r.reason,
    })),
    ...statements().map((r) => ({
      id: r.id,
      by: r.by,
      status: r.state,
      detail: r.outlet + ' · ' + r.note + ' · ' + (r.net - r.deduction),
      review: r.reviewer,
      reason: r.reason,
    })),
  ]
  const list = rows.filter(
    (r) =>
      (filter === 'All' || r.status === filter) &&
      (r.id + ' ' + r.detail + ' ' + r.by).toLowerCase().includes(query.toLowerCase()),
  )
  const { notice, run } = useNotice()
  return (
    <>
      <h2>Journal and settlement approvals</h2>
      {!staff() && (
        <details className="panel">
          <summary>Reporting settings · {reportZone()}</summary>
          <p>
            Applies to outlet attendance, sales and customer activity display. Commercial dates remain on the
            original clock. Restored copies require fresh review.
          </p>
          <EditorForm
            fields={[
              ['zone', 'IANA time zone', 'text', reportZone()],
              ['from', 'Effective from', 'date', today()],
            ]}
            label="Save clock draft"
            submit={(v) => clockDraft(v.zone, v.from)}
          />
          {settingsHistory().map((x) => (
            <section key={x.id}>
              {x.zone} · {x.from} · {x.status} · {x.reason}
              {x.status === 'Draft' && x.by === identity() ? (
                <EditorForm
                  fields={[['note', 'Change reason']]}
                  label="Submit clock"
                  submit={(v) => clockDecision(x.id, 'Pending', v.note)}
                />
              ) : (
                <button onClick={() => run(() => clockDraft(x.zone, today()))}>Restore clock draft</button>
              )}
            </section>
          ))}
        </details>
      )}
      {!staff() && (
        <details className="panel">
          <summary>Order and workspace queues</summary>
          {allOrders()
            .filter(
              ({ order: o }) =>
                o.stage === 0 || o.cancellation?.status === 'Pending' || o.claim?.state === 'Requested',
            )
            .map(({ order: o }) => (
              <p key={o.id}>
                <a href={'#orders?entry=' + encodeURIComponent(o.id)}>Review order {o.id}</a>
              </p>
            ))}
          {directory.flatMap((s) =>
            entries(s)
              .filter((r) => r.status === 'In review')
              .map((r) => (
                <p key={r.id}>
                  <a href={'#records?module=' + s.id + '&entry=' + encodeURIComponent(r.id)}>
                    {s.title} · {r.id}
                  </a>
                </p>
              )),
          )}
        </details>
      )}
      <div className="tools">
        <label>
          Show decisions
          <select value={filter} onChange={(e) => set(e.target.value)}>
            {['Pending', 'Rejected', 'Approved', 'All'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <input
          type="search"
          aria-label="Filter transactions"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </div>
      {!list.length && <p>No matching transactions.</p>}
      {list.map((r) => (
        <details className="panel" key={r.id}>
          <summary>
            {r.id} · {r.status} · {r.detail}
          </summary>
          <p>
            Maker {r.by} · {r.review || 'Awaiting review'} {r.reason}
          </p>
          {r.status === 'Pending' && canReview(r.id, r.by) && (
            <EditorForm
              fields={[
                [
                  'action',
                  'Decision',
                  r.id.startsWith('CASE-') && r.detail.startsWith('Open')
                    ? choices('Investigate')
                    : choices('Reject', 'Approve'),
                ],
                ['note', 'Evidence or correction required'],
              ]}
              label="Confirm decision"
              submit={(v) =>
                r.id.startsWith('CLK-')
                  ? clockDecision(r.id, v.action === 'Approve' ? 'Approved' : 'Rejected', v.note)
                  : r.id.startsWith('CASE-')
                    ? investigate(
                        r.id,
                        v.action === 'Investigate'
                          ? 'Investigating'
                          : v.action === 'Approve'
                            ? 'Approved'
                            : 'Rejected',
                        v.note,
                      )
                    : r.id.startsWith('JE-')
                      ? decide(r.id, v.action === 'Approve', v.note)
                      : reviewStatement(r.id, v.action === 'Approve', v.note)
              }
            />
          )}
          {r.status === 'Pending' && !staff() && (
            <EditorForm
              title="Delegate this review"
              fields={[
                [
                  'who',
                  'Reviewer',
                  assignments()
                    .filter((a) => a.active && a.role === 'Finance reviewer')
                    .map((a) => [a.id, a.alias]),
                ],
                ['start', 'From', 'date', today()],
                ['end', 'Through', 'date', today()],
                ['note', 'Assignment basis'],
              ]}
              submit={(v) => delegate(r.id, v.who, v.start, v.end, v.note)}
            />
          )}
          {grants()
            .filter((g) => g.ref === r.id)
            .map((g) => (
              <p key={g.id}>
                {g.reviewer} · {g.from} – {g.until} · {g.reason} ·{' '}
                {g.revoked
                  ? 'Revoked'
                  : g.until < today()
                    ? 'Expired'
                    : g.from > today()
                      ? 'Scheduled'
                      : 'Assigned'}
                {!staff() && !g.revoked && <button onClick={() => run(() => revoke(g.id))}>Revoke</button>}
              </p>
            ))}
        </details>
      ))}
      {notice}
    </>
  )
}
export function Operations() {
  const a = staff()
  if (a === null) return <p>Suspended</p>
  const hq = !a,
    finance = hq || a.role.startsWith('Finance')
  return (
    <>
      <p>Local demonstration · {identity()} · use fictional references only</p>
      {hq && (
        <label>
          Review as{' '}
          <select value={operator()} onChange={(e) => save('operator', e.target.value)}>
            {['Manager', 'Accounts', 'Reviewer'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      )}
      <Tabs
        items={{
          ...(finance ? { Approvals: <Approvals />, Reconciliation: <Adjustments /> } : {}),
          ...(hq
            ? {
                Terminals: <Devices />,
                Campaigns: <Campaigns />,
                Policies: <Policies />,
                Recovery: <Recovery />,
                Quality: <Quality />,
                Programs: <Programs />,
                Insights: <Insights />,
              }
            : {}),
          ...(hq || a.role === 'Outlet manager'
            ? { Fulfilment: <Routes />, 'Outlet counts': <Corrections />, Branches: <Branches /> }
            : {}),
        }}
      />
    </>
  )
}
