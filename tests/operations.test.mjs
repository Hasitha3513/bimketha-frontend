import { scenario } from './workspace-fixtures.mjs'
import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { read, save, transaction, activity } from '../src/shared/storage.ts'
import {
  supplier,
  suppliers,
  buy,
  receive,
  purchases,
  inspect,
  reserve,
  finish,
  pouches,
  materials,
  runs,
} from '../src/features/warehouse/supply.ts'
import { balances, availableUnits } from '../src/features/inventory/stock.ts'
const memory = new Map()
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (k) => memory.get(k) ?? null,
    setItem: (k, v) => memory.set(k, String(v)),
    removeItem: (k) => memory.delete(k),
  },
})
globalThis.window = new EventTarget()
beforeEach(() => {
  memory.clear()
  window.BimContent = {
    products: [
      { price: 500, name: ['Tea'] },
      { price: 750, name: ['Coffee'] },
    ],
    club: { lots: [], recipes: [] },
  }
})
test('failed multi-record operations do not leave partial data', () => {
  save('one', 7)
  assert.throws(() =>
    transaction(() => {
      save('one', 3)
      save('two', 1)
      throw Error('stop')
    }),
  )
  assert.equal(read('one'), 7)
  assert.equal(read('two', 0), 0)
})
test('receiving, reservations, release and recall keep quantities consistent', () => {
  supplier('Hill', 'Test')
  assert.throws(() => supplier('hill', ''))
  const po = buy(suppliers()[0].id, 0, 1000, 1500)
  receive(po, 'LOT', 'A', '2099-01-01')
  materials(10)
  assert.throws(() => reserve(po, 'X', 100, 7, 20, 1))
  inspect(po, 'Available')
  assert.throws(() => reserve(po, 'X', 80, 11, 0, 0))
  const a = reserve(po, 'A', 100, 7, 20, 1)
  assert.equal(pouches(), 2)
  assert.equal(purchases()[0].left, 180)
  finish(a, 'Cancelled')
  assert.equal(purchases()[0].left, 1000)
  assert.equal(pouches(), 10)
  const b = reserve(po, 'B', 100, 7, 20, 1)
  assert.throws(() => finish(b, 'Released'))
  finish(b, 'Quality review')
  assert.equal(balances(2)[0], 40)
  finish(b, 'Released')
  assert.equal(balances(2)[0], 47)
  assert.equal(runs()[0].cost, 1230)
  assert.throws(() => finish(b, 'Released'))
  finish(b, 'Recalled', 'Inspection')
  assert.equal(availableUnits(window.BimContent)[0], 0)
  assert.equal(activity()[0].topic, 'Packaging · Recalled')
})
test('rejected lots can be returned but cannot be packed', () => {
  supplier('South', 'Test')
  const id = buy(suppliers()[0].id, 0, 200, 300)
  receive(id, 'UNFIT', 'B', '2099-02-02')
  inspect(id, 'Rejected')
  inspect(id, 'Returned')
  materials(2)
  assert.throws(() => reserve(id, 'X', 100, 1, 0, 0))
  assert.equal(pouches(), 2)
})
import { activeUser, enter, shop } from '../src/features/account/profiles.ts'
import { storefrontRequest } from '../src/features/cart/submit.ts'
import {
  advance,
  orders,
  customerAction,
  logistics,
  resolveClaim,
  balance,
  withdraw,
  payout,
  withdrawals,
  policy,
} from '../src/features/orders/fulfillment.ts'
const login = (n) => enter(n + '@example.test', n, 'Email')
const place = (id, stage, extra = {}) =>
  storefrontRequest('data', {
    kind: 'orders',
    revision: activeUser().data.orders?.revision || 0,
    value: [{ id, stage, items: { 0: 2 }, amount: 1000, ...extra }, ...orders(activeUser())],
  })
