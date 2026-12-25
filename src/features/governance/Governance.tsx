import { useState } from 'react'
import { activity, operator, save, read, perform, prefix } from '../../shared/storage'
import { directory, rows, transition } from '../records/directory'
import { Metrics, Grid, Export, useSearch, Empty } from '../admin/ui'
import { Tabs, useNotice } from '../admin/controls'
import { customers } from '../account/profiles'
import { journal } from '../inventory/stock'
import { latest } from '../website-editor/releases'
export function Governance() {
  const { input, matches } = useSearch('Search action or operator'),
    { run, notice } = useNotice()
  const pending = directory.flatMap((screen) =>
    rows(screen)
      .filter((r) => r.status === 'In review')
      .map((row) => ({ screen, row })),
  )
  const log = activity().filter((r) => matches([r.topic, r.by, r.detail].join(' ')))
  const [prepared, set] = useState(false)
  const stats = customers(),
    snap = read<{ at: number; body: string } | null>('checkpoint', null)
  const action = (restore: boolean) => {
    if (restore && (!snap || !prepared)) return
    if (!restore) {
      const contents = localStorage.getItem(prefix + 'operations') || '{}',
        data = JSON.parse(contents)
      delete data.checkpoint
      save('checkpoint', { at: Date.now(), body: JSON.stringify(data) })
    } else if (snap) {
      const old = JSON.parse(snap.body)
      const now = JSON.parse(localStorage.getItem(prefix + 'operations') || '{}')
      delete now.checkpoint
      old.checkpoint = { at: Date.now(), body: JSON.stringify(now) }
      old.audit = activity()
      localStorage.setItem(prefix + 'operations', JSON.stringify(old))
      perform('Recovery', 'Restored local data', () => {})
      localStorage.removeItem(prefix + 'session')
      location.reload()
    }
  }
  return (
    <>
      <Metrics
        values={[
          ['Queued reviews', pending.length],
          ['Customer profiles', stats.length],
          ['Stock movements', journal().length],
          ['Store version', latest().revision],
        ]}
      />
      <Tabs
        items={{
          'Approval queue': (
            <>
              <div className="tools">
                <label>
                  Demo operator{' '}
                  <select value={operator()} onChange={(e) => save('operator', e.target.value)}>
                    <option>Manager</option>
                    <option>Reviewer</option>
                    <option>Accounts</option>
                  </select>
                </label>
                <a href="#orders">Payments and returns</a>
                <a href="#applications">Partners</a>
                <a href="#finance">Journals</a>
                <a href="#rewards">Payouts</a>
              </div>
              {notice}
              {!pending.length && <Empty text="No workspace records awaiting review." />}
              {pending.map(({ screen: s, row: r }) => (
                <section className="panel" key={r.id}>
                  <a href={'#records?module=' + s.id+'&entry='+encodeURIComponent(r.id)}>{s.title}</a>
                  <p>
                    {r.by} · {r.values.join(' · ')}
                  </p>
                  <div className="actions">
                    <button
                      disabled={operator() === r.by}
                      onClick={() => run(() => transition(s, r, 'next'))}
                    >
                      Approve
                    </button>
                    <button
                      disabled={operator() === r.by}
                      onClick={() => {
                        const reason = prompt('Rejection reason')
                        if (reason) run(() => transition(s, r, 'reject', reason))
                      }}
                    >
                      Reject
                    </button>
                  </div>
                </section>
              ))}
            </>
          ),
          'Audit log': (
            <>
              <div className="tools">
                {input}
                <Export
                  name="activity"
                  rows={[
                    ['Time', 'Operator', 'Action', 'Details'],
                    ...log.map((x) => [new Date(x.at).toISOString(), x.by, x.topic, x.detail]),
                  ]}
                />
              </div>
              <Grid head={['Time', 'Operator', 'Action', 'Details']}>
                {log.map((e) => (
                  <tr key={e.id}>
                    <td>{new Date(e.at).toLocaleString()}</td>
                    <td>{e.by}</td>
                    <td>{e.topic}</td>
                    <td>{e.detail}</td>
                  </tr>
                ))}
              </Grid>
            </>
          ),
          Recovery: (
            <section className="panel">
              <h2>Local checkpoint</h2>
              <p>
                Includes operations and demo account records written since this upgrade. Published content
                history, images, browser preferences and sessions are separate. Close other shop tabs before
                restoring.
              </p>
              <p>{snap ? new Date(snap.at).toLocaleString() : 'No checkpoint yet'}</p>
              <button onClick={() => run(() => action(false), 'Checkpoint saved')}>
                {snap ? 'Replace checkpoint' : 'Create checkpoint'}
              </button>
              {snap && (
                <>
                  <label>
                    <input type="checkbox" checked={prepared} onChange={(e) => set(e.target.checked)} />{' '}
                    Restore these records and sign out of the demo shop. The current state will become the
                    next checkpoint.
                  </label>
                  <button disabled={!prepared} onClick={() => run(() => action(true))}>
                    Restore checkpoint
                  </button>
                </>
              )}
              {notice}
            </section>
          ),
        }}
      />
    </>
  )
}
