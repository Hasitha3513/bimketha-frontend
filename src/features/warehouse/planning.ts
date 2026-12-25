import { ensure, integer, read, save, perform, today, uid } from '../../shared/storage.ts'
import { purchases, runs } from './supply.ts'
import { assignments } from '../admin/assignments.ts'
import { validDate } from '../operations/authority.ts'

type Spec = { id: string; sku: number; name: string; unit: string; grams: number }
export const specs = () => read<Spec[]>('bulkSpecs', [])
export function specify(sku: number, name: string, unit: string, grams: number) {
  ensure(
    window.BimContent.products[sku] && name.trim() && ['kg', 'g'].includes(unit) && integer(grams),
    'Check product, mass unit and pack grams.',
  )
  const id = uid('SPEC')
  perform('Bulk specification', id, () => save('bulkSpecs', [{ id, sku, name, unit, grams }, ...specs()]))
  return id
}
type Slot = {
  id: string
  run: string
  machine: string
  worker: string
  date: string
  start: number
  end: number
}
export const slots = () => read<Slot[]>('packSlots', [])
export function schedule(
  run: string,
  machine: string,
  worker: string,
  date: string,
  start: number,
  end: number,
) {
  machine = machine.trim().toUpperCase()
  const batches = runs(),
    row = batches.find((r) => r.id === run)
  const parent = purchases().find((x) => x.id === row?.parent)
  ensure(
    row?.status === 'Reserved' &&
      parent &&
      machine &&
      validDate(date) &&
      date >= today() &&
      date <= parent.expiry,
    'Check reserved run, machine and source expiry.',
  )
  ensure(
    integer(start, 0) && integer(end) && end > start && end <= 1440,
    'Enter minutes after midnight within the same day.',
  )
  ensure(
    assignments().some((a) => a.active && a.role === 'Packaging' && a.id === worker),
    'Select active packaging staff.',
  )
  const current = new Map<string, Slot>()
  for (const s of slots())
    if (!current.has(s.run) && batches.some((b) => b.id === s.run && b.status === 'Reserved'))
      current.set(s.run, s)
  ensure(
    !Array.from(current.values()).some(
      (s) =>
        s.date === date &&
        s.start < end &&
        s.end > start &&
        (s.worker === worker || s.machine === machine) &&
        (s.run !== run ||
          (s.worker === worker && s.machine === machine && s.start === start && s.end === end)),
    ),
    'Duplicate or conflicting machine or staff reservation.',
  )
  const id = uid('PLAN')
  perform('Schedule run', run, () =>
    save('packSlots', [{ id, run, machine, worker, date, start, end }, ...slots()]),
  )
}
type Bin = { name: string; zone: string; capacity: number }
export const bins = () => read<Bin[]>('warehouseBins', [])
export const binName = (s: string) => s.trim().toUpperCase()
export function occupancy(name: string) {
  const batches = runs()
  return purchases()
    .filter((p) => binName(p.bin) === binName(name) && p.status !== 'Returned')
    .reduce(
      (n, p) =>
        n +
        (p.status === 'Available'
          ? p.left +
            batches
              .filter((b) => b.parent === p.id && b.status === 'Reserved')
              .reduce((m, b) => m + b.grams, 0)
          : p.grams),
      0,
    )
}
export function bin(zone: string, name: string, capacity: number) {
  name = binName(name)
  ensure(
    zone.trim() &&
      name &&
      integer(capacity) &&
      capacity >= occupancy(name) &&
      !bins().some((b) => b.name === name),
    'Check bin capacity or duplicate.',
  )
  perform('Register bin', name, () => save('warehouseBins', [{ zone, name, capacity }, ...bins()]))
}
export function fit(name: string, grams: number) {
  const b = bins().find((x) => x.name === binName(name))
  if (b) ensure(occupancy(name) + grams <= b.capacity, 'Bin capacity exceeded.')
}
export function relocate(id: string, name: string) {
  const list = purchases(),
    p = list.find((x) => x.id === id)
  name = binName(name)
  ensure(
    p &&
      p.status === 'Available' &&
      p.left > 0 &&
      binName(p.bin) !== name &&
      bins().some((b) => b.name === name),
    'Select an available lot and a different registered bin.',
  )
  const reserved = runs()
    .filter((r) => r.parent === id && r.status === 'Reserved')
    .reduce((n, r) => n + r.grams, 0)
  fit(name, p.left + reserved)
  perform('Move bulk lot', p.lot + ' · ' + p.bin + ' → ' + name, () => {
    p.bin = name
    save('purchases', list)
  })
}
