import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { activate, allowed, assign, presets, staff } from '../src/features/admin/assignments.ts'
import { save } from '../src/shared/storage.ts'
import { raise, decide, trial, journals } from '../src/features/finance/books.ts'

const data = new Map()
globalThis.window = new EventTarget()
globalThis.localStorage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
const preview = (id) => save('staffPreview', id)
beforeEach(() => {
  data.clear()
  window.BimContent = {
    products: [{ price: 600, name: ['Tea'], cat: 0 }],
    club: { lots: [{ code: 'DEMO', expiry: '2099-01-01' }] },
  }
})
import { delegate, revoke, canReview } from '../src/features/operations/authority.ts'
import { today } from '../src/shared/storage.ts'
test('INT-45 / INT-58 assigned transaction refuses peers, expiration and suspension at posting', () => {
  const a = assign('A', 'Finance reviewer', ''),
    b = assign('B', 'Finance reviewer', '')
  const id = raise('Test', 'Cash', 'Equity', 100)
  const key = delegate(id, a, today(), today(), 'shift')
  assert.throws(() => delegate(id, b, today(), today(), 'conflict'))
  preview(b)
  assert.throws(() => decide(id, true))
  preview(a)
  assert.ok(canReview(id, 'Manager'))
  const now = Date.now
  try {
    Date.now = () => now() + 86400000
    assert.throws(() => decide(id, true))
  } finally {
    Date.now = now
  }
  preview('')
  activate(a, false)
  preview(a)
  assert.throws(() => decide(id, true))
  preview('')
  revoke(key)
  preview(b)
  decide(id, false, 'Correct basis')
  assert.equal(journals()[0].reason, 'Correct basis')
  assert.throws(() => decide(id, true))
})
import { enter, activeUser, shop } from '../src/features/account/profiles.ts'
import { review, outlets, requestStock, transfers, routeStock } from '../src/features/partners/network.ts'
import { lotId, report, resolve, corrections } from '../src/features/operations/corrections.ts'
import { availableUnits, journal } from '../src/features/inventory/stock.ts'
import { lotStock, allocate } from '../src/features/inventory/lots.ts'
const login = (n) => {
  enter(n + '@example.test', n, 'Local')
  return activeUser().ref
}
function partner(role) {
  const ref = login('partner' + role)
  shop('data', { kind: 'applications', value: [{ role, city: 0 }], revision: 0 })
  review(ref, 0, 'Approved')
  return ref
}
function branch() {
  partner(1)
  const o = outlets()[0].id
  requestStock(o, 0, 5)
  for (const step of ['Quoted', 'Accepted', 'Sent', 'Received']) routeStock(transfers()[0].id, step, 3000)
  return o
}
const units = (o) => availableUnits(window.BimContent, o)[0]
test('INT-31 independent lot count, stale review, surplus and shortage', () => {
  const o = branch(),
    l = lotId(lotStock(window.BimContent, o)[0])
  assert.throws(() => report(o, l, -6, false, 'X', 'lost'))
  const id = report(o, l, -2, false, 'A', 'short'),
    stale = report(o, l, 1, false, 'B', 'found')
  assert.throws(() => resolve(id, 'Approve', 'self'))
  save('operator', 'Reviewer')
  resolve(id, 'Approve', 'counted')
  assert.equal(units(o), 3)
  assert.throws(() => resolve(stale, 'Approve', 'counted'))
  assert.throws(() => resolve(id, 'Approve', 'again'))
  assert.equal(corrections()[1].events[1].movement, journal()[0].id)
  const plus = report(o, l, 1, false, 'C', 'surplus')
  save('operator', 'Manager')
  resolve(plus, 'Approve', 'verified')
  assert.equal(units(o), 4)
})
test('INT-32/33 damaged units unavailable through return and inspection, explicit release once', () => {
  const o = branch(),
    l = lotId(lotStock(window.BimContent, o)[0])
  const id = report(o, l, -4, true, 'D', 'broken')
  assert.throws(() => report(o, l, -1, true, 'D', 'replay'))
  assert.throws(() => allocate(window.BimContent, { 0: 2 }, o))
  save('operator', 'Reviewer')
  for (const step of ['Return to HQ', 'Received at HQ']) resolve(id, step, 'check')
  assert.equal(units(), 35)
  assert.equal(units(o), 1)
  resolve(id, 'Release inspected units', 'sound')
  assert.equal(units(), 39)
  assert.throws(() => resolve(id, 'Release inspected units', 'again'))
})
import { carrier, pickupSite } from '../src/features/delivery/routes.ts'
import { advance, orders, routeAction, logistics } from '../src/features/orders/fulfillment.ts'
import { open, collectOrder } from '../src/features/pos/register.ts'
import { storefrontRequest } from '../src/features/cart/submit.ts'
function checkout(site) {
  const buyer = login('shopper')
  storefrontRequest(
    'data',
    {
      kind: 'orders',
      revision: 0,
      value: [
        {
          id: 'BK',
          amount: 1200,
          stage: 1,
          items: { 0: 2 },
          payment: { method: 'Online' },
          shipping: site ? 1 : 0,
          pickupSite: site,
        },
      ],
    },
    buyer,
  )
  return buyer
}
test('INT-34 optional branch handover holds HQ units once', () => {
  const o = branch()
  assert.throws(() => checkout(o))
  pickupSite(o, true)
  const ref = checkout(o)
  advance(ref, 'BK', 1)
  assert.throws(() => collectOrder(open('HQ', 'A', 'Cashier', 0), 'BK', 'proof'))
  const s = open(o, 'B', 'Counter', 0)
  collectOrder(s, 'BK', 'proof')
  assert.throws(() => collectOrder(s, 'BK', 'again'))
  assert.deepEqual([units(), units(o)], [33, 5])
})
test('INT-35 courier snapshot, two checkpoints and delivery', () => {
  const ref = checkout()
  carrier('Fast', 'HQ', 20, true)
  routeAction(ref, 'BK', 'Assign courier', 'T1', 'Fast')
  carrier('Fast', 'HQ', 20, false)
  assert.throws(() => routeAction(ref, 'BK', 'Assign courier', 'T2', 'Fast'))
  advance(ref, 'BK', 1)
  for (const stop of ['Depot', 'Door']) routeAction(ref, 'BK', 'Checkpoint', stop)
  advance(ref, 'BK', 2, false, 'handover')
  const o = orders(activeUser())[0]
  assert.equal(o.stage, 3)
  assert.equal(o.route.rate, 20)
  assert.deepEqual(
    o.stops.map((s) => s.note),
    ['Depot', 'Door'],
  )
  login('other')
  assert.equal(orders(activeUser()).length, 0)
})
test('INT-36 failed route is isolated until inspected and refunded', () => {
  const ref = checkout()
  advance(ref, 'BK', 1)
  logistics(ref, 'BK', 'Failed', 'address')
  routeAction(ref, 'BK', 'Receive return', 'seal')
  assert.equal(units(), 38)
  assert.throws(() => logistics(ref, 'BK', 'Retry', 'again'))
  routeAction(ref, 'BK', 'Release', 'inspected')
  assert.equal(units(), 40)
  assert.equal(orders(activeUser())[0].claim.state, 'Refunded')
  assert.throws(() => routeAction(ref, 'BK', 'Release', 'duplicate'))
})
import { toggleAttribution, configure } from '../src/features/pos/devices.ts'
import { charge, refund } from '../src/features/pos/register.ts'
import { balance } from '../src/features/orders/fulfillment.ts'
const tender = { cash: 1200, electronic: 0, discount: 0, points: 0, customer: '', method: 'Cash' }
test('INT-37 code and QR, self denial, disabled mode, refund estimate and suspended agent', () => {
  const ref = partner(0),
    s = open('HQ', 'T1', 'Lead', 0)
  save('basket.' + s, { 0: 2 })
  const t = { ...tender, agentCode: 'https://example.test/?ref=' + ref }
  assert.throws(() => charge(s, t))
  toggleAttribution()
  assert.throws(() => charge(s, { ...t, customer: ref }))
  const sale = charge(s, t)
  assert.equal(sale.attribution.estimate, 60)
  assert.equal(balance(ref).commission, 0)
  refund(s, sale.id, 'reverse')
  assert.equal(journal()[0].attribution.estimate, -60)
  review(ref, 0, 'Suspended')
  save('basket.' + s, { 0: 2 })
  assert.throws(() => charge(s, { ...t, agentCode: ref }))
  assert.equal(units(), 40)
})
test('INT-54 suspension blocks an existing shift and duplicate registration', () => {
  configure('HQ', 'T1', true)
  assert.throws(() => configure('HQ', 'T1', true))
  const id = open('HQ', 'T1', 'Lead', 0)
  save('basket.' + id, { 0: 2 })
  configure('HQ', 'T1', false)
  assert.throws(() => charge(id, tender))
  configure('HQ', 'T1', true)
  assert.equal(charge(id, tender).sale, 1200)
})
import {
  dispute,
  investigate,
  settlement,
  voucher,
  reviewVoucher,
  float,
  statement,
  limit,
} from '../src/features/finance/adjustments.ts'
import { issue, allocatePayment } from '../src/features/finance/operations.ts'
import { propose, reviewStatement, statements } from '../src/features/finance/reconciliation.ts'
test('INT-38 dispute changes net once without changing the approved statement', () => {
  const o = branch(),
    s = open(o, 'T1', 'Counter', 0)
  save('basket.' + s, { 0: 2 })
  const id = propose(o, [charge(s, tender).id], 100, 'fee')
  save('operator', 'Reviewer')
  reviewStatement(id, true, 'ok')
  const original = statements()
  const d = dispute(id, 50, 'fee correction')
  assert.throws(() => investigate(d, 'Investigating', 'self'))
  save('operator', 'Manager')
  investigate(d, 'Investigating', 'proof')
  investigate(d, 'Approved', 'confirmed')
  assert.equal(settlement(id), 1150)
  assert.deepEqual(statements(), original)
  assert.throws(() => investigate(d, 'Approved', 'twice'))
})
test('INT-39 petty cash reserves pending spend and reconciles through the journal', () => {
  const opening = voucher('O', 'Opening', 500, 'bank')
  save('operator', 'Reviewer')
  reviewVoucher(opening, true, 'counted')
  const issue = voucher('A', 'Travel', -300, 'bus')
  assert.throws(() => voucher('B', 'Travel', -201, 'train'))
  save('operator', 'Manager')
  reviewVoucher(issue, true, 'ticket')
  assert.equal(float(), 200)
  assert.throws(() => reviewVoucher(issue, true, 'replay'))
  assert.throws(() => voucher('A', 'Travel', -1, 'same'))
})
test('INT-40 credit includes commitments once, then pending and approved partial payment', () => {
  const party = branch(),
    ref = transfers()[0].id
  limit(party, 2500)
  assert.equal(statement(party).remaining, -500)
  const id = issue({ type: 'Invoice', party, ref, amount: 3000, due: '2026-01-01', centre: 'HQ' }, 0)
  assert.equal(statement(party).remaining, -500)
  save('operator', 'Reviewer')
  decide(id, true)
  const paid = allocatePayment(id, 1000, 'Payment')
  assert.equal(statement(party).outstanding, 3000)
  save('operator', 'Manager')
  decide(paid, true)
  assert.equal(statement(party).remaining, 500)
  assert.equal(statement(party).outstanding, 2000)
})
import {
  proposeRate,
  reviewRate,
  correct,
  attendance,
  branchSummary,
} from '../src/features/partners/contracts.ts'
import { close } from '../src/features/pos/register.ts'
test('effective branch rates, customer visits, reversal and scoped attendance', () => {
  const o = branch(),
    buyer = login('buyer')
  const id = proposeRate('Retail', o, 0, 500, 1, today(), today())
  assert.throws(() => reviewRate(id, true))
  save('operator', 'Reviewer')
  reviewRate(id, true)
  const s = open(o, 'T1', 'Counter', 0)
  save('basket.' + s, { 0: 3 })
  const m = charge(s, { ...tender, cash: 1500, customer: buyer })
  assert.equal(m.sale, 1500)
  assert.equal(window.BimContent.products[0].price, 600)
  const report = branchSummary(o, today(), today())
  assert.equal(report.rows[0].customer, buyer)
  assert.equal(report.review[0].sold, 3)
  refund(s, m.id, 'reverse')
  assert.equal(branchSummary(o, today(), today()).review.length, 0)
  close(s, 0)
  correct(o, s, 10, 'time')
  assert.equal(attendance(o)[0].corrections[0].minutes, 10)
  preview(assign('Other', 'Outlet manager', 'HQ'))
  assert.throws(() => attendance(o))
  assert.throws(() => branchSummary(o, today(), today()))
})
test('Trade rates are private, with minimum, quote snapshot and credit statement', () => {
  const owner = partner(2)
  const rate = proposeRate('Trade', owner, 0, 400, 10, today(), today())
  save('operator', 'Reviewer')
  reviewRate(rate, true)
  requestStock('Trade', 0, 10)
  const ref = transfers()[0].id
  assert.throws(() => routeStock(ref, 'Quoted', 6000))
  routeStock(ref, 'Quoted', 4000)
  routeStock(ref, 'Accepted')
  assert.equal(transfers()[0].contract, rate)
  assert.equal(window.BimContent.products[0].price, 600)
  limit(owner, 3000)
  assert.equal(statement(owner).remaining, -1000)
  const doc = issue({ type: 'Invoice', party: owner, ref, amount: 4000, due: today(), centre: 'Trade' }, 0)
  save('operator', 'Manager')
  decide(doc, true)
  const p = allocatePayment(doc, 1500, 'Payment')
  save('operator', 'Reviewer')
  decide(p, true)
  assert.equal(statement(owner).remaining, 500)
})
import {
  agentRequest,
  reviewAgent,
  leaders,
  handoffs,
  suggestions,
  dismiss,
} from '../src/features/partners/agent.ts'
import { lead } from '../src/features/partners/network.ts'
import { customerAction, resolveClaim } from '../src/features/orders/fulfillment.ts'
test('INT-41 scoped agent handoff posts one buyer order, ranking drops after refund', () => {
  const buyer = login('buyer'),
    agent = partner(0)
  const id = agentRequest('Assist', 0, 2, 'consent', buyer)
  reviewAgent(id, 'Approved', 'approved')
  assert.equal(handoffs().length, 0)
  login('buyer')
  assert.equal(handoffs()[0].id, id)
  const order = {
    id: 'A',
    assist: id,
    items: { 0: 2 },
    amount: 1200,
    referral: agent,
    stage: 1,
    payment: { method: 'Online' },
  }
  storefrontRequest('data', { kind: 'orders', revision: 0, value: [{ ...order }] }, buyer)
  assert.equal(handoffs().length, 0)
  assert.throws(() =>
    storefrontRequest(
      'data',
      { kind: 'orders', revision: 1, value: [{ ...order, id: 'B' }, ...orders(activeUser())] },
      buyer,
    ),
  )
  advance(buyer, 'A', 1)
  advance(buyer, 'A', 2)
  assert.deepEqual(leaders(today(), today()), [{ agent, sales: 1200, rank: 1 }])
  customerAction('A', 'Return', 'bad')
  resolveClaim(buyer, 'A', 'Approved')
  resolveClaim(buyer, 'A', 'Refunded')
  assert.deepEqual(leaders(today(), today()), [])
})
test('INT-42 sample lot issuance and reversal once, scoped follow-up dismissal', () => {
  partner(0)
  const id = agentRequest('Sample', 0, 2, 'event')
  assert.throws(() => reviewAgent(id, 'Issued', 'early'))
  reviewAgent(id, 'Approved', 'ok')
  reviewAgent(id, 'Issued', 'desk')
  assert.equal(units(), 38)
  assert.equal(journal()[0].allocations[0].code, 'DEMO')
  reviewAgent(id, 'Returned', 'sealed')
  assert.equal(units(), 40)
  assert.throws(() => reviewAgent(id, 'Returned', 'duplicate'))
  lead('', 'Demo', today(), 'New', 'test')
  dismiss(suggestions()[0].id)
  assert.equal(suggestions().length, 0)
  login('other')
  assert.throws(suggestions)
})
import {
  buy,
  supplier,
  suppliers,
  receive,
  inspect,
  materials,
  reserve,
  finish,
  purchases,
} from '../src/features/warehouse/supply.ts'
import { bin, occupancy, relocate, specify, schedule, slots } from '../src/features/warehouse/planning.ts'
test('INT-43/44 versioned source, combined capacity, staff and machine reservations', () => {
  supplier('Demo', 'demo')
  const spec = specify(0, 'Tea', 'kg', 50)
  const purchase = () => buy(suppliers()[0].id, 0, 500, 200)
  const a = purchase(),
    b = purchase()
  specify(0, 'New', 'kg', 100)
  assert.equal(purchases()[0].spec, spec)
  bin('Zone', 'A', 900)
  bin('Zone', 'B', 1000)
  receive(a, 'L1', 'a', '2099-01-01')
  inspect(a, 'Available')
  materials(20)
  assert.throws(() => reserve(a, 'wrong', 100, 1, 0, 0))
  const r = reserve(a, 'X', 50, 3, 0, 0),
    s = reserve(a, 'Y', 50, 3, 0, 0)
  assert.equal(occupancy('A'), 500)
  assert.throws(() => receive(b, 'L2', 'A', '2099-01-01'))
  receive(b, 'L2', 'B', '2099-01-01')
  relocate(a, 'B')
  assert.equal(occupancy('B'), 1000)
  const one = assign('One', 'Packaging', ''),
    two = assign('Two', 'Packaging', '')
  schedule(r, 'M1', one, today(), 10, 20)
  assert.throws(() => schedule(s, 'M1', two, today(), 19, 30))
  assert.throws(() => schedule(s, 'M2', one, today(), 19, 30))
  schedule(r, 'M1', one, today(), 20, 30)
  assert.equal(slots()[0].worker, one)
  finish(r, 'Cancelled')
  schedule(s, 'M1', one, today(), 20, 30)
  assert.equal(occupancy('B'), 1000)
})
import { timeline } from '../src/features/customers/timeline.ts'
import { addVariant } from '../src/features/catalog/variants.ts'
import { adjustStock } from '../src/features/inventory/stock.ts'
import {
  moderate,
  toggleModeration,
  spotlight,
  featureProduct,
  submissions,
} from '../src/features/partners/network.ts'
import { prepare, decideQuote, quotes } from '../src/features/trade/trade.ts'
test('INT-51 account links order and payment, separate shopper sees no shared event', () => {
  const buyer = checkout()
  assert.match(timeline(buyer).events[0].detail, /Online.*1200/)
  assert.deepEqual(timeline(login('other')).events, [])
})
test('INT-52 pack variants inherit independently, start empty and sell from their own balance', () => {
  const c = window.BimContent
  c.products[0].img = 'sample'
  const i = addVariant(c.products, 0, '50g', 300)
  assert.equal(c.products[i].img, 'sample')
  assert.throws(() => addVariant(c.products, 0, '50g', 400))
  adjustStock(i, 5, 'received')
  assert.equal(availableUnits(c)[i], 0)
  c.products[i].hidden = false
  const id = open('HQ', 'T1', 'A', 0)
  save('basket.' + id, { [i]: 2 })
  assert.equal(charge(id, tender).sale, 600)
  assert.deepEqual(availableUnits(c), [40, 3])
})
test('INT-53 optional review preserves prior link through rejection and publishes once', () => {
  const ref = partner(0)
  toggleModeration()
  featureProduct(ref, 0, 0)
  assert.equal(spotlight().sku, -1)
  moderate(submissions()[0].id, false, 'correct')
  featureProduct(ref, 0, 0)
  const id = submissions()[0].id
  moderate(id, true, 'verified')
  assert.equal(spotlight().sku, 0)
  assert.throws(() => moderate(id, true, 'again'))
})
test('corporate gift recipient validation and linked invoice', () => {
  const q = {
    buyer: 'Demo',
    sku: 0,
    units: 2,
    discount: 0,
    fee: 10,
    valid: today(),
    consent: true,
    dispatch: today(),
    recipients: 'A,A',
  }
  assert.throws(() => prepare(q))
  const id = prepare({ ...q, recipients: 'A,B' })
  save('operator', 'Reviewer')
  decideQuote(id, 'Approve')
  decideQuote(id, 'Invoice')
  assert.equal(statement('Demo').docs[0].id, quotes()[0].invoice)
  assert.equal(statement('Demo').pending, 1210)
})
import { campaign, calendar, coupon, uses, couponReport } from '../src/features/promotions/coupons.ts'
import { rollout, template, render, deliver } from '../src/features/engagement/templates.ts'
import { optIn, messages } from '../src/features/engagement/service.ts'
const offer = {
  code: 'TEA',
  sku: 0,
  category: false,
  amount: 100,
  minimum: 1000,
  limit: 1,
  start: today(),
  end: today(),
  active: true,
}
test('INT-46/47 campaign conflict, best price, one redemption, refund history', () => {
  const ref = login('buyer')
  optIn(true)
  campaign(offer)
  assert.throws(() => campaign({ ...offer, category: true, code: 'TWO' }))
  assert.equal(coupon('tea', { 0: 2 }, 1200, 150), undefined)
  assert.equal(coupon('tea', { 0: 1 }, 600, 0), undefined)
  const promo = coupon('tea', { 0: 2 }, 1200, 20)
  storefrontRequest(
    'data',
    {
      kind: 'orders',
      revision: 0,
      value: [{ id: 'A', items: { 0: 2 }, amount: 1100, promo, stage: 1, payment: { method: 'Online' } }],
    },
    ref,
  )
  assert.equal(uses('TEA').length, 1)
  assert.equal(couponReport('TEA'), 1100)
  assert.equal(coupon('TEA', { 0: 2 }, 1200, 0), undefined)
  advance(ref, 'A', 1)
  advance(ref, 'A', 2)
  customerAction('A', 'Return', 'return')
  resolveClaim(ref, 'A', 'Approved')
  resolveClaim(ref, 'A', 'Refunded')
  assert.equal(couponReport('TEA'), 0)
  campaign({ ...offer, active: false }, calendar()[0].id)
  campaign({ ...offer, category: true, code: 'TWO' })
})
test('INT-48 access rollback is account specific', () => {
  const ref = login('buyer')
  campaign(offer)
  rollout(ref, false, today())
  assert.equal(coupon('tea', { 0: 2 }, 1200, 0), undefined)
  login('other')
  assert.equal(coupon('tea', { 0: 2 }, 1200, 0).discount, 100)
  login('buyer')
  rollout(ref, true, today())
  assert.equal(coupon('tea', { 0: 2 }, 1200, 0).discount, 100)
})
test('INT-49 localized templates require consent, valid placeholders and unique delivery', () => {
  const ref = login('buyer')
  assert.throws(() => template('Bad', ['{name}', '{name}', '{other}']))
  const id = template('Hello', ['Hello {name}', 'ආයුබෝවන් {name}', 'வணக்கம் {name}'])
  assert.equal(render(id, 1, ref), 'ආයුබෝවන් buyer')
  assert.throws(() => deliver(id, 2, ref))
  optIn(true)
  deliver(id, 2, ref)
  assert.equal(messages()[0].body, 'வணக்கம் buyer')
  assert.throws(() => deliver(id, 2, ref))
})
import { draft, policies, previewPlan } from '../src/features/governance/policy.ts'
import { exportPlan, inspectPlan, restore, rollback } from '../src/features/governance/restore.ts'
const policy = {
  kind: 'Royalty',
  mode: 'Percent',
  value: 5,
  upper: 10,
  threshold: 1000,
  start: today(),
  end: today(),
}
test('INT-50 safe settings export, tamper, conflict, quota interruption, rollback', async () => {
  login('Private')
  draft(policy, true)
  const file = await exportPlan()
  assert.ok(!file.includes('Private'))
  assert.equal((await inspectPlan(file)).conflicts, 1)
  await assert.rejects(restore(file, '[]'))
  await assert.rejects(inspectPlan(file.replace('Percent', 'Fixed')))
  data.clear()
  const original = localStorage.setItem
  try {
    localStorage.setItem = () => {
      throw Error('quota')
    }
    await assert.rejects(restore(file, '[]'))
  } finally {
    localStorage.setItem = original
  }
  assert.equal(policies().length, 0)
  await restore(file, '[]')
  assert.equal(policies()[0].status, 'Draft')
  assert.equal(previewPlan(policies()[0], 2000).amount, 100)
  rollback()
  assert.deepEqual(policies(), [])
  await restore(file, '[]')
  assert.throws(() => draft(policy), /Identical/)
  draft({ ...policy, value: 6 })
  assert.throws(rollback)
})
test('INT-55/56/57/60 shared non-posting revisions, thresholds and isolated tax', () => {
  const ref = checkout(),
    old = orders(activeUser())
  draft(policy, true)
  const snapshot = policies()[0]
  assert.equal(previewPlan(snapshot, 1200).amount, 60)
  draft({ ...policy, value: 9 })
  assert.equal(previewPlan(policies()[1], 1200).amount, 60)
  assert.equal(previewPlan({ ...policy, kind: 'Bonus', mode: 'Threshold' }, 900).amount, 0)
  assert.equal(previewPlan({ ...policy, kind: 'Bonus', mode: 'Progressive' }, 1200).amount, 70)
  assert.equal(previewPlan({ ...policy, kind: 'Tax', mode: 'Inclusive' }, 1050).net, 1000)
  assert.equal(previewPlan({ ...policy, kind: 'Tax', mode: 'Exclusive' }, 1000).total, 1050)
  assert.equal(previewPlan({ ...policy, kind: 'Tax', mode: 'Exempt' }, 1000).amount, 0)
  assert.equal(previewPlan(policy, 1200, '2000-01-01').amount, 0)
  assert.throws(() => draft({ ...policy, value: 101 }))
  assert.equal(balance(ref).loyalty, 0)
  assert.deepEqual(orders(activeUser()), old)
  assert.equal(journals().length, 0)
})
import { repair, issues, merges, archive, fileDemo, material } from '../src/features/governance/quality.ts'
import { leads } from '../src/features/partners/network.ts'
test('INT-59 merge duplicate legacy lead, preserve source, revalidate and deny replay', () => {
  const owner = partner(0)
  lead('', 'Sample', today(), 'New', 'test')
  save('leads.' + owner, [...leads(owner), { ...leads(owner)[0], name: ' SAMPLE ', id: 'other' }])
  const [row] = issues()
  assert.equal(row.error, 'Duplicate lead')
  const fix = () => repair(owner, 'other', JSON.stringify(row.lead), '', '', 'merged')
  fix()
  assert.equal(merges()[0].prior.name, ' SAMPLE ')
  assert.deepEqual(issues(), [])
  assert.throws(fix)
})
test('versioned outlet material is restricted, archived and restored', () => {
  const o = branch()
  fileDemo('Tea', 'Ad', today(), 'DEMO original', o)
  const id = fileDemo('Tea', 'Ad', today(), 'DEMO revision', o)
  assert.equal(material(o)[0].id, id)
  archive(id, true)
  assert.deepEqual(material(o), [])
  archive(id, false)
  assert.equal(material(o).length, 1)
  login('other')
  assert.throws(() => material(o))
  preview(assign('Assistant', 'Support', ''))
  assert.throws(() => archive(id, true))
})
import { goal, goals, progress, reseller, resellerReview } from '../src/features/partners/programs.ts'
import { pauseOutlet } from '../src/features/partners/network.ts'
test('outlet target, eligible manager discount, loyalty and demand reverse together', () => {
  const o = branch(),
    buyer = login('client')
  goal(o, today(), today(), 1000, 50)
  const s = open(o, 'T1', 'Counter', 0)
  save('basket.' + s, { 0: 2 })
  const sale = charge(s, { ...tender, discount: 200, customer: buyer })
  assert.equal(balance(buyer).loyalty, 10)
  assert.deepEqual(progress(goals()[0]), { sales: 1000, estimate: 50 })
  refund(s, sale.id, 'reverse')
  assert.deepEqual(progress(goals()[0]), { sales: 0, estimate: 0 })
  assert.equal(balance(buyer).loyalty, 0)
  pauseOutlet(o, true, 'hold')
  assert.throws(() => branchSummary(o, today(), today()))
})
test('supply quotation stays at historical rate when a later term is proposed', () => {
  const o = branch()
  const id = proposeRate('Supply', o, 0, 300, 5, today(), today())
  save('operator', 'Reviewer')
  reviewRate(id, true)
  requestStock(o, 0, 5)
  const ref = transfers()[0].id
  assert.throws(() => routeStock(ref, 'Quoted', 3000))
  routeStock(ref, 'Quoted', 1500)
  proposeRate('Supply', o, 0, 500, 5, '2098-01-01', '2098-12-31')
  assert.equal(transfers()[0].total, 1500)
  assert.equal(transfers()[0].contract, id)
})
test('reseller listing requires approved active member and fully allocated received invoice', () => {
  const owner = partner(2)
  reseller(owner, 'Pending', 'shop')
  assert.throws(() => resellerReview(owner))
  reseller(owner, 'Approved', 'owner review')
  requestStock('Trade', 0, 10)
  const ref = transfers()[0].id
  for (const state of ['Quoted', 'Accepted', 'Sent', 'Received']) routeStock(ref, state, 5000)
  const doc = issue({ type: 'Invoice', party: owner, ref, amount: 5000, due: today(), centre: 'Trade' }, 0)
  save('operator', 'Reviewer')
  decide(doc, true)
  assert.equal(resellerReview(owner).length, 0)
  const payment = allocatePayment(doc, 5000, 'Payment')
  save('operator', 'Manager')
  decide(payment, true)
  assert.equal(resellerReview(owner)[0].ref, ref)
  reseller(owner, 'Suspended', 'hold')
  assert.throws(() => resellerReview(owner))
})
import { insights, follow, followups } from '../src/features/analytics/insights.ts'
import { community } from '../src/features/community/community.ts'
test('consented daily product funnel and executive note preserve figures across refund', () => {
  const owner = checkout()
  community('event', { event: 'bag' })
  optIn(true)
  for (const event of ['visit', 'product.0', 'bag', 'checkout']) community('event', { event })
  optIn(false)
  community('event', { event: 'checkout' })
  const r = insights(today(), today())
  assert.deepEqual(r.counts, { visit: 1, 'product.0': 1, bag: 1, checkout: 1 })
  assert.equal(r.web, 1200)
  follow(r, 'Check register')
  advance(owner, 'BK', 1)
  advance(owner, 'BK', 2)
  customerAction('BK', 'Return', 'bad')
  resolveClaim(owner, 'BK', 'Approved')
  resolveClaim(owner, 'BK', 'Refunded')
  assert.equal(insights(today(), today()).web, 0)
  assert.equal(followups()[0].report.web, 1200)
  assert.throws(() => follow(r, 'stale'))
})
import { disburse, payouts, reimbursement } from '../src/features/finance/disbursement.ts'
import { drawer, shifts } from '../src/features/pos/register.ts'
test('agent expense reimbursement matches reviewed float and one drawer payment', () => {
  partner(0)
  const id = agentRequest('Expense', 0, 100, 'Travel · DEMO-1')
  assert.throws(() => reimbursement(id))
  reviewAgent(id, 'Approved', 'receipt')
  const fund = voucher('Open', 'Funding', 400, 'cash')
  save('operator', 'Reviewer')
  reviewVoucher(fund, true, 'check')
  const v = reimbursement(id)
  assert.throws(() => reimbursement(id))
  const shift = open('HQ', 'T1', 'Staff', 400)
  assert.throws(() => disburse(shift, v, 'early'))
  save('operator', 'Manager')
  reviewVoucher(v, true, 'original')
  disburse(shift, v, 'received')
  assert.equal(payouts()[0].voucher, v)
  assert.equal(float(), 300)
  assert.equal(drawer(shifts()[0]), 300)
  assert.throws(() => disburse(shift, v, 'again'))
})
import { handGift, giftProofs } from '../src/features/trade/trade.ts'
import { reassign, terminalActivity } from '../src/features/pos/devices.ts'
import { reconcileSale } from '../src/features/pos/register.ts'
test('corporate gifts consume one pack per approved invoice recipient only', () => {
  const id = prepare({
    buyer: 'Demo',
    sku: 0,
    units: 2,
    discount: 0,
    fee: 0,
    valid: today(),
    consent: true,
    dispatch: today(),
    recipients: 'A,B',
  })
  save('operator', 'Reviewer')
  decideQuote(id, 'Approve')
  decideQuote(id, 'Invoice')
  assert.throws(() => handGift(id, 'A', 'early'))
  save('operator', 'Manager')
  decide(quotes()[0].invoice, true)
  handGift(id, 'A', 'proof')
  assert.throws(() => handGift(id, 'A', 'duplicate'))
  handGift(id, 'B', 'proof')
  assert.equal(giftProofs().length, 2)
  assert.equal(units(), 38)
})
test('terminal reassignment requires closure and reconciliation with local timestamp', () => {
  const o = branch()
  configure('HQ', 'Desk', true)
  const id = open('HQ', 'Desk', 'Operator', 0)
  save('basket.' + id, { 0: 2 })
  const old = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  let sale
  try {
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { onLine: false } })
    sale = charge(id, tender)
  } finally {
    if (old) Object.defineProperty(globalThis, 'navigator', old)
    else delete globalThis.navigator
  }
  assert.throws(() => reassign('HQ', 'Desk', o))
  close(id, 1200)
  assert.throws(() => reassign('HQ', 'Desk', o))
  reconcileSale(sale.id)
  assert.ok(terminalActivity('HQ', 'Desk').last)
  reassign('HQ', 'Desk', o)
  assert.throws(() => open('HQ', 'Desk', 'Operator', 0))
  assert.ok(open(o, 'Desk', 'Counter', 0))
})
test('assigned outlet only after courier reassignment, checkpoint and proof', () => {
  const site = branch(),
    buyer = checkout()
  carrier('First', 'HQ', 10, true)
  carrier('Branch', site, 20, true)
  routeAction(buyer, 'BK', 'Assign courier', 'ref1', 'First')
  routeAction(buyer, 'BK', 'Assign courier', 'ref2', 'Branch')
  const a = assign('HQ', 'Outlet manager', 'HQ'),
    b = assign('Outlet', 'Outlet manager', site)
  preview(a)
  assert.throws(() => advance(buyer, 'BK', 1))
  preview(b)
  advance(buyer, 'BK', 1)
  routeAction(buyer, 'BK', 'Checkpoint', 'Desk')
  assert.throws(() => advance(buyer, 'BK', 2))
  advance(buyer, 'BK', 2, false, 'handover')
  assert.equal(orders(activeUser())[0].proof, 'handover')
})
import { checkpoint, currentProfile, changeCheckpoint } from '../src/features/governance/checkpoint.ts'
import { read, prefix } from '../src/shared/storage.ts'
test('INT-50 local profile checkpoint swaps records and undo atomically, stale, quota and corruption protected', async () => {
  const buyer = checkout()
  localStorage.removeItem = (k) => data.delete(k)
  await changeCheckpoint('Save', currentProfile())
  advance(buyer, 'BK', 1)
  const after = currentProfile()
  save('marker', 'later')
  await assert.rejects(changeCheckpoint('Restore', after))
  const saved = currentProfile(),
    original = localStorage.setItem
  try {
    localStorage.setItem = () => {
      throw Error('quota')
    }
    await assert.rejects(changeCheckpoint('Restore', saved))
  } finally {
    localStorage.setItem = original
  }
  assert.equal(currentProfile(), saved)
  await changeCheckpoint('Restore', saved)
  assert.equal(read('marker', null), null)
  assert.equal(timeline(buyer).events.length, 1)
  assert.equal(read('accounts', [])[0].data.orders.value[0].stage, 1)
  await changeCheckpoint('Restore', currentProfile())
  assert.equal(read('marker', null), 'later')
  assert.equal(read('accounts', [])[0].data.orders.value[0].stage, 2)
  save('checkpoint', { ...checkpoint(), body: '{}' })
  await assert.rejects(changeCheckpoint('Restore', currentProfile()), /damaged/)
  assert.equal(data.has(prefix + 'session'), false)
})
import { ticket } from '../src/features/engagement/service.ts'
test('customer review combines payment, ticket, loyalty, reversal and membership without cross-account leakage', () => {
  const buyer = checkout()
  ticket('Sample', 'Help')
  shop('data', { kind: 'applications', value: [{ role: 0, city: 0 }], revision: 0 })
  review(buyer, 0, 'Approved')
  advance(buyer, 'BK', 1)
  advance(buyer, 'BK', 2)
  const t = timeline(buyer)
  assert.equal(t.support[0].subject, 'Sample')
  assert.equal(t.memberships[0].state, 'Approved')
  assert.equal(t.wallet.loyalty, 12)
  customerAction('BK', 'Return', 'bad')
  resolveClaim(buyer, 'BK', 'Approved')
  resolveClaim(buyer, 'BK', 'Refunded')
  assert.equal(timeline(buyer).wallet.loyalty, 0)
  assert.match(timeline(buyer).events[0].detail, /Refunded/)
  assert.equal(timeline(login('other')).support.length, 0)
})
import { clockDraft, clockDecision, reportZone, localTime } from '../src/features/operations/settings.ts'
test('reviewed display settings propagate and roll back without editing orders', () => {
  checkout()
  const baseline = reportZone(),
    before = localTime(0),
    old = orders(activeUser())
  assert.throws(() => clockDraft('Invalid/Zone', today()))
  const change = (zone) => {
    save('operator', 'Manager')
    const id = clockDraft(zone, today())
    clockDecision(id, 'Pending', 'example')
    assert.throws(() => clockDecision(id, 'Approved', 'self'))
    save('operator', 'Reviewer')
    clockDecision(id, 'Approved', 'checked')
  }
  change(baseline === 'UTC' ? 'Asia/Colombo' : 'UTC')
  assert.notEqual(reportZone(), baseline)
  change(baseline)
  assert.equal(localTime(0), before)
  assert.deepEqual(orders(activeUser()), old)
})
test('delegation enforcement covers settlements, disputes, voucher and settings decisions', () => {
  const o = branch(),
    shift = open(o, 'T1', 'Counter', 0)
  save('basket.' + shift, { 0: 2 })
  const a = assign('Independent', 'Finance reviewer', ''),
    b = assign('Peer', 'Finance reviewer', '')
  function restricted(id, act) {
    preview('')
    delegate(id, a, today(), today(), 'cover')
    preview(b)
    assert.throws(act)
    preview(a)
    act()
    preview('')
  }
  const id = propose(o, [charge(shift, tender).id], 0, 'test')
  restricted(id, () => reviewStatement(id, true, 'ok'))
  const d = dispute(id, -100, 'correction')
  restricted(d, () => investigate(d, 'Investigating', 'check'))
  preview(b)
  assert.throws(() => investigate(d, 'Approved', 'unauthorized'))
  preview(a)
  investigate(d, 'Approved', 'checked')
  preview('')
  const v = voucher('Fund', 'float', 200, 'cash')
  restricted(v, () => reviewVoucher(v, true, 'check'))
  const c = clockDraft('UTC', today())
  clockDecision(c, 'Pending', 'test')
  restricted(c, () => clockDecision(c, 'Approved', 'ok'))
  assert.throws(() => delegate(c, b, today(), today(), 'closed'))
})
test('campaign eligibility follows explicit consent at redemption', () => {
  login('buyer')
  campaign({ ...offer, audience: 'Opt-in' })
  assert.equal(coupon('TEA', { 0: 2 }, 1200, 0), undefined)
  optIn(true)
  assert.equal(coupon('TEA', { 0: 2 }, 1200, 0).discount, 100)
  optIn(false)
  assert.equal(coupon('TEA', { 0: 2 }, 1200, 0), undefined)
})
import { invalidLinks } from '../src/features/governance/quality.ts'
test('INT-59 block orphaned documents, quarantine broken links and correct missing fields', () => {
  const site = branch()
  assert.throws(() => fileDemo('A', 'Ad', today(), 'DEMO fake', 'missing'))
  const id = fileDemo('A', 'Ad', today(), 'DEMO fake', site)
  save('outlets', [])
  assert.equal(invalidLinks()[0].id, id)
  archive(id, true)
  assert.deepEqual(invalidLinks(), [])
  assert.throws(() => archive(id, false))
  const owner = partner(0)
  save('leads.' + owner, [{ id: 'X', name: '', due: 'broken', note: '', phase: 'New' }])
  const [row] = issues()
  const correct = (due) => repair(owner, 'X', JSON.stringify(row.lead), 'Sample', due, 'verified')
  assert.throws(() => correct('2026-02-31'))
  correct(today())
  assert.deepEqual(issues(), [])
})

