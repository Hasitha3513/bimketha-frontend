import { orderStatus } from '../orders/status.ts'
import { customers } from '../account/profiles.ts'
import { allOrders, balance, orders, applications } from '../orders/fulfillment.ts'
import { tickets } from '../engagement/service.ts'
import { journal } from '../inventory/stock.ts'
import { status } from '../partners/network.ts'
import { ensure } from '../../shared/storage.ts'
import { staff } from '../admin/assignments.ts'
export function timeline(ref: string) {
  const u = customers().find((x) => x.ref === ref)
  ensure(staff() === undefined && u, 'Choose a member at head office.')
  const wallet = balance(ref)
  const referrals = allOrders()
    .filter(({ order: o }) => o.benefits?.sponsor === ref)
    .map(({ order: o }) => ({
      at: o.at || 0,
      id: 'Referral ' + o.id,
      detail:
        (o.claim?.state === 'Refunded' || o.stage === 4 ? 'Reversed' : o.stage === 3 ? 'Earned' : 'Pending') +
        ' · ' +
        o.benefits!.referral,
      page: 'rewards',
    }))
  return {
    wallet,
    memberships: applications(u).map((a, i) => ({ role: a.role, state: status()[ref + i] || 'Pending' })),
    support: tickets().filter((t) => t.owner === ref),
    events: [
      ...referrals,
      ...orders(u).map((o) => ({
        at: o.at || 0,
        id: o.id,
        detail: [
          o.payment?.method,
          o.amount,
          orderStatus(o).summary,
          o.claim?.state || 'Stage ' + o.stage,
          'Loyalty estimate ' + (o.benefits?.earned || 0),
        ].join(' · '),
        page: 'orders',
      })),
      ...journal()
        .filter((m) => m.sale && m.customer === ref)
        .map((m) => ({ at: m.at, id: m.id, detail: m.method + ' · ' + m.sale, page: 'pos' })),
    ].sort((a, b) => b.at - a.at),
  }
}
