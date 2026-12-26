import { ensure, integer, perform, read, save, today, uid } from '../../shared/storage.ts'
import { staff } from '../admin/assignments.ts'
import { identity, canReview } from '../operations/authority.ts'
import { statements } from './reconciliation.ts'
import { aging } from './operations.ts'
import { raise, decide, journals } from './books.ts'
import { transfers } from '../partners/network.ts'

type Dispute = {
  id: string
  statement: string
  amount: number
  note: string
  by: string
  state: string
  history: string[]
}
export const disputes = () => read<Dispute[]>('disputes', [])
export function settlement(id: string) {
  const row = statements().find((s) => s.id === id && s.state === 'Approved')
  ensure(row, 'Select an approved statement.')
  return (
    row.net -
    row.deduction +
    disputes()
      .filter((d) => d.statement === id && d.state === 'Approved')
      .reduce((n, d) => n + d.amount, 0)
  )
}
function maker() {
  const a = staff()
  ensure(a === undefined || a?.role === 'Finance operator', 'Finance operator required.')
}
export function dispute(statement: string, amount: number, note: string) {
  maker()
  settlement(statement)
  ensure(
    integer(Math.abs(amount)) &&
      note.trim() &&
      !disputes().some((d) => d.statement === statement && d.state !== 'Rejected'),
    'Check adjustment, duplicate or evidence.',
  )
  const id = uid('CASE')
  perform('Dispute', id, () =>
    save('disputes', [
      { id, statement, amount, note, by: identity(), state: 'Open', history: [] },
      ...disputes(),
    ]),
  )
  return id
}
export function investigate(id: string, state: string, note: string) {
  const rows = disputes(),
    d = rows.find((x) => x.id === id)
  ensure(
    d &&
      canReview(id, d.by) &&
      note.trim() &&
      (d.state === 'Open'
        ? state === 'Investigating'
        : d.state === 'Investigating' && ['Approved', 'Rejected'].includes(state)),
    'Check independent reviewer, evidence and current stage.',
  )
  d.state = state
  d.history.push([today(), identity(), state, note].join(' · '))
  perform('Dispute ' + state, id, () => save('disputes', rows), identity())
}
type Cash = { id: string; ref: string; delta: number; category: string; evidence: string }
export const cashRows = () =>
  read<Cash[]>('petty', []).map((c) => ({ ...c, entry: journals().find((j) => j.id === c.id) }))
export const float = () => cashRows().reduce((n, r) => n + (r.entry?.status === 'Approved' ? r.delta : 0), 0)
export function voucher(ref: string, category: string, delta: number, evidence: string) {
  maker()
  ref = ref.trim().toUpperCase()
  ensure(
    ref &&
      category.trim() &&
      integer(Math.abs(delta)) &&
      evidence.trim() &&
      !cashRows().some((x) => x.ref === ref),
    'Check reference, category, amount and evidence.',
  )
  const reserved = cashRows()
    .filter((r) => r.entry?.status === 'Pending' && r.delta < 0)
    .reduce((n, r) => n + r.delta, 0)
  ensure(float() + reserved + delta >= 0, 'Insufficient free petty cash.')
  return perform('Demo petty voucher', ref, () => {
    const desc = [ref, category, evidence].join(' · ')
    const id =
      delta > 0 ? raise(desc, 'Cash', 'Bank', delta) : raise(desc, 'Operating expense', 'Cash', -delta)
    save('petty', [{ id, ref, category, delta, evidence }, ...read<Cash[]>('petty', [])])
    return id
  })
}
export function reviewVoucher(id: string, ok: boolean, note: string) {
  ensure(cashRows().some((x) => x.id === id) && note.trim(), 'Check voucher and decision reason.')
  decide(id, ok, note)
}
type Limit = { party: string; amount: number; at: number }
export const limits = () => read<Limit[]>('advisoryLimits', [])
export function limit(party: string, amount: number) {
  ensure(staff() === undefined && party.trim() && integer(amount, 0), 'Choose a party and advisory limit.')
  perform('Advisory credit', party, () =>
    save('advisoryLimits', [{ party, amount, at: Date.now() }, ...limits()]),
  )
}
export function statement(party: string) {
  const docs = aging().filter((x) => x.party === party && x.type === 'Invoice' && x.state !== 'Rejected')
  const outstanding = docs.reduce((n, d) => n + (d.state === 'Approved' ? d.open : 0), 0)
  const pending = docs.reduce((n, d) => n + (d.state === 'Pending' ? d.open : 0), 0)
  const commitments = transfers()
    .filter(
      (t) =>
        (t.to === party || (t.to === 'Trade' && t.owner === party)) &&
        ['Accepted', 'Sent', 'Received'].includes(t.state) &&
        !docs.some((d) => d.ref === t.id),
    )
    .reduce((n, t) => n + t.total, 0)
  const cap = limits().find((x) => x.party === party)?.amount
  return {
    docs,
    outstanding,
    pending,
    commitments,
    cap,
    remaining: cap === undefined ? undefined : cap - outstanding - pending - commitments,
  }
}
