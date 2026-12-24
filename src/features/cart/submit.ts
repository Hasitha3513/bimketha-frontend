import { activeUser, shop } from '../account/profiles.ts'
import type { Content } from '../catalog/types.ts'
import { availableUnits } from '../inventory/stock.ts'
import { orders, type Order } from '../orders/fulfillment.ts'

/** Rescheduling an existing order must not consume stock again. */
export function validateOrders(content: Content, before: Order[], after: Order[]) {
  if (!Array.isArray(after) || after.length < before.length) throw Error('Missing order')
  const existing = new Map(before.map(order => [order.id, order]))
  const remaining = availableUnits(content)
  const seen = new Set<string>()
  for (const order of after) {
    if (!order.id || seen.has(order.id)) throw Error('Invalid order reference')
    seen.add(order.id)
    const original = existing.get(order.id)
    if (original) {
      if (original.stage !== order.stage || original.amount !== order.amount ||
          JSON.stringify(original.items) !== JSON.stringify(order.items)) throw Error('Order changed')
      existing.delete(order.id)
      continue
    }
    if (![0, 1].includes(order.stage) || !Number.isFinite(order.amount) || order.amount < 0 ||
        !Object.keys(order.items).length) throw Error('Invalid order')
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
      validateOrders(window.BimContent, orders(user), body.value as Order[])
    }
  }
  return shop(path, body, scope)
}