test('correction, dispatch failure, retry, proof, return, refund and referral reversal', () => {
  login('sponsor')
  const sponsor = activeUser().ref
  login('buyer')
  const ref = activeUser().ref
  assert.throws(() => place('A', 0, { referral: ref }))
  place('A', 0, { referral: sponsor, payment: { reference: 'BANK-001' } })
  assert.throws(() => place('B', 0, { payment: { reference: 'bank-001' } }))
  logistics(ref, 'A', 'Correction', 'Mismatch')
  assert.throws(() => advance(ref, 'A', 0))
  customerAction('A', 'Resubmit', 'BANK-002')
  advance(ref, 'A', 0)
  logistics(ref, 'A', 'Assign', 'Sample', 'TRK')
  advance(ref, 'A', 1)
  logistics(ref, 'A', 'Failed', 'Delay')
  assert.throws(() => advance(ref, 'A', 2))
  logistics(ref, 'A', 'Retry', 'Tomorrow')
  advance(ref, 'A', 2, false, 'Test proof')
  assert.equal(balance().available, 10)
  assert.equal(balance(sponsor).referrals, 50)
  customerAction('A', 'Return', 'Damaged')
  assert.throws(() => resolveClaim(ref, 'A', 'Refunded'))
  resolveClaim(ref, 'A', 'Approved')
  resolveClaim(ref, 'A', 'Refunded', true)
  assert.throws(() => resolveClaim(ref, 'A', 'Refunded'))
  assert.equal(balance().available, 0)
  assert.equal(balance(sponsor).referrals, 0)
  assert.equal(balances(2)[0], 40)
})
test('points held on submission, released on rejection and historical earnings preserved', () => {
  login('buyer')
  const ref = activeUser().ref
  place('A', 1)
  policy(50, 25, 1, 200)
  advance(ref, 'A', 1)
  advance(ref, 'A', 2)
  assert.equal(balance().available, 10)
  assert.throws(() => place('B', 0, { redeem: 11 }))
  place('C', 0, { redeem: 10 })
  assert.equal(balance().available, 0)
  advance(ref, 'C', 0, true)
  assert.equal(balance().available, 10)
})
test('approved agent attribution, withdrawals and once-only payouts', () => {
  login('agent')
  const agent = activeUser().ref
  shop('data', { kind: 'applications', revision: 0, value: [{ role: 0, city: 0 }] })
  save('applications', { [agent + 0]: 'Approved' })
  login('buyer')
  const ref = activeUser().ref
  place('A', 1, { referral: agent })
  assert.equal(balance(agent).pending, 50)
  advance(ref, 'A', 1)
  advance(ref, 'A', 2)
  login('agent')
  withdraw(50)
  assert.throws(() => withdraw(1))
  const id = withdrawals()[0].id
  payout(id, true)
  assert.throws(() => payout(id, true))
  assert.equal(balance().withdrawable, 0)
})
import {
  review,
  outlets,
  requestStock,
  transfers,
  routeStock,
  newStaff,
  lead,
  leads,
} from '../src/features/partners/network.ts'
import {
  open,
  hold,
  basket,
  held,
  close,
  charge,
  drawer,
  cashMovement,
  refund,
  shifts,
} from '../src/features/pos/register.ts'
test('outlet onboarding, stock transfer, terminal controls, split payment, return and shift reconciliation', () => {
  login('partner')
  const ref = activeUser().ref
  shop('data', { kind: 'applications', revision: 0, value: [{ role: 1, city: 0 }] })
  assert.throws(() => requestStock('HQ', 0, 5))
  review(ref, 0, 'Approved')
  const outlet = outlets()[0].id
  newStaff(outlet, 'Clerk')
  requestStock(outlet, 0, 5)
  const id = transfers()[0].id
  routeStock(id, 'Quoted', 2000)
  login('other')
  assert.throws(() => routeStock(id, 'Accepted'))
  login('partner')
  routeStock(id, 'Accepted')
  routeStock(id, 'Sent')
  assert.equal(balances(2)[0], 35)
  assert.equal(balances(2, outlet)[0], 0)
  routeStock(id, 'Received')
  assert.throws(() => routeStock(id, 'Received'))
  assert.equal(balances(2, outlet)[0], 5)
  assert.throws(() => open(outlet, 'T1', 'Stranger', 100))
  const shift = open(outlet, 'T1', 'Clerk', 100)
  assert.throws(() => open(outlet, 'T1', 'Clerk', 200))
  save('basket.' + shift, { 0: 2 })
  hold(shift)
  assert.equal(held(shift).length, 1)
  assert.deepEqual(basket(shift), {})
  assert.throws(() => close(shift, 100))
  hold(shift, 0)
  const tender = { method: 'Split', customer: '', discount: 0, points: 0, cash: 700, electronic: 250 }
  assert.throws(() => charge(shift, tender))
  const bill = charge(shift, { ...tender, cash: 800 })
  assert.equal(drawer(shifts()[0]), 850)
  assert.equal(balances(2, outlet)[0], 3)
  assert.equal(balances(2)[0], 35)
  assert.throws(() => charge(shift, tender))
  refund(shift, bill.id, 'Test return')
  assert.throws(() => refund(shift, bill.id, 'Repeat'))
  assert.equal(balances(2, outlet)[0], 5)
  cashMovement(shift, -25, 'Test cash out')
  assert.equal(drawer(shifts()[0]), 75)
  close(shift, 75)
  assert.throws(() => cashMovement(shift, 5, 'Closed'))
  review(ref, 0, 'Suspended')
  assert.throws(() => open(outlet, 'T1', 'Clerk', 0))
})
test('trade minimum and owner-scoped leads require approval', () => {
  login('trade')
  const ref = activeUser().ref
  shop('data', {
    kind: 'applications',
    revision: 0,
    value: [
      { role: 2, city: 1 },
      { role: 0, city: 1 },
    ],
  })
  review(ref, 0, 'Approved')
  assert.throws(() => requestStock('Trade', 0, 9))
  requestStock('Trade', 0, 10)
  assert.throws(() => lead('', 'Sample', '2030-01-01', 'New', 'Call'))
  review(ref, 1, 'Approved')
  lead('', 'Sample', '2030-01-01', 'New', 'Call')
  assert.equal(leads(ref).length, 1)
  login('other')
  assert.equal(leads(activeUser().ref).length, 0)
})
import { raise, decide, trial, book, closeThrough } from '../src/features/finance/books.ts'
import { today } from '../src/shared/storage.ts'
test('posting requires a distinct reviewer, journals balance, closed periods block new entries', () => {
  assert.throws(() => raise('invalid', 'Cash', 'Cash', 400))
  const id = raise('Rent', 'Operating expense', 'Bank', 200)
  assert.equal(book().length, 0)
  assert.throws(() => decide(id, true))
  assert.throws(() => closeThrough(today()))
  save('operator', 'Reviewer')
  decide(id, true)
  assert.throws(() => decide(id, true))
  closeThrough(today())
  assert.throws(() => raise('New', 'Cash', 'Bank', 1))
  const t = trial()
  assert.equal(t.expenses, 200)
  assert.equal(t.assets, t.liabilities + t.equity + t.result)
})
test('automatic ledger offsets the original sale and commission when a web order is refunded', () => {
  login('buyer')
  const ref = activeUser().ref
  place('FIN', 1)
  assert.equal(trial().sales, 1000)
  advance(ref, 'FIN', 1)
  advance(ref, 'FIN', 2)
  customerAction('FIN', 'Return', 'Test')
  resolveClaim(ref, 'FIN', 'Approved')
  resolveClaim(ref, 'FIN', 'Refunded')
  assert.equal(trial().result, 0)
  assert.equal(trial().cash, 0)
})
import {
  directory,
  labels,
  flow,
  route,
  upsert,
  transition,
  rows,
} from '../src/features/records/directory.ts'
import {
  ticket,
  reply,
  tickets,
  lesson,
  courses,
  toggleCourse,
  attempt,
  awards,
  audience,
  optIn,
  sendLocal,
  messages,
} from '../src/features/engagement/service.ts'
test('every one of the 310 register definitions has editable fields, a route and a valid status sequence', () => {
  assert.equal(directory.length, 310)
  assert.equal(new Set(directory.map((x) => x.key)).size, 310)
  for (const s of directory) {
    memory.clear()
    assert(labels(s).length > 1, s.title)
    assert.match(route(s), /^(#|\?studio=)/)
    const id = upsert(s, scenario(s))
    const hd = () => rows(s).find((r) => r.id === id)
    assert.equal(hd().status, flow(s)[0])
    assert.equal(hd().assessment.allowed, true, s.id)
    assert.ok(hd().assessment.summary.length, s.id)
    const row = hd()
    transition(s, row, 'next', 'Reviewed')
    assert.throws(() => transition(s, row, 'next'))
    for (const step of flow(s).slice(2)) {
      if (hd().status === 'In review') {
        assert.throws(() => transition(s, hd(), 'next'))
        save('operator', 'Reviewer')
      }
      if (step === flow(s).at(-1)) assert.throws(() => transition(s, hd(), 'next'), /final check/)
      transition(s, hd(), 'next', s.proof + ' · checked')
      assert.equal(hd().status, step)
    }
    assert.throws(() => transition(s, hd(), 'next'))
  }
})
test('a rejected request can be fixed and resubmitted, and archive preserves data', () => {
  const screen = directory.find((x) => x.type === 'approval')
  const data = scenario(screen)
  upsert(screen, data)
  const first = () => rows(screen)[0]
  transition(screen, first(), 'next')
  save('operator', 'Reviewer')
  transition(screen, first(), 'reject', 'Evidence')
  assert.equal(first().reason, 'Evidence')
  upsert(screen, data, first())
  transition(screen, first(), 'archive')
  assert.equal(first().status, 'Archived')
  transition(screen, first(), 'restore')
  assert.equal(first().status, 'Draft')
})
test('only opted-in local recipients are included and support tickets retain the reply', () => {
  login('demo')
  const ref = activeUser().ref
  const id = ticket('Topic', 'Where is my sample order?')
  assert.throws(() => sendLocal('All', 'Sample'))
  optIn(true)
  login('second')
  assert.deepEqual(audience('All'), [ref])
  sendLocal('All', 'New batch')
  assert.deepEqual(messages()[0].recipients, [ref])
  login('demo')
  optIn(false)
  assert.deepEqual(audience('All'), [])
  reply(id, 'Ready')
  assert.equal(tickets()[0].response, 'Ready')
  assert.throws(() => reply(id, 'Repeat'))
})
test('a certificate requires a published lesson, correct answer and unique participant', () => {
  login('learner')
  lesson('Intro', 'The answer is Tea', 'What is the answer?', 'Tea')
  const id = courses()[0].id
  assert.throws(() => attempt(id, 'Tea'))
  toggleCourse(id)
  assert.throws(() => attempt(id, 'Coffee'))
  attempt(id, 'tea')
  assert.throws(() => attempt(id, 'Tea'))
  assert.equal(awards().length, 1)
})
import {
  issueCredit,
  remember,
  viewed,
  alerts,
  toggleAlert,
  submitID,
  verifyID,
  verifications,
  link,
  connections,
} from '../src/features/account/services.ts'
import { addDevice } from '../src/features/account/profiles.ts'
test('store credit is reserved only once, restored after refund and held separately from loyalty', () => {
  login('gift')
  const ref = activeUser().ref
  issueCredit(ref, 400, 'Gift')
  assert.throws(() => place('A', 1, { credit: 401 }))
  place('A', 1, { credit: 300 })
  assert.equal(balance().credit, 100)
  assert.equal(orders(activeUser())[0].amount, 700)
  assert.equal(trial().sales, 1000)
  assert.throws(() => place('B', 1, { credit: 101 }))
  advance(ref, 'A', 1)
  advance(ref, 'A', 2)
  customerAction('A', 'Return', 'Example')
  resolveClaim(ref, 'A', 'Approved')
  resolveClaim(ref, 'A', 'Refunded')
  assert.equal(balance().credit, 400)
  assert.equal(trial().sales, 0)
})
test('local device revocation, identity review and customer tools are scoped by profile', () => {
  login('test')
  const ref = activeUser().ref
  addDevice('Demo phone')
  assert.equal(shop('profile').devices.length, 2)
  shop('revoke', { ref: shop('profile').devices[1].ref })
  assert.equal(shop('profile').devices.length, 1)
  assert.throws(() => submitID('12345'))
  submitID('DEMO-01')
  verifyID(ref, true)
  assert.equal(verifications()[0].status, 'Verified')
  remember(0)
  remember(1)
  remember(0)
  assert.deepEqual(viewed(), [0, 1])
  toggleAlert(0, 500)
  link('Google')
  login('other')
  assert.deepEqual(alerts(), [])
  assert.deepEqual(viewed(), [])
  assert.deepEqual(connections(), [])
  login('test')
  assert.equal(alerts().length, 1)
  assert.equal(connections().length, 1)
})
import { allocate, lotStock } from '../src/features/inventory/lots.ts'
import { pendingSales, reconcileSale } from '../src/features/pos/register.ts'
test('expiry-first lots are inherited by orders and receipts, restored on refunds and blocked on recall', () => {
  supplier('Demo', '')
  materials(5)
  for (const [label, expiry, n] of [
    ['B', '2099-08-10', 2],
    ['A', '2099-08-01', 3],
  ]) {
    const id = buy(suppliers()[0].id, 0, 500, 100)
    receive(id, 'SRC' + label, 'HQ', expiry)
    inspect(id, 'Available')
    const run = reserve(id, label, 100, n, 0, 0)
    finish(run, 'Quality review')
    finish(run, 'Released')
  }
  const c = window.BimContent
  assert.deepEqual(
    allocate(c, { 0: 4 }).map((x) => [x.code, x.quantity]),
    [
      ['A', 3],
      ['B', 1],
    ],
  )
  login('sample')
  place('FEFO', 1)
  assert.equal(orders(activeUser())[0].allocations[0].code, 'A')
  const shift = open('HQ', 'Mobile', 'Tester', 0)
  save('basket.' + shift, { 0: 3 })
  const receipt = charge(shift, {
    customer: '',
    points: 0,
    discount: 0,
    method: 'Cash',
    cash: 1500,
    electronic: 0,
  })
  assert.deepEqual(
    receipt.allocations.map((x) => [x.code, x.quantity]),
    [
      ['A', 1],
      ['B', 2],
    ],
  )
  assert.equal(availableUnits(c)[0], 40)
  refund(shift, receipt.id, 'Sample')
  assert.equal(lotStock(c)[0].quantity, 1)
  finish(runs().find((r) => r.label === 'A').id, 'Recalled', 'Review')
  assert.throws(() => advance(activeUser().ref, 'FEFO', 1), /hold/)
  assert.throws(() => allocate(c, { 0: 1 }))
})
test('offline sales reject electronic tender and reconcile locally only once', () => {
  const shift = open('HQ', 'Mobile', 'Tester', 0)
  save('basket.' + shift, { 0: 1 })
  const t = { customer: '', points: 0, discount: 0, method: 'Cash', cash: 500, electronic: 0 }
  Object.defineProperty(navigator, 'onLine', { configurable: true, value: false })
  try {
    assert.throws(() => charge(shift, { ...t, method: 'Card', cash: 0, electronic: 500 }), /Offline/)
    const sale = charge(shift, t)
    assert.equal(pendingSales()[0].id, sale.id)
    assert.throws(() => reconcileSale(sale.id), /Reconnect/)
  } finally {
    delete navigator.onLine
  }
  const id = pendingSales()[0].id
  reconcileSale(id)
  assert.throws(() => reconcileSale(id))
  assert.equal(availableUnits(window.BimContent)[0], 39)
})
import { apply, appoint, plan, attendance, pay, payroll } from '../src/features/people/workforce.ts'
test('HR prevents duplicate shifts and amounts, separate leave and payment review protect payroll', async () => {
  const books = await import('../src/features/finance/books.ts')
  const id = apply('Operator', 'Distribution', 'Picker', 2500)
  assert.throws(() => plan(id, '2025-02-01', 'AM'))
  appoint(id, 'Hire')
  const d = plan(id, '2025-02-01', 'AM')
  assert.throws(() => plan(id, '2025-02-01', 'AM'))
  attendance(d, 'Present')
  const e = plan(id, '2025-02-02', 'AM')
  attendance(e, 'Leave requested')
  assert.throws(() => attendance(e, 'On leave'))
  assert.throws(() => pay(id, '2025-02', 0, 0))
  save('operator', 'Reviewer')
  attendance(e, 'On leave')
  const req = pay(id, '2025-02', 500, 100)
  assert.throws(() => pay(id, '2025-02', 0, 0))
  assert.throws(() => books.decide(req, true))
  save('operator', 'Accounts')
  books.decide(req, true)
  assert.equal(payroll()[0].status, 'Approved')
  assert.equal(books.trial().expenses, 2900)
  assert.throws(() => plan(id, '2025-02-04', 'AM'))
  appoint(id, 'Exit')
  assert.throws(() => plan(id, '2025-03-04', 'AM'))
})
test('due refill preparation is idempotent, member-specific and leaves orders untouched', async () => {
  const { readyCount, community, plans } = await import('../src/features/community/community.ts')
  login('refills')
  community('plans', { action: 'save', items: { 0: 2 }, days: 30, due: '2024-03-01' })
  assert.equal(readyCount(), 1)
  const [p] = plans()
  assert.equal(readyCount(), 1)
  assert.equal(plans()[0].due, p.due)
  login('other')
  assert.equal(readyCount(), 0)
  login('refills')
  community('plans', { action: 'collect', id: p.id })
  assert.equal(readyCount(), 0)
  assert.equal(orders(activeUser()).length, 0)
})
test('pending and paid order cancellations release stock exactly once and reverse the correct journal', async () => {
  const { decideCancellation } = await import('../src/features/orders/fulfillment.ts')
  const { trial } = await import('../src/features/finance/books.ts')
  login('cancel')
  const ref = activeUser().ref
  place('B1', 0)
  customerAction('B1', 'Cancel', 'Duplicate')
  assert.equal(availableUnits(window.BimContent)[0], 40)
  assert.throws(() => advance(ref, 'B1', 0))
  place('B2', 1)
  customerAction('B2', 'Cancel', 'Mistake')
  assert.throws(() => advance(ref, 'B2', 1))
  assert.equal(availableUnits(window.BimContent)[0], 38)
  decideCancellation(ref, 'B2', true)
  assert.throws(() => decideCancellation(ref, 'B2', true))
  assert.throws(() => advance(ref, 'B2', 1))
  assert.equal(availableUnits(window.BimContent)[0], 40)
  assert.equal(trial().sales, 0)
  assert.equal(trial().cash, 0)
  place('B3', 1)
  customerAction('B3', 'Cancel', 'Changed mind')
  decideCancellation(ref, 'B3', false)
  advance(ref, 'B3', 1)
  assert.throws(() => customerAction('B3', 'Cancel', 'Late'))
  assert.equal(trial().sales, 1000)
})
test('data export omits codes and peer campaigns, account closure is reviewed and reversible', async () => {
  const { requestClosure, reviewClosure, exportSelf } = await import('../src/features/account/privacy.ts')
  login('other')
  const other = activeUser().ref
  optIn(true)
  login('privacy')
  optIn(true)
  const ref = activeUser().ref
  sendLocal('All', 'Winter')
  const data = JSON.stringify(exportSelf())
  assert.match(data, /Winter/)
  assert(!data.includes(other) && !data.includes('"codes"') && !data.includes('"session"'))
  place('B1', 0)
  requestClosure()
  assert.throws(() => requestClosure())
  assert.throws(() => reviewClosure(ref, 'Closed'))
  requestClosure(true)
  assert.throws(() => reviewClosure(ref, 'Closed'))
  customerAction('B1', 'Cancel', 'Test')
  requestClosure()
  reviewClosure(ref, 'Closed')
  assert(!activeUser())
  assert.throws(() => login('privacy'))
  assert(!audience('All').includes(ref))
  reviewClosure(ref, 'Reopened')
  login('privacy')
  assert.equal(activeUser().ref, ref)
  assert.equal(orders(activeUser()).length, 1)
})
test('global lookup links to exact member, order, SKU and module', async () => {
  const { results } = await import('../src/features/admin/Find.tsx')
  login('sample')
  place('OR-123', 0)
  assert.equal(results('OR-123', [])[0].href, '#orders?q=OR-123')
  assert.equal(results(activeUser().ref, [])[0].href, '#customers?q=' + activeUser().ref)
  assert.equal(results('SKU 2', [])[0].href, '#inventory?q=Coffee')
  assert.equal(results('UX-05-001', [])[0].href, '#records?module=UX-05-001')
})
test('POS credit and earned loyalty are shared with web and restored once on reversal', async () => {
  const { book } = await import('../src/features/finance/books.ts')
  login('pos')
  const ref = activeUser().ref
  issueCredit(ref, 600, 'Gift')
  const shift = open('HQ', 'T2', 'Counter', 0)
  const tender = { method: 'Store credit', customer: ref, points: 0, discount: 0, cash: 0, electronic: 500 }
  save('basket.' + shift, { 0: 1 })
  const bill = charge(shift, tender)
  assert.equal(balance().available, 5)
  assert.equal(balance().credit, 100)
  assert.equal(drawer(shifts()[0]), 0)
  assert.equal(book().find((x) => x.id === bill.id + '-E').debit, 'Store credit')
  save('basket.' + shift, { 0: 1 })
  assert.throws(() => charge(shift, tender), /credit/)
  refund(shift, bill.id, 'Sample')
  assert.equal(balance().credit, 600)
  assert.equal(balance().available, 0)
  assert.throws(() => refund(shift, bill.id, 'Sample'))
})
import { assign, updateStop, stops } from '../src/features/trade/trade.ts'
test('one route per order, failure retry, proof of delivery, cash variance and duplicate collection', () => {
  login('driverTest')
  const ref = activeUser().ref
  place('D1', 0)
  advance(ref, 'D1', 0)
  const request = {
    ref,
    order: 'D1',
    driver: 'Van 1',
    tracking: 'TEST',
    zone: 'West',
    date: '2099-01-02',
    sequence: 1,
    expected: 450,
  }
  assign(request)
  assert.throws(() => assign(request))
  updateStop('D1', 'Dispatch', 'Out')
  updateStop('D1', 'Fail', 'Address')
  assert.throws(() => updateStop('D1', 'Deliver', 'Without retry'))
  updateStop('D1', 'Retry', 'Located')
  updateStop('D1', 'Deliver', 'Signed')
  updateStop('D1', 'Collect', 'Drawer', 400)
  assert.equal(stops()[0].received, 400)
  assert.equal(orders(activeUser())[0].proof, 'Signed')
  assert.throws(() => updateStop('D1', 'Collect', 'Again', 400))
})
test('dispatch and proof entered through the order desk immediately appear on the route', () => {
  login('DeskBuyer')
  const ref = activeUser().ref
  place('DESK', 0)
  advance(ref, 'DESK', 0)
  assign({
    ref,
    order: 'DESK',
    driver: 'First',
    tracking: 'DSK',
    zone: 'West',
    date: '2099-01-02',
    sequence: 1,
    expected: 0,
  })
  advance(ref, 'DESK', 1)
  assert.equal(stops()[0].status, 'Dispatched')
  logistics(ref, 'DESK', 'Failed', 'Address mismatch')
  assert.equal(stops()[0].status, 'Failed')
  logistics(ref, 'DESK', 'Retry', 'Confirmed')
  advance(ref, 'DESK', 2, false, 'Signed at desk')
  assert.equal(stops()[0].status, 'Delivered')
  assert.equal(stops()[0].note, 'Signed at desk')
  assert.throws(() => updateStop('DESK', 'Deliver', 'Duplicate'))
})
