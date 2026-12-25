import { canDispatch, type Allocation } from '../inventory/lots.ts'
import { inactive, activeUser, customers, changeAccount, type Account } from '../account/profiles.ts'
import { ensure, integer, perform, read, save, uid } from '../../shared/storage.ts'

export type Recipient = {
  name: string
  address: string
  city: string
  note?: string
  phone?: string
  postcode?: string
  from?: string
  message?: string
  slot?: string
  date?: string
}
export type Payment = {
  method: 'Online' | 'Transfer'
  reference?: string
  slip?: string
  correction?: string
}
import { credits, giftCards } from '../account/services.ts'
export type Benefits = {
  eligible?: number
  credit?: number
  giftCard?: { id: string; amount: number }
  earned: number
  points: number
  referral: number
  sponsor: string
  agent: string
  commission: number
}
export interface Order {
  pickupSite?:string
  route?:{name:string;outlet:string;rate:number}
  stops?:{at:number;note:string}[]
  originReceipt?:string
  promo?: import('../storefront/model').Deal
  allocations?: Allocation[]
  id: string
  amount: number
  stage: number
  items: Record<string, number>
  names?: Record<string, string[]>
  shipping?: number
  delivery?: { address?: string; date?: string; slot?: string; fee?: number }
  gift?: {
    recipient: Recipient
    others?: Recipient[]
    slot?: string | null
    kind: string
    packaging?: number
    delivery?: number
    design?: import('../storefront/model').GiftDesign
    attachment?: import('../storefront/model').Attachment
  }
  at?: number
  payment?: Payment
  benefits?: Benefits
  courier?: string
  tracking?: string
  issue?: string
  proof?: string
  history?: { at: number; note: string }[]
  cancellation?: { reason: string; status: 'Pending' | 'Cancelled' | 'Declined' }
  claim?: {
    state: 'Requested' | 'Declined' | 'Approved' | 'Refunded'
    reason: string
    at: number
    refundedAt?: number
    restock?: boolean
  }
}
export const orders = (person: Account) => (person.data.orders?.value ?? []) as Order[]
export const allOrders = () => customers().flatMap((user) => orders(user).map((order) => ({ user, order })))
export const paid = (o: Order) => [1, 2, 3].includes(o.stage) && o.claim?.state !== 'Refunded'
export const settings = () => read('policy', { perPoint: 100, referral: 50, commission: 5, minimum: 1000 })
export function policy(perPoint: number, referral: number, commission: number, minimum: number) {
  ensure(
    integer(perPoint) &&
      integer(referral, 0) &&
      integer(commission, 0) &&
      commission <= 100 &&
      integer(minimum, 0),
    'Check reward and commission settings.',
  )
  perform('Rules', 'New orders only', () => save('policy', { perPoint, referral, commission, minimum }))
}
type Withdrawal = {
  id: string
  owner: string
  amount: number
  at: number
  status: 'Pending' | 'Paid' | 'Declined'
}
export const withdrawals = () => read<Withdrawal[]>('withdrawals', [])
export function balance(ref = activeUser()?.ref) {
  const cards = giftCards().filter(c => c.owner === ref)
  let credit = credits()
    .filter((x) => x.owner === ref)
    .reduce((s, x) => s + x.amount, 0)
  const retail = read<Record<string, { earned: number; credit: number }>>('posBenefits', {})[ref || '']
  credit -= retail?.credit || 0
  let loyalty = retail?.earned || 0,
    referrals = 0,
    commission = 0,
    pending = 0,
    redeemed = 0
  if (ref)
    for (const { user, order: o } of allOrders()) {
      const b = o.benefits
      if (!b || o.cancellation?.status === 'Cancelled' || o.stage === 4 || o.claim?.state === 'Refunded')
        continue
      if (user.ref === ref) {
        const card = b.giftCard
        if (card) {
          const row = cards.find(c => c.id === card.id)
          if (row) row.amount -= card.amount
        }
        redeemed += b.points
        credit -= b.credit || 0
      }
      if (o.stage === 3) {
        if (user.ref === ref) loyalty += b.earned
        if (b.sponsor === ref) referrals += b.referral
        if (b.agent === ref) commission += b.commission
      } else if (b.agent === ref) pending += b.commission
    }
  const reserved = withdrawals()
    .filter((w) => w.owner === ref && w.status !== 'Declined')
    .reduce((sum, w) => sum + w.amount, 0)
  const used = read<Record<string, number>>('posPoints', {})[ref || ''] || 0
  return {
    ref,
    loyalty,
    cards,
    referrals,
    redeemed: redeemed + used,
    credit,
    available: loyalty + referrals - redeemed - used,
    commission,
    pending,
    withdrawable: commission - reserved,
  }
}
export function withdraw(amount: number) {
  const member = activeUser()
  const owner = member?.ref
  ensure(member && approved(member, 0) && owner && integer(amount) && balance(owner).withdrawable >= amount, 'Check available commission.')
  perform(
    'Withdrawal request',
    String(amount),
    () =>
      save('withdrawals', [
        { id: uid('WD'), owner, amount, status: 'Pending', at: Date.now() },
        ...withdrawals(),
      ]),
    owner,
  )
}
export function payout(id: string, approve: boolean) {
  const list = withdrawals(),
    row = list.find((w) => w.id === id)
  ensure(row?.status === 'Pending', 'Request is no longer open.')
  const agent = customers().find(u => u.ref === row.owner)
  ensure(!approve || (agent && approved(agent, 0)), 'Check agent approval before payout.')
  ensure(!approve || balance(row.owner).withdrawable >= 0, 'A reversal reduced the available balance.')
  row.status = approve ? 'Paid' : 'Declined'
  perform('Withdrawal ' + row.status, id, () => save('withdrawals', list))
}
export type Application = { role: number; city: number; business?: string }
export const applications = (u: Account) => (u.data.applications?.value || []) as Application[]
export const approved = (u: Account, role: number) =>
  !inactive(u.ref) &&
  applications(u).some(
    (a, i) => a.role === role && read<Record<string, string>>('applications', {})[u.ref + i] === 'Approved',
  )
