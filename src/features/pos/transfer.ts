import { ensure, integer, perform, read, save } from '../../shared/storage'
import { allocate, type Allocation } from '../inventory/lots'
import { journal, record } from '../inventory/stock'
import { pendingSales } from './register'
import { reversals } from './station'
import { closed } from '../finance/books'

type CashLine = {
  id: string
  shift: string
  at: number
  sale: number
  units: Record<string, number>
  allocations: Allocation[]
}
type Bundle = { version: 1; outlet: string; rows: CashLine[] }
export function exportSales(outlet: string) {
  const reversed = reversals()
  return JSON.stringify({
    version: 1,
    outlet,
    rows: pendingSales()
      .filter((x) => x.outlet === outlet && !reversed.has(x.id))
      .map(({ id, shift, sale, units, allocations, at }) => ({ id, shift, sale, units, allocations, at })),
  })
}
function parse(source: string, outlet: string): CashLine[] {
  ensure(source.length <= 200000, 'Use a receipt file under 200 KB.')
  const value: Bundle = JSON.parse(source)
  ensure(
    value?.version === 1 &&
      value.outlet === outlet &&
      Array.isArray(value.rows) &&
      value.rows.length &&
      value.rows.length <= 10,
    'Select the matching outlet and a non-empty receipt export.',
  )
  const ids = new Set([...journal().map((x) => x.id), ...read<string[]>('importedSales', [])])
  for (const row of value.rows) {
    ensure(
      row &&
        typeof row.id === 'string' &&
        /^[0-9a-f]{8}$/i.test(row.id) &&
        typeof row.shift === 'string' &&
        /^SH-[A-F0-9]{8}$/.test(row.shift),
      'Invalid receipt identifiers.',
    )
    ensure(!ids.has(row.id), 'Duplicate receipt · ' + row.id)
    ids.add(row.id)
    ensure(
      Number.isSafeInteger(row.at) &&
        row.at > 0 &&
        row.at <= Date.now() + 60000 &&
        new Date(row.at + 19800000).toISOString().slice(0, 10) > closed(),
      'Check receipt date and closed periods.',
    )
    ensure(
      row.units &&
        typeof row.units === 'object' &&
        !Array.isArray(row.units) &&
        integer(row.sale) &&
        row.sale <= 25000 &&
        Array.isArray(row.allocations),
      'Invalid offline cash sale.',
    )
    let gross = 0
    for (const [key, delta] of Object.entries(row.units)) {
      const product = window.BimContent.products[+key]
      ensure(
        String(+key) === key && product && typeof delta === 'number' && integer(-delta),
        'Check the receipt quantities.',
      )
      gross -= product.price * delta
    }
    ensure(gross === row.sale, 'Catalog prices conflict · ' + row.id)
  }
  return value.rows
}
export function previewSales(source: string, outlet: string) {
  const rows = parse(source, outlet)
  return { count: rows.length, amount: rows.reduce((n, x) => n + x.sale, 0) }
}
const signature = (rows: Allocation[]) =>
  JSON.stringify(rows.map((r) => [r.sku, r.code, r.quantity, r.expiry]))
export function importSales(source: string, outlet: string) {
  const c = window.BimContent
  const rows = parse(source, outlet)
  perform('Transfer offline cash', outlet + ' · ' + rows.map((x) => x.id).join(', '), () => {
    for (const r of rows) {
      const quantities = Object.fromEntries(Object.entries(r.units).map(([k, n]) => [k, -n]))
      const allocations = allocate(c, quantities, outlet)
      ensure(signature(allocations) === signature(r.allocations), 'Lot allocation conflict · ' + r.id)
      record(c.products.length, {
        outlet,
        sale: r.sale,
        method: 'Cash',
        paid: r.sale,
        units: r.units,
        prices: Object.fromEntries(Object.keys(quantities).map((k) => [k, c.products[+k].price])),
        allocations,
        note: 'Till transfer · ' + r.shift + ' · ' + r.id + ' · ' + new Date(r.at).toISOString(),
      })
    }
    save('importedSales', [...read<string[]>('importedSales', []), ...rows.map((x) => x.id)])
  })
}
