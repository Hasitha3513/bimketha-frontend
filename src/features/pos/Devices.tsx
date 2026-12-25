import { reassign, terminalActivity, devices, attributionOn, configure, toggleAttribution } from './devices'
import { shifts } from './register'
import { outlets } from '../partners/network'
import { journal } from '../inventory/stock'
import { EditorForm, useNotice } from '../admin/controls'
export function Devices() {
  const { notice, run } = useNotice()
  return (
    <>
      <h2>Terminal registry · local browser</h2>
      <p>
        Default terminals are available until suspended. Reactivate the original device to complete an
        interrupted shift.
      </p>
      <EditorForm
        fields={[
          [
            'outlet',
            'Location',
            [
              ['HQ', 'HQ'],
              ...outlets()
                .filter((o) => o.active)
                .map((o) => [o.id, o.name] as [string, string]),
            ],
          ],
          ['device', 'Terminal name'],
        ]}
        label="Register terminal"
        submit={(v) => configure(v.outlet, v.device, true)}
      />
      {devices().map((d) => {
        const rows = shifts().filter((s) => s.device === d.device && s.outlet === d.outlet)
        const last = Math.max(
          0,
          ...rows.map((r) => r.end || r.start),
          ...journal()
            .filter((m) => rows.some((s) => s.id === m.shift))
            .map((m) => m.at),
        )
        const sync = terminalActivity(d.outlet, d.device)
        return (
          <section className="panel" key={JSON.stringify([d.outlet, d.device])}>
            {d.outlet} · {d.device} · {last ? new Date(last).toLocaleString() : 'No activity'}{' '}
            <button onClick={() => run(() => configure(d.outlet, d.device, !d.active))}>
              {d.active ? 'Suspend' : 'Reactivate'}
            </button>
            <p>
              Pending offline receipts {sync.pending} · last local reconciliation{' '}
              {sync.last ? new Date(sync.last).toLocaleString() : 'None'}
            </p>
            {d.active && (
              <EditorForm
                fields={[
                  [
                    'to',
                    'Move after shift close',
                    [
                      'HQ',
                      ...outlets()
                        .filter((o) => o.active)
                        .map((o) => o.id),
                    ]
                      .filter((id) => id !== d.outlet)
                      .map((id) => [id, id]),
                  ],
                ]}
                label="Reassign terminal"
                submit={(v) => reassign(d.outlet, d.device, v.to)}
              />
            )}
          </section>
        )
      })}
      {notice}
      <h2>Agent attribution · preview only</h2>
      <button onClick={() => run(toggleAttribution)}>
        {attributionOn() ? 'Disable' : 'Enable'} attribution preview
      </button>
      {journal()
        .filter((m) => m.attribution)
        .map((m) => (
          <p key={m.id}>
            {m.id} · {m.attribution?.agent} · {m.reversed ? 'Reverses ' + m.reversed : 'Sale'} · Rs.{' '}
            {m.attribution?.estimate} estimate
          </p>
        ))}
    </>
  )
}
