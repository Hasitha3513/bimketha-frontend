import {tillProducts} from '../partners/contracts.ts'
import {agentPreview,terminalEnabled} from './devices.ts'
import { shiftAccess, staff } from '../admin/assignments.ts'
import { customers, inactive } from '../account/profiles.ts'
import { allocate } from '../inventory/lots.ts'
import { ensure, integer, perform, read, save, uid } from '../../shared/storage.ts'
import { availableUnits, record, journal } from '../inventory/stock.ts'
import { advance, allOrders, balance, settings } from '../orders/fulfillment.ts'
import { outlets } from '../partners/network.ts'
export type Bill = Record<string, number>
type Shift = {
  id: string
  outlet: string
  cashier: string
  device: string
  start: number
  opening: number
  end?: number
  counted?: number
  adjustments: { note: string; value: number }[]
}
export const shifts = () => read<Shift[]>('shifts', [])
export const activeShift = (outlet: string, device: string) =>
  shifts().find((s) => s.outlet === outlet && s.device === device && !s.end)
export const receipts = (shift: string) => journal().filter((x) => x.shift === shift)
export function drawer(s: Shift) {
  const cash = receipts(s.id).reduce((a, x) => a + (x.sale ?? 0) - (x.electronic ?? 0), 0)
  return cash + s.opening + s.adjustments.reduce((v, x) => v + x.value, 0)
}
export const basket = (id: string) => read<Bill>('basket.' + id, {})
export const held = (id: string) => read<Bill[]>('held.' + id, [])
export function open(outlet: string, device: string, cashier: string, opening: number) {
  ensure(
    terminalEnabled(outlet,device.trim()) && shiftAccess(outlet,cashier.trim()) && !activeShift(outlet, device.trim()) && device.trim() && cashier.trim() && integer(opening, 0),
    'Check terminal, cashier and opening cash.',
  )
  ensure(
    outlet === 'HQ' || outlets().some((x) => x.id === outlet && x.active && !inactive(x.owner) && x.staff.includes(cashier)),
    'Unauthorized cashier or outlet.',
  )
  const shift = { id: uid('SH'), outlet, cashier: cashier.trim(), device: device.trim(), opening, start: Date.now(), adjustments: [] }
  perform('Open shift', shift.id, () => save('shifts', [shift, ...shifts()]), cashier)
  return shift.id
}
function current(id: string) {
  const list = shifts(),
    shift = list.find((x) => x.id === id && !x.end)
  ensure(
    shift && terminalEnabled(shift.outlet,shift.device) && shiftAccess(shift.outlet,shift.cashier) && (shift.outlet === 'HQ' || outlets().some((x) => x.active && !inactive(x.owner) && x.id === shift.outlet && x.staff.includes(shift.cashier))),
    'No active shift.',
  )
  return { list, shift }
}
export function hold(id: string, index = -1) {
  current(id)
  const list = held(id),
    items = basket(id)
  if (index < 0) {
    ensure(Object.keys(items).length, 'Add an item.')
    list.push(items)
  } else
    ensure(list[index] && !Object.keys(items).length, 'Clear the current bill before resuming another.')
  perform(index < 0 ? 'Hold bill' : 'Resume bill', id, () => {
    save('basket.' + id, index < 0 ? {} : list.splice(index, 1)[0])
    save('held.' + id, list)
  })
}
export function cashMovement(id: string, value: number, note: string) {
  const { list, shift } = current(id)
  ensure(integer(Math.abs(value)) && note.trim() && drawer(shift) + value >= 0, 'Check cash and reason.')
  shift.adjustments.push({ value, note })
  perform('Cash movement', id + ' · ' + note, () => save('shifts', list), shift.cashier)
}
export function close(id: string, counted: number) {
  const { list, shift } = current(id)
  ensure(
    integer(counted, 0) && !held(id).length && !Object.keys(basket(id)).length,
    'Check counted cash and clear open bills.',
  )
  shift.end = Date.now()
  shift.counted = counted
  perform('Close shift', id, () => save('shifts', list), shift.cashier)
}
export type Tender = {
  agentCode?:string
  customer: string
  points: number
  discount: number
  method: string
  cash: number
  electronic: number
}
function pointsUsed(ref: string, delta: number) {
  if (!delta) return
  const list = read<Record<string, number>>('posPoints', {})
  list[ref] = (list[ref] || 0) + delta
  save('posPoints', list)
}
export function charge(id: string, t: Tender) {
  const { shift } = current(id),
    c = window.BimContent,
    items = basket(id),
    products = tillProducts(shift.outlet),
    available = availableUnits(c, shift.outlet)
  const units: Bill = {},
    prices: Bill = {}
  let gross = 0
  for (const [sku, n] of Object.entries(items)) {
    ensure(integer(n) && available[+sku] >= n, 'Check available stock.')
    units[sku] = -n
    prices[sku] = products[+sku].price
    gross += prices[sku] * n
  }
  ensure(
    integer(t.points, 0) && (!t.points || (t.customer && balance(t.customer).available >= t.points)),
    'Insufficient points.',
  )
  ensure(!t.discount || staff()?.role!=='Cashier','A manager must approve a discount.')
  ensure(integer(t.discount, 0) && t.discount < gross, 'Check the discount.')
  const due = gross - t.points - t.discount
  ensure(
    !t.customer || customers().some((x) => x.ref === t.customer && !inactive(x.ref)),
    'Select an active member.',
  )
  if (t.method === 'Store credit')
    ensure(t.customer && balance(t.customer).credit >= due, 'Insufficient member credit.')
  ensure(
    integer(due) &&
      integer(t.cash, 0) &&
      integer(t.electronic, 0) &&
      t.cash + t.electronic >= due &&
      t.electronic <= due,
    'Check tender and total.',
  )
  ensure(
    (t.method === 'Cash' && !t.electronic) ||
      (['Card', 'QR', 'Store credit'].includes(t.method) && !t.cash && t.electronic === due) ||
      (t.method === 'Split' && t.electronic > 0 && t.electronic < due),
    'Incorrect split or payment type.',
  )
  return perform(
    'Sale · ' + t.method,
    id,
    () => {
      const offline = typeof navigator !== 'undefined' && navigator.onLine === false
      if (offline)
        ensure(
          t.method === 'Cash' && !t.points && !t.discount && due <= 25000 && pendingSales().length < 10,
          'Offline mode accepts only cash up to Rs. 25,000, without points or discounts. Reconcile every 10 sales.',
        )
      const {agentCode,customer,points,discount,method,cash,electronic}=t
      const attribution=agentPreview(agentCode||'',t.customer,due)
      ensure(!agentCode||attribution,'Remove or confirm an approved independent agent.')
      const sale = record(c.products.length, {
        offline,
        earned: t.customer && !offline ? Math.floor(due / settings().perPoint) : 0,
        allocations: allocate(c, items, shift.outlet),
        note: 'POS sale',
        outlet: shift.outlet,
        shift: id,
        prices,
        units,
        customer,points,discount,method,cash,electronic,
        attribution,
        paid: t.cash + t.electronic,
        sale: due,
      })
      pointsUsed(t.customer, t.points)
      postMember(t.customer, sale.earned || 0, t.method === 'Store credit' ? due : 0)
      save('basket.' + id, {})
      return sale
    },
    shift.cashier,
  )
}
export function refund(id: string, receipt: string, reason: string) {
  const { shift } = current(id),
    list = journal(),
    sale = list.find((s) => s.id === receipt)
  ensure(
    staff()?.role!=='Cashier' && reason.trim() &&
      sale?.sale &&
      sale.sale > 0 &&
      sale.outlet === shift.outlet &&
      !list.some((s) => s.reversed === receipt),
    'Invalid or previously reversed receipt.',
  )
  ensure(drawer(shift) >= sale.sale - (sale.electronic || 0), 'Insufficient drawer cash.')
  const units = Object.fromEntries(Object.entries(sale.units).map(([k, v]) => [k, -v]))
  perform('POS refund', receipt + ' · ' + reason, () => {
    record(window.BimContent.products.length, {
      shift: id,
      outlet: shift.outlet,
      units,
      note: reason,
      reversed: receipt,
      // Receipt evidence only. The original redemption is returned once below.
      discount: sale.discount,
      points: sale.points,
      attribution:sale.attribution&&{agent:sale.attribution.agent,estimate:-sale.attribution.estimate},
      customer: sale.customer,
      allocations: sale.allocations,
      sale: -sale.sale!,
      electronic: -(sale.electronic || 0),
      prices: sale.prices,
      method: sale.method,
    })
    pointsUsed(sale.customer || '', -(sale.points || 0))
    postMember(sale.customer || '', -(sale.earned || 0), sale.method === 'Store credit' ? -sale.sale! : 0)
  })
}

