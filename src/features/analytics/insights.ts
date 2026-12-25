import { staff } from '../admin/assignments.ts'
import { ensure, perform, read, save, today, uid } from '../../shared/storage.ts'
import { validDate } from '../operations/authority.ts'
import { journal } from '../inventory/stock.ts'
import { allOrders } from '../orders/fulfillment.ts'
import { aging } from '../finance/operations.ts'

export function insights(from: string, to: string) {
  ensure(
    staff() === undefined && validDate(from) && validDate(to) && from <= to,
    'Head office and valid dates required.',
  )
  const inRange = (d: string) => d >= from && d <= to
  const within = (at: number) => inRange(new Date(at + 19800000).toISOString().slice(0, 10))
  const daily = read<Record<string, Record<string, number>>>('dailyEngagement', {})
  const counts: Record<string, number> = { visit: 0, bag: 0, checkout: 0 }
  for (const [key, row] of Object.entries(daily))
    if (inRange(key)) {
      for (const [event, hits] of Object.entries(row)) counts[event] = (counts[event] || 0) + hits
    }
  const pos = journal()
    .filter((m) => m.sale && within(m.at))
    .reduce((n, m) => n + m.sale!, 0)
  const web = allOrders()
    .filter(
      ({ order: o }) => o.at && within(o.at) && [1, 2, 3].includes(o.stage) && o.claim?.state !== 'Refunded',
    )
    .reduce(
      (n, { order: o }) => n + o.amount + (o.benefits?.credit || 0) + (o.benefits?.giftCard?.amount || 0),
      0,
    )
  const overdue = aging()
    .filter((d) => d.type === 'Invoice' && d.state === 'Approved' && d.late && d.open)
    .map((d) => d.ref)
  const suggestion = overdue.length
    ? 'Review overdue invoices in Finance'
    : pos < 0
      ? 'Review reversals in POS'
      : 'Compare channel totals to the sales register'
  return { from, to, counts, pos, web, overdue, suggestion }
}
type Follow = { id: string; at: string; report: ReturnType<typeof insights>; note: string }
export const followups = () => read<Follow[]>('executiveNotes', [])
export function follow(report: ReturnType<typeof insights>, note: string) {
  ensure(
    note.trim() && JSON.stringify(insights(report.from, report.to)) === JSON.stringify(report),
    'Refresh the report and enter a follow-up.',
  )
  perform('Executive follow-up', report.suggestion, () =>
    save('executiveNotes', [{ id: uid('NOTE'), at: today(), report, note }, ...followups()]),
  )
}