export function capture(user: Account, order: Order, points = 0, code = '', credit = 0, cardId = '', cardAmount = 0) {
  const plan = settings(),
    source = customers().find((c) => !inactive(c.ref) && c.ref.toLowerCase() === code.trim().toLowerCase())
  ensure(!code.trim() || (source && source.ref !== user.ref), 'Use a different valid referral ID.')
  ensure(
    integer(points, 0) && points <= Math.max(0, balance(user.ref).available) && points <= order.amount,
    'Check your points.',
  )
  const agent = source && approved(source, 0) ? source.ref : ''
  const first = !orders(user).some((o) => o.stage !== 4 && o.claim?.state !== 'Refunded')
  const sponsor = !agent && first && source && order.amount >= plan.minimum ? source.ref : ''
  ensure(!source || agent || sponsor, 'Referral applies on an eligible first order only.')
  const net = Math.max(0, order.amount - points - (order.delivery?.fee || 0))
  ensure(
    integer(credit, 0) && credit <= balance(user.ref).credit && credit <= order.amount - points,
    'Check store credit.',
  )
  const card = balance(user.ref).cards.find(c => c.id === cardId)
  ensure(integer(cardAmount, 0) && (!cardAmount || (card && cardAmount <= card.amount &&
    cardAmount <= order.amount - points - credit)), 'Check your demo gift card balance.')
  order.amount -= points + credit + cardAmount
  order.at = Date.now()
  order.benefits = {
    eligible: net,
    giftCard: cardAmount ? { id: cardId, amount: cardAmount } : undefined,
    earned: Math.floor(net / plan.perPoint),
    points,
    credit,
    agent,
    sponsor,
    referral: sponsor ? plan.referral : 0,
    commission: agent ? Math.floor((net * plan.commission) / 100) : 0,
  }
  if (order.stage === 0) {
    const ref = order.payment?.reference ?? uid('BANK')
    checkReference(ref)
    order.payment = { method: 'Transfer', reference: ref.toUpperCase(), slip: order.payment?.slip }
  } else order.payment = { method: 'Online' }
  order.history = [{ at: order.at, note: order.stage === 0 ? 'Submitted for review' : 'Payment confirmed' }]
  return order
}
function checkReference(ref: string) {
  ensure(
    /^[a-z0-9-]{4,40}$/i.test(ref) &&
      !allOrders().some((x) => x.order.payment?.reference?.toUpperCase() === ref.toUpperCase()),
    'Enter a unique bank reference, 4–40 letters, digits or dashes.',
  )
}
function update(ref: string, id: string, note: string, action: (o: Order) => void, actor?: string) {
  perform(
    'Order · ' + note,
    id,
    () =>
      changeAccount(ref, (person) => {
        const order = orders(person).find((o) => o.id === id)
        ensure(order, 'Unknown order.')
        action(order)
        ;(order.history ??= []).push({ at: Date.now(), note })
        person.data.orders.revision++
      }),
    actor,
  )
  try {
    localStorage.setItem('bimketha.browser.records', crypto.randomUUID())
  } catch {}
}
export function advance(ref: string, id: string, from: number, reject = false, proof = '', counter='HQ') {
  const owner=from>0 && customers().find(x=>x.ref===ref)
  const pickup=owner && orders(owner).find(o=>o.id===id)?.shipping
  update(
    ref,
    id,
    reject ? 'Payment rejected' : ['Payment approved', pickup?'Ready for collection':'Dispatched', pickup?'Collected':'Delivered'][from],
    (o) => {
      ensure(
        o.stage === from &&
          [0, 1, 2].includes(from) &&
          (!reject || from === 0) &&
          (!o.payment?.correction || reject) &&
          !o.issue &&
          o.cancellation?.status !== 'Pending' &&
          o.cancellation?.status !== 'Cancelled',
        'Order already updated or requires attention.',
      )
      if (!reject && (from < 2 || o.shipping) && o.allocations)
        ensure(
          canDispatch(o.allocations, window.BimContent),
          'Batch expired, hidden or on hold. Review the affected order.',
        )
      const actor=staff()
      if(actor!==undefined&&o.route)ensure(actor?.role==='Outlet manager'&&actor.outlet===o.route.outlet,'Check assigned delivery desk.')
      if(from===2&&o.pickupSite)ensure(o.pickupSite===counter,'Collect at the selected location.')
      if(from===2&&o.route)ensure(proof.trim(),'Enter handover evidence.')
      if (from===2 && o.shipping) ensure(proof.trim(),'Enter a collection reference.')
      if (from === 2) o.proof = proof.trim() || 'Demo handover'
      o.stage = reject ? 4 : from + 1
    },
  )
}
export function logistics(
  ref: string,
  id: string,
  action: 'Assign' | 'Failed' | 'Retry' | 'Correction',
  value: string,
  tracking = '',
) {
  ensure(value.trim(), 'Enter details.')
  update(ref, id, action + ' · ' + value, (o) => {
    ensure(!o.originReceipt&&!o.claim,'Returned to origin.')
    if (action === 'Correction') {
      ensure(o.stage === 0 && !o.payment?.correction, 'Review closed.')
      o.payment = { ...o.payment, method: 'Transfer', correction: value }
    } else if (action === 'Assign') {
      ensure(
        o.stage === 1 &&
          !['Pending', 'Cancelled'].includes(o.cancellation?.status || '') &&
          tracking.trim(),
        'Enter a tracking number before dispatch.',
      )
      delete o.route
      o.courier = value
      o.tracking = tracking
    } else {
      ensure(o.stage === 2 && (action === 'Failed' ? !o.issue : !!o.issue), 'Check delivery status.')
      o.issue = action === 'Failed' ? value : undefined
    }
  })
}
export function customerAction(
  id: string,
  action: 'Resubmit' | 'Return' | 'Cancel',
  text: string,
  slip?: string,
) {
  const ref = activeUser()?.ref
  ensure(ref && text.trim(), 'Check your entry.')
  update(
    ref,
    id,
    action,
    (o) => {
      if (action === 'Cancel') {
        ensure(o.stage < 2 && !o.cancellation, 'Cancellation is available once before dispatch.')
        o.cancellation = { reason: text.trim(), status: o.stage === 0 ? 'Cancelled' : 'Pending' }
        if (o.stage === 0) {
          o.stage = 4
          if (o.payment) delete o.payment.correction
        }
      } else if (action === 'Return') {
        ensure(o.stage === 3 && !o.claim, 'This item is not eligible for another return.')
        o.claim = { reason: text.trim(), state: 'Requested', at: Date.now() }
      } else {
        ensure(o.stage === 0 && o.payment?.correction, 'No correction requested.')
        checkReference(text)
        o.payment = { method: 'Transfer', reference: text.toUpperCase(), slip: slip || o.payment.slip }
      }
    },
    ref,
  )
}
export function resolveClaim(
  ref: string,
  id: string,
  decision: 'Approved' | 'Declined' | 'Refunded',
  restock = false,
) {
  update(ref, id, 'Return ' + decision, (o) => {
    ensure(
      o.claim?.state === (decision === 'Refunded' ? 'Approved' : 'Requested'),
      'Return already updated.',
    )
    if (decision === 'Refunded') o.claim.refundedAt = Date.now()
    o.claim.state = decision
    o.claim.restock = decision === 'Refunded' && restock
  })
}

