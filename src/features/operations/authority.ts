import { assignments, staff } from '../admin/assignments.ts'
import { ensure, operator, perform, read, save, today, uid } from '../../shared/storage.ts'

type Grant = {
  id: string
  ref: string
  reviewer: string
  from: string
  until: string
  by: string
  reason: string
  revoked?: boolean
}
export const grants = () => read<Grant[]>('reviewAssignments', [])
export const identity = () => staff()?.id || operator()
export function validDate(date: string) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(date) &&
    Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date
  )
}
export function delegate(ref: string, reviewer: string, from: string, until: string, reason: string) {
  const rows = grants()
  ensure(
    staff() === undefined && ref.trim() && reason.trim(),
    'Head office must provide a reference and evidence.',
  )
  ensure(validDate(from) && validDate(until) && until >= from && until >= today(), 'Check assignment dates.')
  const records = ['journals', 'franchiseStatements', 'disputes', 'reportClock'].flatMap((key) =>
    read<{ id: string; by: string; state?: string; status?: string }[]>(key, []),
  )
  ensure(
    records.some(
      (x) =>
        x.id === ref &&
        x.by !== reviewer &&
        ['Pending', 'Open', 'Investigating'].includes(x.state || x.status || ''),
    ),
    'Choose a pending transaction and independent reviewer.',
  )
  ensure(
    assignments().some((x) => x.active && x.id === reviewer && x.role === 'Finance reviewer'),
    'Choose an active reviewer.',
  )
  ensure(
    !rows.some((x) => x.ref === ref && !x.revoked && x.until >= from && x.from <= until),
    'Overlapping delegation.',
  )
  const id = uid('DEL')
  perform('Assign review', ref, () =>
    save('reviewAssignments', [{ id, ref, reviewer, from, until, reason, by: identity() }, ...rows]),
  )
  return id
}
export function revoke(id: string) {
  const rows = grants(),
    g = rows.find((x) => x.id === id)
  ensure(staff() === undefined && g && !g.revoked, 'Check current delegation.')
  g.revoked = true
  perform('Revoke review', id, () => save('reviewAssignments', rows))
}
export function canReview(ref: string, maker: string) {
  const a = staff()
  if (a === null || identity() === maker) return false
  const active = grants().filter((g) => g.ref === ref && !g.revoked)
  if (!active.length) return !a || a.role === 'Finance reviewer'
  return active.some((g) => g.reviewer === a?.id && g.from <= today() && g.until >= today())
}
