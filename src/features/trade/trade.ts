import { read, save, ensure, integer, perform, today, uid, operator } from '../../shared/storage'
import { allOrders, logistics, advance } from '../orders/fulfillment'
import { saleable, availableUnits } from '../inventory/stock'
import { issue } from '../finance/operations'
export type Offer = {
  recipients?:string
  dispatch?:string
  buyer: string
  sku: number
  units: number
  discount: number
  fee: number
  valid: string
  consent: boolean
}
type Quote = Offer & {
  id: string
  amount: number
  product: string
  rate: number
  by: string
  state: 'Prepared' | 'Approved' | 'Declined' | 'Invoiced'
  invoice?: string
}
export const quotes = () => read<Quote[]>('trade.quotes', [])
export function estimate(o: Offer) {
  const c = window.BimContent
  ensure(
    integer(o.units) &&
      integer(o.fee, 0) &&
      integer(o.discount, 0) &&
      o.discount <= 100 &&
      saleable(c, o.sku),
    'Check product, quantity, discount and freight.',
  )
  const amount = Math.round((c.products[o.sku].price * o.units * (100 - o.discount)) / 100) + o.fee
  ensure(integer(amount), 'Enter a positive quote within the supported range.')
  return amount
}
export function prepare(o: Offer) {
  const amount = estimate(o),
    p = window.BimContent.products[o.sku]
  ensure(o.buyer.trim() && o.consent && o.valid >= today(), 'Confirm buyer consent and expiry.')
  if(o.recipients||o.dispatch){
    const recipients=o.recipients?.split(',').map(x=>x.trim().toLowerCase())||[]
    ensure(recipients.length===o.units&&recipients.every(Boolean)&&new Set(recipients).size===o.units&&o.dispatch&&o.dispatch>=today()&&Number.isFinite(Date.parse(o.dispatch)),'Supply one distinct fictional recipient per pack and a dispatch date.')
  }
  const quote: Quote = {
    ...o,
    amount,
    id: uid('QT'),
    rate: p.price,
    product: p.name[0],
    by: operator(),
    state: 'Prepared',
  }
  perform('Prepare quotation', quote.id, () => save('trade.quotes', [quote, ...quotes()]))
  return quote.id
}
export function decideQuote(id: string, action: 'Approve' | 'Decline' | 'Invoice') {
  const list = quotes(),
    q = list.find((x) => x.id === id)
  ensure(q && q.state === (action === 'Invoice' ? 'Approved' : 'Prepared'), 'Quote has changed.')
  perform('Quote · ' + action, id, () => {
    if (action !== 'Invoice') ensure(q.by !== operator(), 'Choose an independent reviewer.')
    if (action !== 'Decline')
      ensure(
        q.valid >= today() && availableUnits(window.BimContent)[q.sku] >= q.units,
        'Expired quote or insufficient stock.',
      )
    if (action === 'Invoice')
      q.invoice = issue(
        { type: 'Invoice', ref: q.id, amount: q.amount, party: q.buyer, centre: 'Trade', due: q.valid },
        0,
      )
    q.state = action === 'Invoice' ? 'Invoiced' : action === 'Approve' ? 'Approved' : 'Declined'
    save('trade.quotes', list)
  })
}
type Stop = {
  ref: string
  order: string
  driver: string
  zone: string
  date: string
  sequence: number
  tracking: string
  note: string
  status: 'Planned' | 'Dispatched' | 'Failed' | 'Delivered' | 'Returned' | 'Cancelled'
  expected: number
  received?: number
}
export function stops() {
  const orders = allOrders()
  const rows = read<Stop[]>('route.stops', [])
  for (const stop of rows) {
    const o = orders.find((x) => x.user.ref === stop.ref && x.order.id === stop.order)?.order
    if (!o || o.stage === 4 || o.cancellation?.status === 'Cancelled') {
      stop.status = 'Cancelled'
      continue
    }
    if (o.courier) stop.driver = o.courier
    if (o.tracking) stop.tracking = o.tracking
    if (o.stage === 3) {
      stop.status = 'Delivered'
      if (stop.received === undefined && o.proof) stop.note = o.proof
    }
    if (o.stage === 2) {
      if (o.issue) {
        if (stop.status !== 'Returned') {
          stop.status = 'Failed'
          stop.note = o.issue
        }
      } else stop.status = 'Dispatched'
    }
  }
  return rows.sort((a, b) => a.date.localeCompare(b.date) || a.sequence - b.sequence)
}
export function assign(stop: Omit<Stop, 'status' | 'note'>) {
  const list = stops()
  const order = allOrders().find((x) => x.user.ref === stop.ref && x.order.id === stop.order)?.order
  ensure(
    order &&
      order.stage === 1 &&
      !order.shipping &&
      integer(stop.expected, 0) &&
      stop.expected <= order.amount,
    'Check confirmed order and collection amount.',
  )
  ensure(
    integer(stop.sequence) &&
      stop.date >= today() &&
      stop.zone.trim() &&
      stop.driver.trim() &&
      stop.tracking.trim(),
    'Check stop details.',
  )
  ensure(
    !list.some(
      (x) =>
        x.order === stop.order ||
        x.tracking === stop.tracking ||
        (x.driver === stop.driver && x.date === stop.date && x.sequence === stop.sequence),
    ),
    'Order, tracking code or stop is already assigned.',
  )
  perform('Assign route stop', stop.order, () => {
    logistics(stop.ref, stop.order, 'Assign', stop.driver, stop.tracking)
    save('route.stops', [...list, { ...stop, status: 'Planned', note: '' }])
  })
}
export function updateStop(
  id: string,
  action: 'Dispatch' | 'Deliver' | 'Fail' | 'Retry' | 'Return' | 'Collect',
  note: string,
  cash = 0,
) {
  const list = stops(),
    s = list.find((x) => x.order === id)
  ensure(
    s && s.status !== 'Cancelled' && note.trim(),
    'Check order status and provide checkpoint details or proof.',
  )
  perform('Route · ' + action, id, () => {
    const ref = s.ref
    if (action === 'Dispatch') {
      ensure(s.status === 'Planned', 'Already dispatched.')
      advance(ref, id, 1)
      s.status = 'Dispatched'
    } else if (action === 'Deliver') {
      ensure(s.status === 'Dispatched', 'Check the current stop.')
      advance(ref, id, 2, false, note)
      s.status = 'Delivered'
    } else if (action === 'Fail') {
      ensure(s.status === 'Dispatched', 'Already failed.')
      logistics(ref, id, 'Failed', note)
      s.status = 'Failed'
    } else if (action === 'Retry') {
      ensure(s.status === 'Failed', 'Not awaiting a retry.')
      logistics(ref, id, 'Retry', note)
      s.status = 'Dispatched'
    } else if (action === 'Return') {
      ensure(s.status === 'Failed', 'Report the failed attempt first.')
      s.status = 'Returned'
    } else {
      ensure(
        s.status === 'Delivered' && s.received === undefined && integer(cash, 0) && s.expected > 0,
        'Check collection status.',
      )
      s.received = cash
    }
    s.note = note
    save('route.stops', list)
  })
}

import {allocate} from '../inventory/lots.ts'
import {record} from '../inventory/stock.ts'
import {aging} from '../finance/operations.ts'
import {staff} from '../admin/assignments.ts'
type GiftProof={id:string;recipient:string;proof:string;movement:string;at:number}
export const giftProofs=()=>read<GiftProof[]>('corporateHandover',[])
export function handGift(id:string,recipient:string,proof:string){
  const q=quotes().find(x=>x.id===id&&x.state==='Invoiced')
  ensure(staff()===undefined&&q&&q.recipients?.split(',').map(x=>x.trim()).includes(recipient)&&proof.trim()&&aging().some(d=>d.id===q.invoice&&d.state==='Approved'),'Check invoice, recipient and handover proof.')
  ensure(!giftProofs().some(g=>g.id===id&&g.recipient===recipient),'Already handed over.')
  perform('Corporate gift delivery',id,()=>{
    const c=window.BimContent
    const movement=record(c.products.length,{note:'Gift '+id,units:{[q.sku]:-1},allocations:allocate(c,{[q.sku]:1})})
    save('corporateHandover',[{id,recipient,proof,movement:movement.id,at:Date.now()},...giftProofs()])
  })
}
