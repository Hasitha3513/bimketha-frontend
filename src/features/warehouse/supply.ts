import {specs,fit} from './planning.ts'
import { ensure, integer, perform, read, save, today, uid } from '../../shared/storage.ts'
import { record } from '../inventory/stock.ts'

export type Purchase = {
  spec?:string
  id: string
  supplier: string
  sku: number
  grams: number
  cost: number
  lot: string
  expiry: string
  bin: string
  at: number
  left: number
  status: 'Ordered' | 'Inspection' | 'Available' | 'Returned' | 'Rejected'
}
export type Run = {
  id: string
  parent: string
  sku: number
  label: string
  grams: number
  size: number
  count: number
  waste: number
  rejects: number
  materials: number
  cost: number
  status: 'Reserved' | 'Quality review' | 'Released' | 'Rejected' | 'Cancelled' | 'Recalled'
  at: number
  reason?: string
}
type Supplier = { id: string; name: string; contact: string }
export const suppliers = () => read<Supplier[]>('suppliers', [])
export const purchases = () => read<Purchase[]>('purchases', [])
export const runs = () => read<Run[]>('batches', [])
export const pouches = () => read('pouches', 0)
export function supplier(name: string, contact: string) {
  name = name.trim()
  ensure(
    name && !suppliers().some((v) => v.name.toLowerCase() === name.toLowerCase()),
    'Enter a unique supplier name.',
  )
  perform('Supplier', name, () => save('suppliers', [{ id: uid('SUP'), name, contact }, ...suppliers()]))
}
export function buy(id: string, sku: number, grams: number, cost: number) {
  const vendor = suppliers().find((v) => v.id === id)
  ensure(
    vendor && window.BimContent.products[sku] && integer(grams) && integer(cost),
    'Check supplier, product, weight and total cost.',
  )
  const po: Purchase = {
    spec:specs().find(s=>s.sku===sku)?.id,
    id: uid('PO'),
    at: Date.now(),
    sku,
    grams,
    cost,
    supplier: vendor.name,
    lot: '',
    bin: '',
    left: 0,
    expiry: '',
    status: 'Ordered',
  }
  perform('Purchase order', po.id, () => save('purchases', [po, ...purchases()]))
  return po.id
}
export function receive(id: string, lot: string, bin: string, expiry: string) {
  const list = purchases(),
    p = list.find((x) => x.id === id)
  lot = lot.trim().toUpperCase()
  ensure(
    p?.status === 'Ordered' &&
      lot &&
      bin.trim() &&
      expiry >= today() &&
      Number.isFinite(Date.parse(expiry)) &&
      new Date(expiry).toISOString().slice(0, 10) === expiry,
    'Check open order, lot, bin and expiry.',
  )
  ensure(!list.some((x) => x.lot === lot) && !runs().some((x) => x.label === lot), 'Duplicate lot.')
  fit(bin,p.grams)
  Object.assign(p, { lot, bin, expiry, status: 'Inspection' })
  perform('Goods received', id + ' · ' + lot, () => save('purchases', list))
}
export function inspect(id: string, decision: 'Available' | 'Rejected' | 'Returned') {
  const list = purchases(),
    p = list.find((x) => x.id === id)
  ensure(
    p && (decision === 'Returned' ? p.status === 'Rejected' : p.status === 'Inspection'),
    'Check the receipt status.',
  )
  p.status = decision
  p.left = decision === 'Available' ? p.grams : 0
  perform('Receiving · ' + decision, id, () => save('purchases', list))
}
export function materials(n: number) {
  ensure(integer(n), 'Check quantity.')
  perform('Pouches received', String(n), () => save('pouches', pouches() + n))
}
export function reserve(
  parent: string,
  label: string,
  size: number,
  count: number,
  waste: number,
  rejects: number,
) {
  const list = purchases(),
    p = list.find((x) => x.id === parent),
    all = runs()
  label = label.trim().toUpperCase()
  ensure(p?.status === 'Available' && p.expiry >= today(), 'Choose a released unexpired lot.')
  ensure(
    label && !all.some((x) => x.label === label) && !list.some((x) => x.lot === label),
    'Enter a unique output lot.',
  )
  ensure(
    integer(size) && integer(count) && integer(waste, 0) && integer(rejects, 0),
    'Check pack size, quantity and loss.',
  )
  if(p.spec)ensure(specs().find(s=>s.id===p.spec)?.grams===size,"Check purchase specification pack weight.")
  const units = count + rejects,
    grams = units * size + waste
  ensure(grams <= p.left && units <= pouches(), 'Insufficient bulk weight or packaging materials.')
  const operation: Run = {
    id: uid('PK'),
    at: Date.now(),
    parent,
    sku: p.sku,
    label,
    size,
    count,
    rejects,
    waste,
    grams,
    materials: units,
    cost:
      Math.round(((p.grams - p.left + grams) * p.cost) / p.grams) -
      Math.round(((p.grams - p.left) * p.cost) / p.grams),
    status: 'Reserved',
  }
  p.left -= grams
  perform('Reserve packaging', label, () => {
    save('purchases', list)
    save('pouches', pouches() - units)
    save('batches', [operation, ...all])
  })
  return operation.id
}
export function finish(id: string, to: Run['status'], reason = '') {
  const all = runs(),
    item = all.find((x) => x.id === id),
    list = purchases(),
    source = list.find((x) => x.id === item?.parent)
  ensure(item && source, 'Unknown batch.')
  const valid =
    item.status === 'Reserved'
      ? ['Quality review', 'Cancelled']
      : item.status === 'Quality review'
        ? ['Released', 'Rejected']
        : item.status === 'Released'
          ? ['Recalled']
          : []
  ensure(valid.includes(to), 'Invalid or repeated batch action.')
  ensure(!['Rejected', 'Recalled'].includes(to) || reason.trim(), 'Enter a reason.')
  perform('Packaging · ' + to, item.label + ' ' + reason, () => {
    if (to === 'Cancelled') {
      source.left += item.grams
      save('purchases', list)
      save('pouches', pouches() + item.materials)
    }
    if (to === 'Released') {
      ensure(source.expiry >= today(), 'Cannot release an expired lot.')
      record(window.BimContent.products.length, {
        note: 'Released ' + item.label,
        units: { [item.sku]: item.count },
        batch: {
          source: source.lot,
          expiry: source.expiry,
          output: item.label,
          weight: item.grams,
          loss: item.waste + item.rejects * item.size,
          size: item.size,
        },
      })
    }
    if (to === 'Recalled') {
      const held = read<number[]>('recallHolds', [])
      save('recallHolds', [...new Set([...held, item.sku])])
    }
    item.status = to
    item.reason = reason
    save('batches', all)
  })
}