export function pendingSales() {
  const done = read<string[]>('offlineReviewed', [])
  return journal().filter((m) => m.offline && !done.includes(m.id))
}
export function reconcileSale(id: string) {
  ensure(
    typeof navigator === 'undefined' || navigator.onLine !== false,
    'Reconnect to review offline receipts.',
  )
  ensure(
    pendingSales().some((x) => x.id === id && shiftAccess(x.outlet || 'HQ',shifts().find(s=>s.id===x.shift)?.cashier||'')),
    'Receipt already reconciled.',
  )
  const row=pendingSales().find(x=>x.id===id)!
  const shift=shifts().find(s=>s.id===row.shift)
  ensure(shift&&terminalEnabled(shift.outlet,shift.device),'Activate the original terminal first.')
  perform('Offline receipt reviewed', id, () =>{
    save('offlineReviewed', [...read<string[]>('offlineReviewed', []), id])
    save('localChecks',[{id,shift:row.shift,at:Date.now()},...read<unknown[]>('localChecks',[])])
  })
}

function postMember(ref: string, earned: number, credit: number) {
  if (!ref) return
  const all = read<Record<string, { earned: number; credit: number }>>('posBenefits', {})
  const value = all[ref] || { earned: 0, credit: 0 }
  all[ref] = { earned: value.earned + earned, credit: value.credit + credit }
  save('posBenefits', all)
}

