import { read, today, ensure, perform, save } from '../../shared/storage.ts'
import { balances, journal, saleable } from './stock.ts'
import { allOrders } from '../orders/fulfillment.ts'
import type { Content } from '../catalog/types.ts'
import type { Purchase, Run } from '../warehouse/supply.ts'

export type Allocation = {
  sku: number
  code: string
  quantity: number
  expiry: string
  source?: string
  batchId?: string
}
const lotKey = (line: Allocation) => JSON.stringify([line.sku, line.batchId || line.code])
const holds = () => read<Record<string,string>>('lotQuarantine', {})
export const quarantineReason = (line: Allocation) => holds()[lotKey(line)]
export function quarantine(line: Allocation, hold: boolean, reason: string) {
  const key = lotKey(line)
  const list = holds()
  ensure(reason.trim() && !!list[key] !== hold, 'Check the current hold and enter a reason.')
  if (hold) {
    ensure(lotStock(window.BimContent).some(x => lotKey(x) === key), 'Refresh the lot register.')
    list[key] = reason.trim()
  } else delete list[key]
  perform(hold ? 'Quarantine lot' : 'End quarantine', line.code + ' · ' + reason.trim(),
    () => save('lotQuarantine', list))
}
export function canDispatch(lines: Allocation[], content: Content) {
  return lines.every(dispatchCheck(content))
}
// One snapshot per synchronous scan. A later checkout must see new holds.
export function dispatchCheck(content: Content) {
  const list = holds()
  const recalls = read<number[]>('recallHolds', [])
  const date = today()
  return (l: Allocation) =>
    !list[lotKey(l)] && saleable(content, l.sku, recalls, date) && (!l.expiry || l.expiry >= date)
}
// Opening balances and legacy adjustments use the catalog lot. Explicit receipts retain the original expiry.
export function lotStock(c: Content, outlet = 'HQ') {
  const pool = new Map<string, Allocation>()
  const batches = read<Run[]>('batches', []),
    purchases = read<Purchase[]>('purchases', [])
  function apply(line: Allocation, sign: number) {
    const key = JSON.stringify([line.sku, line.batchId || '', line.code, line.expiry])
    const row = pool.get(key) || { ...line, quantity: 0 }
    row.quantity += line.quantity * sign
    pool.set(key, row)
  }
  for (const m of journal()) {
    if ((m.outlet || 'HQ') !== outlet) continue
    if (m.allocations) for (const l of m.allocations) apply(l, Math.sign(m.units[l.sku]))
    else if (m.batch) {
      const b = m.batch,
        sku = Number(Object.keys(m.units)[0])
      const run = batches.find((x) => x.label === b.output && x.sku === sku)
      const expiry = b.expiry || purchases.find((p) => p.id === run?.parent)?.expiry || ''
      apply({ sku, code: b.output, quantity: m.units[sku], expiry, source: b.source, batchId: m.id }, 1)
    }
  }
  if (outlet === 'HQ')
    for (const { order: o } of allOrders()) {
      if (o.stage !== 4 && !o.claim?.restock) for (const line of o.allocations || []) apply(line, -1)
    }
  const all = [...pool.values()]
    .filter((x) => x.quantity > 0)
    .sort((a, b) => (a.expiry || '9999').localeCompare(b.expiry || '9999') || a.code.localeCompare(b.code))
  const result: Allocation[] = []
  // Legacy movements predate the lot register. Cap traced balances at physical stock.
  balances(c.products.length, outlet).forEach((units, sku) => {
    for (const row of all.filter((x) => x.sku === sku)) {
      if (!units) break
      const quantity = Math.min(units, row.quantity)
      result.push({ ...row, quantity })
      units -= quantity
    }
    const fixture = c.club.lots[sku]
    if (units > 0)
      result.push({
        sku,
        code: fixture?.code || 'OPEN-' + (sku + 1),
        quantity: units,
        expiry: fixture?.expiry || '',
      })
  })
  return result.sort((a, b) => (a.expiry || '9999').localeCompare(b.expiry || '9999'))
}
export function allocate(c: Content, items: Record<string, number>, outlet = 'HQ') {
  const pool = lotStock(c, outlet)
  const eligible = dispatchCheck(c)
  const picks: Allocation[] = []
  for (const [key, n] of Object.entries(items)) {
    let left = n
    ensure(String(+key) === key && Number.isSafeInteger(n) && n > 0, 'Invalid quantity.')
    for (const row of pool) {
      if (row.sku !== +key || !eligible(row)) continue
      const quantity = Math.min(left, row.quantity)
      picks.push({ ...row, quantity })
      left -= quantity
      if (!left) break
    }
    ensure(!left, 'Not enough released, unexpired stock.')
  }
  return picks
}
export const pickText = (lines?: Allocation[]) =>
  lines?.map((x) => x.code + ' × ' + x.quantity + (x.expiry ? ' · ' + x.expiry : '')).join(' / ')