export function decideCancellation(ref: string, id: string, approve: boolean) {
  update(ref, id, approve ? 'Cancelled and refunded' : 'Cancellation declined', (o) => {
    ensure(o.stage === 1 && o.cancellation?.status === 'Pending' && !o.claim, 'No pending cancellation.')
    o.cancellation.status = approve ? 'Cancelled' : 'Declined'
    if (approve)
      o.claim = { reason: o.cancellation.reason, state: 'Refunded', at: Date.now(), restock: true }
  })
}

import {carriers} from '../delivery/routes.ts'
import {staff} from '../admin/assignments.ts'
export function routeAction(ref:string,id:string,step:'Assign courier'|'Checkpoint'|'Receive return'|'Release'|'Discard',note:string,name=''){
  const carrier=carriers().find(c=>c.name===name&&c.active)
  const reviewer=staff()
  ensure(note.trim()&&(reviewer===undefined||reviewer?.role==='Outlet manager'&&step==='Checkpoint'),'Head office or assigned checkpoint operator required.')
  update(ref,id,step+' · '+note,o=>{
    ensure(!o.claim&&!['Pending','Cancelled'].includes(o.cancellation?.status||''),'Order closed.')
    if(step==='Assign courier'){
      ensure(carrier&&o.stage===1&&!o.shipping&&!o.issue,'Select a live courier before dispatch.')
      o.route={...carrier}
      o.tracking=note
      o.courier=name
      return
    }
    ensure(o.stage===2,'Dispatch or prepare the order first.')
    if(step==='Checkpoint'){
      ensure(!o.issue&&!o.shipping&&(reviewer===undefined||o.route?.outlet===reviewer?.outlet),'Check current route.')
      ;(o.stops??=[]).push({at:Date.now(),note})
      return
    }
    ensure(o.issue,'Record failed delivery or non-collection first.')
    if(step==='Receive return'){
      ensure(!o.originReceipt,'Already received.')
      o.originReceipt=note
      return
    }
    ensure(o.originReceipt&&['Release','Discard'].includes(step),'Receive at origin first.')
    o.cancellation={status:'Cancelled',reason:note}
    o.claim={state:'Refunded',at:Date.now(),refundedAt:Date.now(),reason:note,restock:step==='Release'}
  })
}
