import {currentProfile,checkpoint,changeCheckpoint} from './checkpoint'
import { useState } from 'react'
import { activity, operator, save } from '../../shared/storage'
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
  const [prepared,set]=useState(''),[result,report]=useState(''),[busy,wait]=useState(false)
  const stats=customers(),snap=checkpoint()
  async function action(restore:boolean){
    if(busy||restore&&!prepared)return
    if(!restore&&snap&&!confirm('Replace the existing local checkpoint?'))return
    wait(true)
    try{
      await changeCheckpoint(restore?'Restore':'Save',restore?prepared:currentProfile())
      set('')
      if(restore)location.reload()
      else report('Checkpoint saved')
    }catch(e){report((e as Error).message);set('')}
    finally{wait(false)}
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
              <button disabled={busy} onClick={() => void action(false)}>
                {snap ? 'Replace checkpoint' : 'Create checkpoint'}
              </button>
              {snap&&<p>{snap.version===1?"Local schema 1":"Legacy · no checksum"} · {snap.body.length} characters. A failed restore can sign you out without changing records.</p>}
              {snap && (
                <>
                  <label>
                    <input type="checkbox" checked={!!prepared} onChange={(e) => set(e.target.checked?currentProfile():"")} />{' '}
                    Restore these records and sign out of the demo shop. The current state will become the
                    next checkpoint.
                  </label>
                  <button disabled={busy||!prepared} onClick={() => void action(true)}>
                    Restore checkpoint
                  </button>
                </>
              )}
              <p role="status">{result}</p>
            </section>
          ),
        }}
      />
    </>
  )
}
