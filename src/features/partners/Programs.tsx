import { goal, goals, progress, reseller, resellers, resellerReview } from './programs'
import { outlets } from './network'
import { today } from '../../shared/storage'
import { EditorForm, choices } from '../admin/controls'
import { customers } from '../account/profiles'
import { approved } from '../orders/fulfillment'
export function Targets({ site }: { site?: string }) {
  return (
    <>
      {goals()
        .filter((g) => !site || g.outlet === site)
        .map((g) => {
          const p = progress(g)
          return (
            <p key={g.id}>
              {g.outlet} · {g.start} – {g.end} · {p.sales} / {g.target} · demo Rs. {p.estimate}
            </p>
          )
        })}
    </>
  )
}
export function Programs() {
  const states = resellers()
  return (
    <>
      <EditorForm
        title="Outlet sales target · incentive preview only"
        fields={[
          [
            'site',
            'Outlet',
            outlets()
              .filter((o) => o.active)
              .map((o) => [o.id, o.name]),
          ],
          ['start', 'Start', 'date', today()],
          ['end', 'End', 'date', today()],
          ['target', 'Sales target', 'count'],
          ['reward', 'Illustrative incentive', 'zero'],
        ]}
        submit={(v) => goal(v.site, v.start, v.end, +v.target, +v.reward)}
      />
      <Targets />
      <h2>Reseller review · settled invoices only, no automatic rebate</h2>
      {states
        .filter((r, i) => states.findIndex((x) => x.owner === r.owner) === i)
        .map((r) => {
          const active = customers().some((u) => u.ref === r.owner && approved(u, 2))
          return (
            <section className="panel" key={r.owner}>
              <h3>
                {r.owner} · {active ? r.state : 'Membership inactive'}
              </h3>
              {states
                .filter((s) => s.owner === r.owner)
                .map((s, i) => (
                  <p key={i}>
                    {s.at} · {s.state} · {s.note}
                  </p>
                ))}
              {active && r.state === 'Approved' && (
                <p>
                  Eligible invoices ·{' '}
                  {resellerReview(r.owner)
                    .map((d) => d.ref)
                    .join(', ') || 'None'}
                </p>
              )}
              {active && r.state !== 'Rejected' && (
                <EditorForm
                  key={r.state}
                  fields={[
                    [
                      'step',
                      'Decision',
                      r.state === 'Pending'
                        ? choices('Rejected', 'Approved')
                        : choices(r.state === 'Approved' ? 'Suspended' : 'Approved'),
                    ],
                    ['reason', 'Evidence'],
                  ]}
                  submit={(v) => reseller(r.owner, v.step, v.reason)}
                />
              )}
            </section>
          )
        })}
    </>
  )
}