import { guidance, reviseGuidance } from '../src/features/governance/policy.ts'
import { estimates, submitEstimate, reviewEstimate } from '../src/features/pos/partial.ts'
test('guidance preserves prior drafts and independent partial review never posts a replacement', () => {
  reviseGuidance('', 'Sample delivery', 'Sample return')
  assert.throws(() => reviseGuidance('', 'Stale', 'Stale'))
  reviseGuidance(guidance()[0].id, 'New delivery', 'New return')
  assert.equal(guidance()[1].delivery, 'Sample delivery')
  const s = open('HQ', 'T1', 'Lead', 0)
  save('basket.' + s, { 0: 2 })
  const sale = charge(s, tender)
  const manager = assign('Desk', 'Outlet manager', 'HQ')
  const snapshot = journal()
  preview(manager)
  const submit = () => submitEstimate('HQ', sale.id, { 0: 1 }, { 0: 1 })
  const key = submit()
  assert.throws(submit)
  const accept = () => reviewEstimate(key, 'Accept estimate', 'Fictional evidence')
  assert.throws(accept)
  preview('')
  window.BimContent.products[0].price = 650
  assert.throws(accept)
  reviewEstimate(key, 'Reject', 'Changed')
  preview(manager)
  const next = submit()
  preview('')
  reviewEstimate(next, 'Accept estimate', 'Checked')
  assert.throws(() => reviewEstimate(next, 'Reject', 'Duplicate'))
  assert.equal(estimates('HQ', sale.id)[0].quote.difference, 50)
  assert.deepEqual(journal(), snapshot)
})