// Exchanges keep the original receipt, an explicit reversal and a separate
// fully tendered replacement. The outer transaction rolls all three back on error.
export function exchange(id: string, receipt: string, reason: string, tender: Tender) {
  const { shift } = current(id)
  const original = journal().find(m => m.id === receipt && m.outlet === shift.outlet)
  ensure(original && (original.customer || '') === tender.customer, 'Select the original member or walk-in.')
  ensure(navigator.onLine !== false && !pendingSales().some(m => m.id === receipt),
    'Reconnect and reconcile the original receipt first.')
  return perform('Exchange', receipt, () => {
    refund(id, receipt, reason)
    const replacement = charge(id, tender)
    save('exchange.' + replacement.id, receipt)
    return replacement
  }, shift.cashier)
}

export function registerMember(id: string, alias: string) {
  const { shift } = current(id)
  const name = alias.trim()
  ensure(/^[a-z0-9-]{2,32}$/i.test(name), 'Use a fictional alias with letters, digits or dashes.')
  const email = name.toLowerCase() + '@counter.example.test'
  const list = customers()
  ensure(!list.some(u => u.email === email), 'Member already exists. Select the existing member.')
  const ref = uid('BK')
  perform('POS member registration', ref, () => save('accounts', [...list, {
    name, ref, email, phone: '', joined: Date.now(), factor: false, codes: [], data: {},
  }]), shift.cashier)
  return ref
}

// This draft never reserves inventory. The cashier still verifies payment and stock at charge.
export function checkScans(id:string, items:Bill, packed:number) {
  const {shift}=current(id)
  const c=window.BimContent
  const available=availableUnits(c,shift.outlet)
  let units=0, total=0
  for(const [key,n] of Object.entries(items)){
    const product=c.products[+key]
    ensure(String(+key)===key && product && !product.hidden && integer(n) && n<=available[+key],
      'Check stock and remove unavailable scans.')
    units+=n
    total+=product.price*n
  }
  ensure(units && packed===units,'Bag count must match scanned units.')
  return total
}
export function handover(id:string,items:Bill,packed:number) {
  checkScans(id,items,packed)
  ensure(!Object.keys(basket(id)).length,'Hold or clear the current bill first.')
  perform('Self scan handover',id,()=>save('basket.'+id,items))
}

// Website checkout allocates HQ inventory. Handing it over must never charge the drawer.
export function collectOrder(id:string, reference:string, proof:string){
  const {shift}=current(id)
  const rows=allOrders().filter(x=>x.order.id===reference.trim())
  ensure(rows.length===1 && (rows[0].order.pickupSite||'HQ')===shift.outlet && rows[0].order.shipping && rows[0].order.stage===2,
    'Enter a ready collection order at the assigned counter.')
  advance(rows[0].user.ref,rows[0].order.id,2,false,proof,shift.outlet)
  return 'Collected · '+rows[0].order.id
}
