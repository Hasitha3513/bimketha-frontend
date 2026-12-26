import { approved, allOrders } from '../orders/fulfillment.ts'
import { customers } from '../account/profiles.ts'
import { outlets } from '../partners/directory.ts'
import { journal } from '../inventory/stock.ts'
import { ensure, perform, read, save, transaction } from '../../shared/storage.ts'
import { validDate } from '../operations/authority.ts'
import { cents, headOffice, policies, previewPlan, type Plan, type Revision } from './policy.ts'

const day = (at: number) => new Date(at + 19800000).toISOString().slice(0, 10)
export const members = (role: number) => customers().filter((u) => approved(u, role))
export function royaltyBasis(outlet: string, p: Plan) {
  return journal().reduce(
    (total, m) =>
      m.outlet === outlet && m.sale && day(m.at) >= p.start && day(m.at) <= p.end ? total + m.sale : total,
    0,
  )
}
export function salesBasis(agent: string, p: Plan) {
  ensure(
    (!p.member || p.member === agent) && members(0).some((u) => u.ref === agent),
    'Select an eligible active agent.',
  )
  return allOrders().reduce((sum, { order: o }) => {
    const date = day(o.at || 0)
    if (
      o.stage !== 3 ||
      o.benefits?.agent !== agent ||
      date < p.start ||
      date > p.end ||
      o.claim?.state === 'Refunded' ||
      o.cancellation?.status === 'Cancelled'
    )
      return sum
    return sum + (p.basis === 'Order total' ? o.amount : (o.benefits.eligible ?? o.amount))
  }, 0)
}
export function period(p: Plan, date: string) {
  ensure(validDate(date) && date >= p.start && date <= p.end, 'Choose a date inside this agreement.')
  if (p.kind === 'Royalty' && p.period === 'Agreement' && p.mode !== 'Fixed' && p.mode !== 'Combined')
    return p
  const last = new Date(date.slice(0, 7) + '-01T00:00:00Z')
  last.setUTCMonth(last.getUTCMonth() + 1, 0)
  return {
    ...p,
    start: [date.slice(0, 7) + '-01', p.start].sort()[1],
    end: [last.toISOString().slice(0, 10), p.end].sort()[0],
  }
}
export function agreement(outlet: string, date: string) {
  const site = outlets().find((x) => x.id === outlet && x.active && !x.paused)
  if (!site || !members(1).some((u) => u.ref === site.owner)) return
  const plans = policies().filter(
    (x) =>
      x.kind === 'Royalty' &&
      x.status === 'Approved' &&
      x.start <= date &&
      x.end >= date &&
      (!x.member || x.member === site.owner) &&
      (!x.outlet || x.outlet === outlet),
  )
  return plans.find((x) => x.outlet) || plans.find((x) => x.member) || plans[0]
}
export type Invoice = { invoice: string; sku: string; category: string }
export function taxes(context: Invoice, date: string) {
  ensure(validDate(date), 'Check invoice date.')
  const rank = { Invoice: 3, Product: 2, Category: 1, All: 0 }
  return policies()
    .filter(
      (r) =>
        r.kind === 'Tax' &&
        r.status === 'Approved' &&
        date >= r.start &&
        date <= r.end &&
        (!r.scope ||
          r.scope === 'All' ||
          r.target ===
            (r.scope === 'Product'
              ? context.sku
              : r.scope === 'Invoice'
                ? context.invoice
                : context.category)),
    )
    .sort((a, b) => rank[b.scope || 'All'] - rank[a.scope || 'All'])
}
export function agentPlan(subject: string, date: string) {
  const plans = policies().filter(
    (x) => x.kind === 'Bonus' && x.status === 'Approved' && x.start <= date && date <= x.end,
  )
  return plans.find((x) => x.member === subject) || plans.find((x) => !x.member)
}
export function statement(p: Revision, subject: string, date: string) {
  ensure(p.status === 'Approved' && p.kind !== 'Tax', 'Select an approved statement plan.')
  const range = period(p, date)
  if (p.kind === 'Royalty')
    ensure(agreement(subject, date)?.id === p.id, 'Outlet or agreement is not eligible.')
  if (p.kind === 'Bonus') ensure(agentPlan(subject, date)?.id === p.id, 'Select an eligible agent and refresh the active bonus plan.')
  const base = p.kind === 'Bonus' ? salesBasis(subject, range) : royaltyBasis(subject, range)
  ensure(base >= 0, 'Review negative turnover.')
  return { ...previewPlan(p, base, date), subject, start: range.start, end: range.end }
}
type Snapshot = ReturnType<typeof previewPlan> & {
  id: string
  plan: Revision
  owner?: string
  subject: string
  start: string
  end: string
  by: string
  context?: Invoice
}
export const snapshots = () => read<Snapshot[]>('policyStatements', [])
export function freeze(row: Revision, date: string, subject: string, base: number, context?: Invoice) {
  transaction(() => {
    const by = headOffice(),
      p = policies().find((x) => x.id === row.id)
    ensure(p?.status === 'Approved' && p.version === row.version, 'Refresh the approved revision.')
    let result
    if (p.kind === 'Tax') {
      ensure(
        context &&
          context.invoice.trim() &&
          String(window.BimContent.products[+context.sku]?.cat) === context.category &&
          taxes(context, date)[0]?.id === p.id,
        'Check invoice and tax precedence.',
      )
      subject = context.invoice.trim()
      result = { ...previewPlan(p, base, date), start: date, end: date, context }
    } else {
      result = statement(p, subject, date)
      ensure(result.base === base, 'Sales changed. Refresh the preview.')
    }
    const list = snapshots()
    ensure(
      !list.some(
        (x) =>
          x.plan.kind === p.kind &&
          x.subject === subject &&
          (p.kind === 'Tax' || (x.start <= result.end && x.end >= result.start)),
      ),
      'Already saved. Use the adjustment preview.',
    )
    const id = 'DEMO-' + crypto.randomUUID()
    perform('Non-posting statement snapshot', id, () =>
      save('policyStatements', [
        { ...result, id, plan: p, subject, by, owner: outlets().find((o) => o.id === subject)?.owner },
        ...list,
      ]),
    )
  })
}
export function adjustment(p: Plan, base: number, refund: number) {
  ensure(refund >= 0 && refund <= base, 'Check the refund against the basis.')
  const after = previewPlan(p, base - refund, p.end)
  return { ...after, change: cents(after.amount - previewPlan(p, base, p.end).amount) }
}
