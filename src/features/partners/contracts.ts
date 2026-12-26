import { ensure, perform, read, save, uid, today, integer } from '../../shared/storage.ts'
import { staff } from '../admin/assignments.ts'
import { validDate, identity } from '../operations/authority.ts'
import { branchOpen } from '../operations/corrections.ts'
import { customers } from '../account/profiles.ts'
import { approved } from '../orders/fulfillment.ts'
import { journal, availableUnits } from '../inventory/stock.ts'
import { shifts } from '../pos/register.ts'

type Rate = {
  id: string
  kind: string
  party: string
  sku: number
  price: number
  min: number
  from: string
  until: string
  maker: string
  state: string
  reviewer?: string
}
export const rates = () => read<Rate[]>('partnerRates', [])
function eligible(party: string, kind: string) {
  return kind === 'Trade' ? customers().some((c) => c.ref === party && approved(c, 2)) : branchOpen(party)
}
export function proposeRate(
  kind: string,
  party: string,
  sku: number,
  price: number,
  min: number,
  from: string,
  until: string,
) {
  ensure(
    staff() === undefined && ['Retail', 'Supply', 'Trade'].includes(kind) && eligible(party, kind),
    'Select an active partner for this list.',
  )
  ensure(
    integer(sku, 0) &&
      window.BimContent.products[sku] &&
      integer(price) &&
      integer(min) &&
      (kind !== 'Retail' || min === 1) &&
      (kind !== 'Trade' || min >= 10),
    'Check SKU, unit price and minimum.',
  )
  ensure(validDate(from) && validDate(until) && from <= until && until >= today(), 'Check dates.')
  const id = uid('RATE')
  perform('Propose partner rate', id, () =>
    save('partnerRates', [
      { id, kind, party, sku, price, min, from, until, maker: identity(), state: 'Pending' },
      ...rates(),
    ]),
  )
  return id
}
export function reviewRate(id: string, ok: boolean) {
  const list = rates(),
    r = list.find((x) => x.id === id)
  ensure(
    staff() === undefined && r && r.state === 'Pending' && identity() !== r.maker,
    'Independent reviewer required.',
  )
  if (ok)
    ensure(
      eligible(r.party, r.kind) &&
        r.until >= today() &&
        !list.some(
          (x) =>
            x.state === 'Approved' &&
            x.party === r.party &&
            x.kind === r.kind &&
            x.sku === r.sku &&
            x.from <= r.until &&
            x.until >= r.from,
        ),
      'Inactive, expired or overlapping rate.',
    )
  r.state = ok ? 'Approved' : 'Rejected'
  r.reviewer = identity()
  perform('Rate ' + r.state, id, () => save('partnerRates', list))
}
export const rateFor = (kind: string, party: string, sku: number) =>
  rates().find(
    (x) =>
      x.kind === kind &&
      x.party === party &&
      x.sku === sku &&
      x.state === 'Approved' &&
      x.from <= today() &&
      today() <= x.until,
  )
export function tillProducts(outlet: string) {
  const products = window.BimContent.products
  if (outlet === 'HQ') return products
  return products.map((p, i) => ({ ...p, price: rateFor('Retail', outlet, i)?.price ?? p.price }))
}
function scope(id: string) {
  const a = staff()
  ensure(
    branchOpen(id) && (a === undefined || (a?.role === 'Outlet manager' && a.outlet === id)),
    'Check outlet scope.',
  )
}
type Attendance = { shift: string; minutes: number; reason: string; by: string; at: number }
export function attendance(outlet: string) {
  scope(outlet)
  return shifts()
    .filter((s) => s.outlet === outlet)
    .map((s) => ({
      ...s,
      corrections: read<Attendance[]>('timeCorrections', []).filter((a) => a.shift === s.id),
    }))
}
export function correct(outlet: string, id: string, minutes: number, reason: string) {
  const s = attendance(outlet).find((x) => x.id === id)
  ensure(
    s?.end &&
      integer(minutes, 0) &&
      minutes <= 1440 &&
      reason.trim() &&
      minutes !== s.corrections[0]?.minutes,
    'Select a closed shift and changed duration with reason.',
  )
  perform('Correct attendance', id, () =>
    save('timeCorrections', [
      { shift: id, minutes, reason, by: identity(), at: Date.now() },
      ...read<Attendance[]>('timeCorrections', []),
    ]),
  )
}
export function branchSummary(id: string, from: string, until: string) {
  scope(id)
  ensure(validDate(from) && validDate(until) && from <= until, 'Check period.')
  const rows = journal().filter(
    (m) =>
      m.outlet === id &&
      m.sale &&
      new Date(m.at + 19800000).toISOString().slice(0, 10) >= from &&
      new Date(m.at + 19800000).toISOString().slice(0, 10) <= until,
  )
  const stock = availableUnits(window.BimContent, id)
  const demand = stock.map((left, sku) => ({
    sku,
    left,
    sold: -rows.reduce((n, m) => n + (m.units[sku] || 0), 0),
  }))
  return {
    rows,
    net: rows.reduce((n, m) => n + m.sale!, 0),
    demand,
    review: demand.filter((d) => d.sold > d.left),
  }
}