import { pendingSales } from '../src/features/pos/register.ts'
test('INT-37 offline agent estimate and reversal net to zero after receipt review', () => {
  const agent = partner(0)
  toggleAttribution()
  const shift = open('HQ', 'Demo', 'Counter', 0)
  save('basket.' + shift, { 0: 2 })
  const old = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  let sale
  try {
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { onLine: false } })
    sale = charge(shift, { ...tender, agentCode: agent })
    assert.equal(sale.attribution.estimate, 60)
    assert.equal(pendingSales()[0].id, sale.id)
    assert.throws(() => reconcileSale(sale.id))
  } finally {
    if (old) Object.defineProperty(globalThis, 'navigator', old)
    else delete globalThis.navigator
  }
  reconcileSale(sale.id)
  refund(shift, sale.id, 'Reviewed return')
  assert.throws(() => refund(shift, sale.id, 'Replay'))
  const linked = journal().filter((m) => m.attribution?.agent === agent)
  assert.equal(linked.length, 2)
  assert.equal(linked[0].reversed, sale.id)
  assert.equal(linked.reduce((n, m) => n + m.attribution.estimate, 0), 0)
  assert.equal(balance(agent).commission, 0)
  assert.equal(pendingSales().length, 0)
  assert.equal(units(), 40)
})

test('agent ranking groups equal delivered totals and respects reporting dates', () => {
  for (const n of ['a', 'b', 'c']) {
    const agent = login('seller' + n)
    shop('data', { kind: 'applications', value: [{ role: 0, city: 0 }], revision: 0 })
    review(agent, 0, 'Approved')
    const buyer = login('buyer' + n)
    const quantity = n === 'c' ? 2 : 3
    const order = {
      id: n, items: { 0: quantity }, amount: quantity * 600, referral: agent, stage: 1, payment: { method: 'Online' },
    }
    storefrontRequest('data', { kind: 'orders', revision: 0, value: [order] }, buyer)
    advance(buyer, n, 1)
    advance(buyer, n, 2)
  }
  assert.deepEqual(leaders(today(), today()).map((r) => [r.rank, r.sales]), [[1, 1800], [1, 1800], [3, 1200]])
  assert.deepEqual(leaders('2020-01-01', '2020-01-02'), [])
})
