import { useState } from 'react'
import { EditorForm, choices } from '../admin/controls'
import { staff } from '../admin/assignments'
import { outlets } from '../partners/network'
import { lotStock } from '../inventory/lots'
import { identity } from './authority'
import { branchOpen, corrections, lotId, nextSteps, report, resolve } from './corrections'
export function Corrections() {
  const actor = staff(),
    branches = outlets().filter((o) => branchOpen(o.id) && (!actor || o.id === actor.outlet))
  const [id, select] = useState(branches[0]?.id || '')
  return (
    <>
      <h2>Outlet counts and damage</h2>
      <p>Damage immediately removes units from sale. Only inspection can release returned stock at HQ.</p>
      {!!branches.length && (
        <>
          <label>
            Count location
            <select value={id} onChange={(e) => select(e.target.value)}>
              {branches.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>
          <EditorForm
            key={id}
            fields={[
              [
                'lot',
                'Counted lot',
                lotStock(window.BimContent, id).map((l) => [
                  lotId(l),
                  window.BimContent.products[l.sku].name[0] + ' · ' + l.code + ' × ' + l.quantity,
                ]),
              ],
              ['kind', 'Reason type', choices('Shortage', 'Surplus', 'Damage')],
              ['qty', 'Units', 'count'],
              ['ref', 'Count reference'],
              ['note', 'Evidence'],
            ]}
            label="Submit count"
            submit={(v) =>
              report(id, v.lot, (v.kind === 'Surplus' ? 1 : -1) * +v.qty, v.kind === 'Damage', v.ref, v.note)
            }
          />
        </>
      )}
      {!branches.length && <p>No active outlets for new counts.</p>}
      {corrections()
        .filter((r) => !actor || actor.outlet === r.outlet)
        .map((r) => (
          <section key={r.id} className="panel">
            <h3>
              {r.ref} · {r.outlet} · {r.lot.code} · {r.delta} · {r.state}
            </h3>
            {r.events.map((e) => (
              <p key={e.state}>
                {new Date(e.at).toLocaleString()} · {e.by} · {e.state} · {e.note} {e.movement}
              </p>
            ))}
            {!actor && identity() !== r.maker && nextSteps[r.state] && (
              <EditorForm
                key={r.state}
                fields={[
                  ['step', 'Disposition', choices(...nextSteps[r.state])],
                  ['note', 'Inspection or review evidence'],
                ]}
                label="Record disposition"
                submit={(v) => resolve(r.id, v.step, v.note)}
              />
            )}
          </section>
        ))}
    </>
  )
}
