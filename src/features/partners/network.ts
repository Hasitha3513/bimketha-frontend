import { allocate, type Allocation } from '../inventory/lots.ts'
import { ensure, integer, perform, read, save, uid } from '../../shared/storage.ts'
import { customers, activeUser, inactive } from '../account/profiles.ts'
import { applications, approved } from '../orders/fulfillment.ts'
import { record, availableUnits } from '../inventory/stock.ts'
export type Outlet = { id: string; owner: string; name: string; active: boolean; paused?: boolean; staff: string[] }
export type Transfer = {
  allocations?: Allocation[]
  id: string
  owner: string
  to: string
  sku: number
  units: number
  total: number
  state: 'Requested' | 'Quoted' | 'Accepted' | 'Sent' | 'Received' | 'Declined'
}
export const outlets = () => read<Outlet[]>('outlets', [])
export const transfers = () => read<Transfer[]>('transfers', [])
export const status = () => read<Record<string, string>>('applications', {})
export function review(ref: string, index: number, decision: string) {
  const user = customers().find((x) => x.ref === ref)
  ensure(
    user &&
      applications(user)[index] &&
      status()[ref + index] !== decision &&
      (decision !== 'Approved' || !inactive(ref)) &&
      ['Approved', 'Rejected', 'Suspended', 'Pending'].includes(decision),
    'Unknown application.',
  )
  const role = applications(user)[index].role
  perform('Membership ' + decision, ref + ' · ' + role, () => {
    save('applications', { ...status(), [ref + index]: decision })
    if (role === 1) {
      const list = outlets()
      for (const row of list.filter((x) => x.owner === ref)) row.active = decision === 'Approved' && !row.paused
      if (decision === 'Approved' && !list.some((x) => x.owner === ref))
        list.push({
          owner: ref,
          id: uid('OUT'),
          name: user.name + ' · Outlet 1',
          active: true,
          staff: ['Counter'],
        })
      save('outlets', list)
    }
  })
}
export function newOutlet(owner: string, name: string) {
  name = name.trim()
  const p = customers().find((x) => x.ref === owner)
  ensure(
    p && approved(p, 1) && name.trim() && !outlets().some((x) => x.name.trim().toLowerCase() === name.toLowerCase()),
    'Check outlet name and franchise approval.',
  )
  perform('New outlet', name, () =>
    save('outlets', [...outlets(), { owner, id: uid('OUT'), name, active: true, staff: ['Counter'] }]),
  )
}
export function pauseOutlet(id: string, paused: boolean, reason: string) {
  const list = outlets()
  const outlet = list.find(o => o.id === id)
  const owner = customers().find(u => u.ref === outlet?.owner)
  ensure(outlet && owner && approved(owner, 1) && !!outlet.paused !== paused && reason.trim(),
    'Check membership, current outlet status and reason.')
  outlet.paused = paused
  outlet.active = !paused
  perform(paused ? 'Outlet paused' : 'Outlet resumed', id + ' · ' + reason.trim(), () => save('outlets', list))
}
export function newStaff(id: string, name: string) {
  name = name.trim()
  const list = outlets(),
    outlet = list.find((x) => x.id === id)
  ensure(
    outlet?.active && outlet.owner === activeUser()?.ref && name.trim() && !outlet.staff.some(x => x.trim().toLowerCase() === name.toLowerCase()),
    'Check outlet access and staff name.',
  )
  outlet.staff.push(name)
  perform('New cashier', name, () => save('outlets', list), outlet.owner)
}
function verify(to: string, owner: string) {
  const user = customers().find((x) => x.ref === owner)
  ensure(
    user &&
      approved(user, to === 'Trade' ? 2 : 1) &&
      (to === 'Trade' || outlets().some((o) => o.id === to && o.owner === owner && o.active)),
    'Approval is required for this workspace.',
  )
}
export function requestStock(to: string, sku: number, units: number) {
  const owner = activeUser()?.ref || ''
  verify(to, owner)
  ensure(
    integer(units) && window.BimContent.products[sku] && (to !== 'Trade' || units >= 10),
    'Trade minimum is 10 units. Check the selected product and quantity.',
  )
  const row: Transfer = { id: uid('TR'), owner, to, sku, units, total: 0, state: 'Requested' }
  perform('Stock request', row.id, () => save('transfers', [row, ...transfers()]), owner)
}
export function routeStock(id: string, next: Transfer['state'], amount = 0) {
  const list = transfers(),
    item = list.find((x) => x.id === id)
  ensure(item, 'Unknown request.')
  verify(item.to, item.owner)
  const from = item.state,
    member = next === 'Accepted' || next === 'Received'
  ensure(!member || item.owner === activeUser()?.ref, 'Only the requesting partner can do this.')
  const sequence = ['Requested', 'Quoted', 'Accepted', 'Sent', 'Received']
  ensure(
    sequence.includes(from) &&
      (next === 'Declined' ? sequence.indexOf(from) < 3 : sequence[sequence.indexOf(from) + 1] === next),
    'The request has already moved.',
  )
  if (next === 'Quoted') {
    ensure(integer(amount), 'Enter the quoted total.')
    item.total = amount
  }
  perform(
    'Stock · ' + next,
    id,
    () => {
      const c = window.BimContent
      if (next === 'Sent') {
        ensure(availableUnits(c)[item.sku] >= item.units, 'Insufficient released stock.')
        item.allocations = allocate(c, { [item.sku]: item.units })
        record(c.products.length, {
          allocations: item.allocations,
          note: 'Dispatch ' + id,
          units: { [item.sku]: -item.units },
        })
      }
      if (next === 'Received' && item.to !== 'Trade')
        record(c.products.length, {
          note: 'Receipt ' + id,
          allocations: item.allocations,
          units: { [item.sku]: item.units },
          outlet: item.to,
        })
      item.state = next
      save('transfers', list)
    },
    member ? item.owner : undefined,
  )
}
type Lead = { id: string; name: string; due: string; phase: string; note: string }
export const leads = (owner: string) => read<Lead[]>('leads.' + owner, [])
export function lead(id: string, name: string, due: string, phase: string, note: string) {
  const user = activeUser()
  name = name.trim()
  ensure(['New','Contacted','Won','Lost'].includes(phase) && /^\d{4}-\d{2}-\d{2}$/.test(due) &&
    Number.isFinite(Date.parse(due)) && new Date(due).toISOString().slice(0,10) === due,
    'Check follow-up date and stage.')
  ensure(user && approved(user, 0) && name && due, 'Check access and contact details.')
  const list = leads(user.ref)
  ensure(!id || list.some((x) => x.id === id), 'Unknown lead.')
  perform(
    'Sales follow-up',
    phase,
    () =>
      save('leads.' + user.ref, [
        { id: id || uid('LEAD'), name, due, phase, note },
        ...list.filter((x) => x.id !== id),
      ]),
    user.ref,
  )
}
