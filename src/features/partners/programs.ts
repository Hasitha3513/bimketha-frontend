import { ensure, perform, read, save, integer, today, uid } from '../../shared/storage.ts'
import { staff } from '../admin/assignments.ts'
import { validDate } from '../operations/authority.ts'
import { branchOpen } from '../operations/corrections.ts'
import { activeUser, customers } from '../account/profiles.ts'
import { approved } from '../orders/fulfillment.ts'
import { journal } from '../inventory/stock.ts'
import { transfers } from './network.ts'
import { statement } from '../finance/adjustments.ts'

type Goal = { id: string; outlet: string; start: string; end: string; target: number; incentive: number }
export const goals = () => read<Goal[]>('salesGoals', [])
export function goal(outlet: string, start: string, end: string, target: number, incentive: number) {
  ensure(
    staff() === undefined &&
      branchOpen(outlet) &&
      validDate(start) &&
      validDate(end) &&
      start <= end &&
      integer(target) &&
      integer(incentive, 0),
    'Check dates, location and sample amounts.',
  )
  ensure(!goals().some((g) => g.outlet === outlet && g.start <= end && start <= g.end), 'Overlapping target.')
  perform('Sales target', outlet, () =>
    save('salesGoals', [{ id: uid('GOAL'), outlet, start, end, target, incentive }, ...goals()]),
  )
}
export function progress(g: Goal) {
  const rows = journal().filter((m) => m.outlet === g.outlet && m.sale),
    sales = rows
      .filter((m) => {
        const at = new Date(m.at + 19800000).toISOString().slice(0, 10)
        return !m.reversed && at >= g.start && at <= g.end && !rows.some((r) => r.reversed === m.id)
      })
      .reduce((n, m) => n + m.sale!, 0)
  return { sales, estimate: sales >= g.target ? g.incentive : 0 }
}
type Reseller = { owner: string; state: string; at: string; note: string }
export const resellers = () => read<Reseller[]>('resellerHistory', [])
export function reseller(owner: string, state: string, note: string) {
  const user = customers().find((u) => u.ref === owner)
  ensure(user && approved(user, 2) && note.trim(), 'Active wholesale member and evidence required.')
  const prev = resellers().find((x) => x.owner === owner)
  const valid =
    state === 'Pending'
      ? activeUser()?.ref === owner && (!prev || prev.state === 'Rejected')
      : staff() === undefined &&
        (prev?.state === 'Pending'
          ? ['Approved', 'Rejected'].includes(state)
          : prev?.state === 'Approved'
            ? state === 'Suspended'
            : prev?.state === 'Suspended' && state === 'Approved')
  ensure(valid, 'Check applicant and current status.')
  perform('Reseller ' + state, owner, () =>
    save('resellerHistory', [{ owner, state, at: today(), note }, ...resellers()]),
  )
}
export function resellerReview(owner: string) {
  const u = customers().find((c) => c.ref === owner)
  ensure(
    staff() === undefined &&
      u &&
      approved(u, 2) &&
      resellers().find((r) => r.owner === owner)?.state === 'Approved',
    'Reseller approval required.',
  )
  const ids = transfers()
    .filter((t) => t.owner === owner && t.to === 'Trade' && t.state === 'Received')
    .map((t) => t.id)
  return statement(owner).docs.filter((d) => d.state === 'Approved' && ids.includes(d.ref) && d.open === 0)
}
