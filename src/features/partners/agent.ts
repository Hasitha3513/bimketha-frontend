import { activeUser, customers, inactive } from '../account/profiles.ts'
import { approved, allOrders, type Order } from '../orders/fulfillment.ts'
import { ensure, read, save, integer, perform, uid, today } from '../../shared/storage.ts'
import { allocate } from '../inventory/lots.ts'
import { record } from '../inventory/stock.ts'
import { staff } from '../admin/assignments.ts'
import { leads } from './directory.ts'

type Request = {
  id: string
  agent: string
  kind: string
  sku: number
  qty: number
  buyer: string
  note: string
  state: string
  movement?: string
  proof?: string
  order?: string
}
export const requests = () => read<Request[]>('agentRequests', [])
export function agentRequest(kind: string, sku: number, qty: number, note: string, buyer = '') {
  const u = activeUser()
  ensure(
    u && approved(u, 0) && integer(qty) && note.trim() && ['Sample', 'Assist', 'Expense'].includes(kind),
    'Check agent, amount and evidence.',
  )
  if (kind === 'Assist')
    ensure(
      buyer !== u.ref && customers().some((c) => c.ref === buyer && !inactive(c.ref)),
      'Check customer code and consent.',
    )
  if (kind !== 'Expense') allocate(window.BimContent, { [sku]: qty })
  const list = requests()
  ensure(
    !list.some((r) => r.kind === kind && r.agent === u.ref && r.note === note),
    'Duplicate request evidence.',
  )
  const id = uid('AG')
  perform(
    'Agent ' + kind,
    id,
    () =>
      save('agentRequests', [
        { id, agent: u.ref, kind, sku, qty, buyer: kind === 'Assist' ? buyer : '', note, state: 'Pending' },
        ...list,
      ]),
    u.ref,
  )
  return id
}
export function reviewAgent(id: string, step: string, proof: string) {
  const rows = requests(),
    r = rows.find((x) => x.id === id)
  ensure(
    staff() === undefined &&
      r &&
      proof.trim() &&
      customers().some((c) => c.ref === r.agent && approved(c, 0)),
    'Head office, active agent and proof required.',
  )
  const next =
    r.state === 'Pending'
      ? ['Approved', 'Rejected']
      : r.kind === 'Sample' && r.state === 'Approved'
        ? ['Issued']
        : r.state === 'Issued'
          ? ['Returned']
          : []
  ensure(next.includes(step), 'Check current request status.')
  perform('Agent ' + step, id + ' · ' + proof, () => {
    if (step === 'Issued' || step === 'Returned') {
      const c = window.BimContent
      const prior = journal().find((m) => m.id === r.movement)
      ensure(step === 'Issued' || prior?.allocations, 'Missing original sample lot.')
      const m = record(c.products.length, {
        note: id + ' ' + step,
        units: { [r.sku]: step === 'Issued' ? -r.qty : r.qty },
        allocations: step === 'Issued' ? allocate(c, { [r.sku]: r.qty }) : prior!.allocations,
      })
      if (step === 'Issued') r.movement = m.id
    }
    r.state = step
    r.proof = proof
    save('agentRequests', rows)
  })
}
import { journal } from '../inventory/stock.ts'
export function handoffs() {
  const user = activeUser()
  return requests().filter(
    (r) =>
      r.kind === 'Assist' &&
      r.state === 'Approved' &&
      user?.ref === r.buyer &&
      customers().some((c) => c.ref === r.agent && approved(c, 0)),
  )
}
export function confirmHandoff(id: string, order: Order) {
  const r = handoffs().find((x) => x.id === id)
  ensure(
    r && order.items[r.sku] === r.qty && order.benefits?.agent === r.agent,
    'Check buyer, bag and approved agent code.',
  )
  save(
    'agentRequests',
    requests().map((x) => (x.id === id ? { ...x, state: 'Ordered', order: order.id } : x)),
  )
}
export function leaders(from: string, to: string) {
  ensure(from && from <= to, 'Check reporting period.')
  const totals = new Map<string, number>()
  for (const { order: o } of allOrders()) {
    const b = o.benefits,
      date = new Date((o.at || 0) + 19800000).toISOString().slice(0, 10)
    if (
      o.stage !== 3 ||
      !b?.agent ||
      date < from ||
      date > to ||
      o.claim?.state === 'Refunded' ||
      o.cancellation?.status === 'Cancelled'
    )
      continue
    totals.set(b.agent, (totals.get(b.agent) || 0) + (b.eligible ?? o.amount))
  }
  const sorted = [...totals].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  return sorted.map(([agent, sales]) => ({ agent, sales, rank: sorted.findIndex((x) => x[1] === sales) + 1 }))
}
export function suggestions() {
  const u = activeUser()
  ensure(u && approved(u, 0), 'Active agent required.')
  return leads(u.ref).filter(
    (l) =>
      ['New', 'Contacted'].includes(l.phase) &&
      l.due <= today() &&
      !read<string[]>('dismissed.' + u.ref, []).includes(l.id + l.due),
  )
}
export function dismiss(id: string) {
  const l = suggestions().find((x) => x.id === id)
  ensure(l, 'Refresh recommendations.')
  const key = 'dismissed.' + activeUser()!.ref
  save(key, [l.id + l.due, ...read<string[]>(key, [])])
}
