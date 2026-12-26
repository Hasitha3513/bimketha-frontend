import { staff } from '../admin/assignments.ts'
import { outlets } from '../partners/network.ts'
import { inactive } from '../account/profiles.ts'
import { record } from '../inventory/stock.ts'
import { lotStock, canDispatch, type Allocation } from '../inventory/lots.ts'
import { ensure, integer, read, save, uid, perform } from '../../shared/storage.ts'
import { identity } from './authority.ts'

type Correction = {
  id: string
  ref: string
  outlet: string
  lot: Allocation
  delta: number
  maker: string
  state: string
  events: { by: string; at: number; note: string; state: string; movement?: string }[]
}
export const corrections = () => read<Correction[]>('outletCorrections', [])
export const lotId = (l: Allocation) => JSON.stringify([l.sku, l.code, l.expiry, l.batchId])
export const branchOpen = (id: string) => outlets().some((o) => o.id === id && o.active && !inactive(o.owner))
function move(r: Correction, delta: number, outlet: string) {
  return record(window.BimContent.products.length, {
    outlet,
    note: r.id + ' · ' + r.ref,
    units: { [r.lot.sku]: delta },
    allocations: [{ ...r.lot, quantity: Math.abs(delta) }],
  }).id
}
export function report(
  outlet: string,
  key: string,
  delta: number,
  damage: boolean,
  ref: string,
  note: string,
) {
  const actor = staff(),
    rows = corrections(),
    lot = lotStock(window.BimContent, outlet).find((l) => lotId(l) === key)
  ensure(
    branchOpen(outlet) &&
      (!actor ? actor === undefined : actor.role === 'Outlet manager' && actor.outlet === outlet),
    'Select your active outlet.',
  )
  ref = ref.trim().toUpperCase()
  ensure(
    lot && integer(Math.abs(delta)) && (!damage || delta < 0) && lot.quantity + delta >= 0,
    'Check lot and quantity.',
  )
  ensure(
    ref && note.trim() && !rows.some((r) => r.ref === ref),
    'Unique adjustment reference and reason required.',
  )
  const state = damage ? 'Quarantined' : 'Pending',
    maker = identity()
  const row: Correction = { id: uid('ADJ'), outlet, lot, ref, state, delta, maker, events: [] }
  return perform(
    'Outlet ' + state,
    ref,
    () => {
      row.events.push({
        by: maker,
        at: Date.now(),
        state,
        note,
        movement: damage ? move(row, delta, outlet) : undefined,
      })
      save('outletCorrections', [row, ...rows])
      return row.id
    },
    maker,
  )
}
export const nextSteps: Record<string, string[]> = {
  Pending: ['Reject', 'Approve'],
  Quarantined: ['Return to HQ'],
  'Return to HQ': ['Received at HQ'],
  'Received at HQ': ['Discard', 'Release inspected units'],
}
export function resolve(id: string, step: string, note: string) {
  const rows = corrections(),
    r = rows.find((x) => x.id === id),
    by = identity()
  ensure(
    staff() === undefined && r && by !== r.maker && note.trim() && nextSteps[r.state]?.includes(step),
    'Independent head office review and evidence required.',
  )
  perform(
    'Outlet ' + step,
    id,
    () => {
      let movement: string | undefined
      if (step === 'Approve') {
        const lot = lotStock(window.BimContent, r.outlet).find((l) => lotId(l) === lotId(r.lot))
        ensure(
          branchOpen(r.outlet) && lot && lot.quantity === r.lot.quantity && lot.quantity + r.delta >= 0,
          'Lot balance changed. Reject and recount.',
        )
        movement = move(r, r.delta, r.outlet)
      }
      if (step === 'Release inspected units') {
        ensure(canDispatch([r.lot], window.BimContent), 'Check expiry or recall.')
        movement = move(r, -r.delta, 'HQ')
      }
      r.state = step
      r.events.push({ by, at: Date.now(), note, state: step, movement })
      save('outletCorrections', rows)
    },
    by,
  )
}
