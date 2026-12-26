import { allocate, lotStock, dispatchCheck, type Allocation } from './lots.ts'
import { customers } from '../account/profiles.ts'
import { orders } from '../orders/fulfillment.ts'
import { read, save, perform, today } from '../../shared/storage.ts'
import type { Content } from '../catalog/types.ts'

export interface Movement {
  id: string
  at: number
  note: string
  units: Record<string, number>
  outlet?: string
  shift?: string
  customer?: string
  attribution?: {agent:string;estimate:number}
  method?: string
  electronic?: number
  discount?: number
  points?: number
  earned?: number
  reversed?: string
  sale?: number
  paid?: number
  cash?: number
  prices?: Record<string, number>
  allocations?: Allocation[]
  offline?: boolean
  batch?: { expiry?: string; source: string; output: string; weight: number; loss: number; size: number }
}
export const journal = () => read<Movement[]>('journal', [])
export function balances(length: number, outlet = 'HQ') {
  // Opening quantity is a fixture. A rejected web order releases its reservation.
  const qty = Array<number>(length).fill(outlet === 'HQ' ? 40 : 0)
  if(outlet==='HQ')for(let i=0;i<length;i++)if(window.BimContent?.products[i]?.variantOf!==undefined)qty[i]=0
  function apply(items: Record<string, number>, factor: number) {
    for (const [id, n] of Object.entries(items)) if (+id < length) qty[+id] += n * factor
  }
  for (const item of journal()) if ((item.outlet || 'HQ') === outlet) apply(item.units, 1)
  if (outlet !== 'HQ') return qty
  for (const user of customers())
    for (const order of orders(user)) if (order.stage !== 4 && !order.claim?.restock) apply(order.items, -1)
  return qty
}
export function record(length: number, value: Omit<Movement, 'id' | 'at'>) {
  const balance = balances(length, value.outlet)
  if (!value.note.trim() || !Object.keys(value.units).length)
    throw Error('A reason and a product are required.')
  for (const [id, delta] of Object.entries(value.units)) {
    if (
      String(+id) !== id ||
      !Number.isSafeInteger(delta) ||
      !delta ||
      balance[+id] === undefined ||
      balance[+id] + delta < 0
    )
      throw Error('Check the quantities and available stock.')
  }
  const item = { ...value, id: crypto.randomUUID().slice(0, 8), at: Date.now() }
  save('journal', [item, ...journal()])
  return item
}
export function adjustStock(sku: number, delta: number, reason: string) {
  const c = window.BimContent
  return perform('Stock adjustment', 'SKU ' + (sku + 1) + ' · ' + reason, () =>
    record(c.products.length, {
      note: reason, units: { [sku]: delta },
      allocations: delta < 0 ? allocate(c, { [sku]: -delta }) : undefined,
    }))
}
export function pack(
  length: number,
  sku: number,
  source: string,
  output: string,
  weight: number,
  size: number,
  count: number,
  loss: number,
) {
  source = source.trim()
  output = output.trim()
  if (
    !source.trim() ||
    !output.trim() ||
    source === output ||
    journal().some((m) => m.batch?.output === output)
  )
    throw Error('Enter a source and a unique output batch.')
  if (
    ![weight, size, count, loss].every(Number.isSafeInteger) ||
    Math.min(weight, size, count) <= 0 ||
    loss < 0 ||
    count * size + loss > weight
  )
    throw Error('Output and waste exceed input or use invalid values.')
  return record(length, {
    note: 'Packed ' + output,
    units: { [sku]: count },
    batch: { source, output, weight, loss, size },
  })
}
export function saleable(
  content: Content,
  index: number,
  recalls = read<number[]>('recallHolds', []),
  date = today(),
) {
  const product = content.products[index],
    lot = content.club.lots[index]
  return (
    !recalls.includes(index) &&
    !!product &&
    !product.hidden &&
    lot?.status !== 'hold' &&
    (!lot?.expiry || lot.expiry >= date)
  )
}
export function availableUnits(content: Content, outlet = 'HQ') {
  const qty = Array<number>(content.products.length).fill(0)
  const eligible = dispatchCheck(content)
  for (const line of lotStock(content, outlet))
    if (eligible(line)) qty[line.sku] += line.quantity
  return qty
}
export function sell(content: Content, items: Record<string, number>, paid: number) {
  const prices: Record<string, number> = {},
    units: Record<string, number> = {}
  let total = 0
  for (const [key, n] of Object.entries(items)) {
    const product = content.products[+key]
    if (!saleable(content, +key) || String(+key) !== key || n < 1 || !Number.isSafeInteger(n))
      throw Error('Remove unavailable items.')
    prices[key] = product.price
    units[key] = -n
    total += product.price * n
  }
  if (!Number.isFinite(paid) || paid < total || !total) throw Error('Check cash received.')
  return record(content.products.length, { note: 'POS sale', prices, units, allocations: allocate(content, items), sale: total, paid })
}
