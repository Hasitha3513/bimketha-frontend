import { enabled } from '../engagement/templates.ts'
import { integer, ensure, perform, read, save, today, uid } from '../../shared/storage.ts'
import { activeUser } from '../account/profiles.ts'
import { allOrders, type Order } from '../orders/fulfillment.ts'
import { consent } from '../engagement/service.ts'
import { validDate } from '../operations/authority.ts'
import { staff } from '../admin/assignments.ts'
type Offer = {
  audience?: string
  code: string
  sku: number
  category: boolean
  amount: number
  minimum: number
  limit: number
  start: string
  end: string
  active: boolean
}
type Coupon = Offer & { id: string }
export const versions = () => read<Coupon[]>('couponCalendar', [])
export const calendar = () => versions().filter((x, i, a) => a.findIndex((y) => y.code === x.code) === i)
export const uses = (code: string) => allOrders().filter(({ order: o }) => o.promo?.key === 'coupon-' + code)
export function campaign(input: Offer, previous = '') {
  const code = input.code.trim().toUpperCase(),
    o = { ...input, code, id: uid('PROMO') },
    list = calendar()
  ensure(
    staff() === undefined &&
      /^[A-Z0-9-]{3,24}$/.test(code) &&
      (list.find((x) => x.code === code)?.id || '') === previous,
    'Check code and latest revision.',
  )
  ensure(
    validDate(o.start) &&
      validDate(o.end) &&
      o.end >= o.start &&
      integer(o.amount) &&
      integer(o.minimum, 0) &&
      integer(o.limit) &&
      o.limit >= uses(code).length,
    'Check dates, usage, amount and spend.',
  )
  const products = window.BimContent.products
  const eligible = products.map((p, i) => (o.category ? p.cat === o.sku : i === o.sku))
  ensure(eligible.some(Boolean), 'Select an existing SKU or category.')
  if (o.active)
    ensure(
      !list.some(
        (x) =>
          x.code !== code &&
          x.active &&
          x.start <= o.end &&
          x.end >= o.start &&
          eligible.some((ok, i) => ok && (x.category ? products[i].cat === x.sku : i === x.sku)),
      ),
      'Campaign overlap. Change dates or suspend the conflicting code.',
    )
  perform('Coupon revision', code, () => save('couponCalendar', [o, ...versions()]))
}
export function coupon(code: string, items: Record<string, number>, subtotal: number, best: number) {
  const o = calendar().find((c) => c.code === code.trim().toUpperCase())
  if (
    !o ||
    !o.active ||
    o.start > today() ||
    o.end < today() ||
    !activeUser() ||
    !enabled(activeUser()!.ref) ||
    subtotal < o.minimum ||
    uses(o.code).length >= o.limit
  )
    return
  if (o.audience === 'Opt-in' && !consent()[activeUser()!.ref]) return
  const eligible = Object.entries(items).reduce((n, [key, qty]) => {
    const p = window.BimContent.products[+key]
    return n + (p && (o.category ? p.cat === o.sku : +key === o.sku) ? p.price * qty : 0)
  }, 0)
  const discount = Math.min(subtotal, eligible, o.amount)
  if (discount > best) return { key: 'coupon-' + o.code, label: o.code, discount }
}
export function checkCoupon(o: Order) {
  if (!o.promo?.key.startsWith('coupon-')) return
  const total = Object.entries(o.items).reduce((n, [i, q]) => n + window.BimContent.products[+i].price * q, 0)
  const deal = coupon(o.promo.key.slice(7), o.items, total, 0)
  ensure(
    deal && deal.discount === o.promo.discount && o.amount === total - deal.discount + (o.delivery?.fee || 0),
    'Coupon changed. Review the bag.',
  )
}
export function couponReport(code: string) {
  const allowed = consent()
  return uses(code)
    .filter((r) => allowed[r.user.ref])
    .reduce(
      (sum, { order: o }) =>
        sum + ([1, 2, 3].includes(o.stage) && o.claim?.state !== 'Refunded' ? o.benefits?.eligible || 0 : 0),
      0,
    )
}
