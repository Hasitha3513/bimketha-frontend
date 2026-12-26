import type { Movement } from '../inventory/stock.ts'

// Render only immutable sale evidence. Older reversals stored just a link
// and net movement, and the original may belong to a different trading day.
export function breakdown(row: Movement, history: Movement[]) {
  const source = row.reversed
    ? history.find(m => m.id === row.reversed && m.outlet === row.outlet && m.sale === -Number(row.sale))
    : undefined
  const prices = row.prices ?? source?.prices
  const discount = row.discount ?? source?.discount
  const points = row.points ?? source?.points
  const lines = Object.entries(row.units).map(([sku, n]) => {
    const price = prices?.[sku]
    return { sku, units: -n, amount: price === undefined ? undefined : -n * price }
  })
  const gross = lines.length && lines.every(l => l.amount !== undefined)
    ? lines.reduce((sum, line) => sum + line.amount!, 0) : undefined
  const sign = row.reversed ? 1 : -1
  const adjustment = (value?: number) => value ? sign * value : value
  const reconciled = gross !== undefined && discount !== undefined && points !== undefined &&
    gross + sign * (discount + points) === row.sale
  return { lines, gross, discount: adjustment(discount), points: adjustment(points), reconciled }
}
