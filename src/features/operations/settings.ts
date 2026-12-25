import { ensure, read, save, uid, perform, today } from '../../shared/storage.ts'
import { identity, validDate, canReview } from './authority.ts'
import { staff } from '../admin/assignments.ts'

type Setting = {
  id: string
  zone: string
  from: string
  by: string
  status: string
  reviewer?: string
  reason?: string
}
export const settingsHistory = () => read<Setting[]>('reportClock', [])
export const reportZone = () =>
  settingsHistory().find((x) => x.status === 'Approved' && x.from <= today())?.zone ||
  Intl.DateTimeFormat().resolvedOptions().timeZone
export const localTime = (at: number) => new Date(at).toLocaleString('en-GB', { timeZone: reportZone() })
export function clockDraft(zone: string, from: string) {
  ensure(
    staff() === undefined && validDate(from) && from >= today() && zone.trim(),
    'Head office and a valid effective date required.',
  )
  new Intl.DateTimeFormat('en', { timeZone: zone })
  const id = uid('CLK')
  perform('Reporting clock draft', id, () =>
    save('reportClock', [{ id, zone, from, by: identity(), status: 'Draft' }, ...settingsHistory()]),
  )
  return id
}
export function clockDecision(id: string, status: string, reason: string) {
  const list = settingsHistory(),
    row = list.find((x) => x.id === id)
  ensure(row && reason.trim(), 'Check draft and reason.')
  if (status === 'Pending')
    ensure(row.status === 'Draft' && row.by === identity() && staff() === undefined, 'Original maker only.')
  else {
    ensure(
      ['Approved', 'Rejected'].includes(status) && row.status === 'Pending' && canReview(id, row.by),
      'Independent authorized review required.',
    )
    row.reviewer = identity()
  }
  row.status = status
  row.reason = reason
  perform('Report zone ' + status, id, () => save('reportClock', list), identity())
}
