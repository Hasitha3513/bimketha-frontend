import {checkCoupon} from '../promotions/coupons.ts'
import {confirmHandoff} from '../partners/agent.ts'
import {pickupSites} from '../delivery/routes.ts'
import { allocate } from '../inventory/lots.ts'
import { activeUser, shop } from '../account/profiles.ts'
import type { Content } from '../catalog/types.ts'
import { availableUnits } from '../inventory/stock.ts'
import { perform } from '../../shared/storage.ts'
import { allOrders, capture, orders, type Order } from '../orders/fulfillment.ts'

/** Rescheduling an existing order must not consume stock again. */
export function validateOrders(content: Content, before: Order[], after: Order[]) {
  if (!Array.isArray(after) || after.length < before.length) throw Error('Missing order')
  const existing = new Map(before.map((order) => [order.id, order]))
  const remaining = availableUnits(content)
  const seen = new Set<string>()
  for (const order of after) {
    if (!order.id || seen.has(order.id)) throw Error('Invalid order reference')
    seen.add(order.id)
    const original = existing.get(order.id)
    if (original) {
      if (
        original.stage !== order.stage ||
        original.amount !== order.amount ||
        JSON.stringify(original.items) !== JSON.stringify(order.items)
      )
        throw Error('Order changed')
      existing.delete(order.id)
      continue
    }
    if (
      ![0, 1].includes(order.stage) ||
      order.route || order.stops || order.originReceipt || (order.pickupSite && (!order.shipping||!pickupSites().some(o=>o.id===order.pickupSite))) ||
      order.claim || order.cancellation || order.issue || order.proof || order.tracking ||
      allOrders().some(({order: saved}) => saved.id === order.id) ||
      (order.delivery?.fee !== undefined && (!Number.isSafeInteger(order.delivery.fee) ||
        order.delivery.fee < 0 || order.delivery.fee > order.amount)) ||
      !Number.isFinite(order.amount) ||
      order.amount < 0 ||
      !Object.keys(order.items).length
    )
      throw Error('Invalid order')
    for (const [id, n] of Object.entries(order.items)) {
      if (String(+id) !== id || !Number.isSafeInteger(n) || n < 1 || !(remaining[+id] >= n)) {
        throw Object.assign(Error('Insufficient stock'), { reason: 'stock' })
      }
      remaining[+id] -= n
    }
  }
  if (existing.size) throw Error('Missing order')
}

export function storefrontRequest(path: string, body?: Record<string, unknown>, scope?: string) {
  if (path === 'data' && body?.kind === 'orders') {
    const user = activeUser()
    if (user && (!scope || user.ref === scope)) {
      if (body.revision !== (user.data.orders?.revision ?? 0)) throw Error('Newer record exists')
      const before = orders(user),
        after = body.value as Order[]
      validateOrders(window.BimContent, before, after)
      const ids = new Set(before.map((o) => o.id))
      const additions = after.filter((o) => !ids.has(o.id))
      if (additions.length > 1) throw Error('Submit one order at a time.')
      const revision = body.bagRevision
      if (revision !== undefined) {
        const pending = additions[0]
        if (!pending || pending.gift || revision !== user.data.bag?.revision ||
            JSON.stringify(user.data.bag.value) !== JSON.stringify(pending.items))
          throw Error('Bag changed. Refresh before placing this order.')
      }
      for (const order of after) {
        const old = before.find((o) => o.id === order.id)
        if (old) {
          if (old.stage < 2 && !['Pending', 'Cancelled'].includes(old.cancellation?.status || '')) {
            if (old.delivery && order.delivery) {
              old.delivery.date = order.delivery.date
              old.delivery.slot = order.delivery.slot
            }
            if (old.gift && order.gift) {
              old.gift.recipient.date = order.gift.recipient.date
              old.gift.slot = order.gift.slot
            }
          }
          after[after.indexOf(order)] = old
        } else {
          const extra = order as Order & { redeem?: number; referral?: string; credit?: number; cardId?: string; cardAmount?: number }
          checkCoupon(order)
          order.allocations = allocate(window.BimContent, order.items)
          capture(user, order, extra.redeem, extra.referral, extra.credit, extra.cardId, extra.cardAmount)
          delete extra.cardId
          delete extra.cardAmount
          delete extra.credit
          delete extra.redeem
          delete extra.referral
        }
      }
      return perform(
        additions.length ? 'Checkout' : 'Reschedule',
        additions[0]?.id || user.ref,
        () => {
          const order=additions[0] as Order & {assist?:string}
          if(order?.assist)confirmHandoff(order.assist,order)
          if (revision !== undefined)
            shop('data', { kind: 'bag', revision, value: {} }, user.ref)
          return shop(path, body, user.ref)
        },
        user.ref,
      )
    }
  }
  return shop(path, body, scope)
}
