import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { activeUser, enter, shop } from '../src/features/account/profiles.ts'
import { storefrontRequest } from '../src/features/cart/submit.ts'
import { availableUnits, journal } from '../src/features/inventory/stock.ts'
import { allocate } from '../src/features/inventory/lots.ts'
import {
  advance, balance, customerAction, decideCancellation, orders, resolveClaim,
} from '../src/features/orders/fulfillment.ts'
import { outlets, requestStock, review, routeStock, transfers } from '../src/features/partners/network.ts'
import {
  charge, close, drawer, open, pendingSales, reconcileSale, refund, shifts,
} from '../src/features/pos/register.ts'
import { save } from '../src/shared/storage.ts'

const data = new Map()
globalThis.localStorage = {
  getItem: key => data.get(key) ?? null,
  setItem: (key, value) => data.set(key, String(value)),
}
globalThis.window = new EventTarget()
const login = name => {
  assert.equal(enter(name + '@example.test', name, 'Local'), true)
  return activeUser().ref
}
let owner
beforeEach(() => {
  data.clear()
  window.BimContent = {
    products: [{ price: 600, name: ['Tea'], cat: 0 }],
    club: { lots: [{ code: 'LOT-84', expiry: '2099-09-01' }] },
  }
  owner = login('shopper')
})
const order = () => orders(activeUser())[0]
const stock = (outlet = 'HQ') => availableUnits(window.BimContent, outlet)[0]
const submit = (stage = 0, referral = '') => storefrontRequest('data', {
  kind: 'orders', revision: 0,
  value: [{ id: 'BK-A', stage, amount: 1200, items: { 0: 2 }, referral,
    payment: stage ? { method: 'Online' } : { method: 'Transfer', reference: 'DEMO-84' } }],
}, owner)
const cash = { method: 'Cash', customer: '', cash: 1200, electronic: 0, points: 0, discount: 0 }

test('01 checkout allocates two units and unpaid cancellation releases exactly once', () => {
  assert.equal(stock(), 40)
  const expected = allocate(window.BimContent, { 0: 2 })
  submit()
  assert.equal(order().amount, 1200)
  assert.deepEqual(order().allocations, expected)
  assert.equal(expected[0].quantity, 2)
  assert.equal(stock(), 38)
  assert.throws(() => submit(), /Newer record/)
  assert.equal(orders(activeUser()).length, 1)
  customerAction('BK-A', 'Cancel', 'Changed plans')
  assert.equal(stock(), 40)
  assert.throws(() => customerAction('BK-A', 'Cancel', 'Again'))
  assert.equal(stock(), 40)
  assert.equal(journal().length, 0)
})

test('02 paid cancellation blocks dispatch until reviewed and records a single refund', () => {
  submit(1)
  assert.equal(stock(), 38)
  customerAction('BK-A', 'Cancel', 'Changed plans')
  assert.equal(order().cancellation.status, 'Pending')
  assert.throws(() => advance(owner, 'BK-A', 1))
  assert.equal(stock(), 38)
  decideCancellation(owner, 'BK-A', true)
  assert.equal(order().claim.state, 'Refunded')
  assert.equal(stock(), 40)
  assert.throws(() => decideCancellation(owner, 'BK-A', true))
  assert.equal(stock(), 40)
})

test('03 delivery earns twelve points and completed refund restores inventory once', () => {
  submit()
  advance(owner, 'BK-A', 0)
  assert.equal(balance().loyalty, 0)
  advance(owner, 'BK-A', 1)
  advance(owner, 'BK-A', 2)
  assert.equal(balance().loyalty, 12)
  customerAction('BK-A', 'Return', 'Damaged')
  assert.equal(balance().loyalty, 12)
  resolveClaim(owner, 'BK-A', 'Approved')
  assert.equal(balance().loyalty, 12)
  resolveClaim(owner, 'BK-A', 'Refunded', true)
  assert.equal(balance().loyalty, 0)
  assert.equal(stock(), 40)
  assert.throws(() => resolveClaim(owner, 'BK-A', 'Refunded', true))
})

function approve(role) {
  shop('data', { kind: 'applications', value: [{ role, city: 0 }], revision: 0 })
  review(activeUser().ref, 0, 'Approved')
}
test('04 agent earns commission, never referral points, refund without restock reverses it', () => {
  const agent = login('agent')
  approve(0)
  assert.notEqual(agent, login('shopper'))
  submit(1, agent)
  assert.equal(balance(agent).pending, 60)
  assert.equal(balance(agent).commission, 0)
  assert.equal(order().benefits.referral, 0)
  advance(owner, 'BK-A', 1)
  advance(owner, 'BK-A', 2)
  assert.equal(balance(agent).commission, 60)
  assert.equal(balance(agent).pending, 0)
  assert.equal(balance(agent).referrals, 0)
  customerAction('BK-A', 'Return', 'Damaged')
  resolveClaim(owner, 'BK-A', 'Approved')
  resolveClaim(owner, 'BK-A', 'Refunded', false)
  assert.equal(balance(agent).commission, 0)
  assert.equal(stock(), 38)
})

test('05 franchise transfer and split sale preserve batch, drawer, points and reversal', () => {
  const franchise = login('partner')
  approve(1)
  const outlet = outlets().find(x => x.owner === franchise).id
  assert.equal(stock(), 40)
  requestStock(outlet, 0, 5)
  const transfer = transfers()[0].id
  routeStock(transfer, 'Quoted', 3000)
  routeStock(transfer, 'Accepted')
  routeStock(transfer, 'Sent')
  assert.equal(stock(), 35)
  assert.equal(stock(outlet), 0)
  routeStock(transfer, 'Received')
  assert.equal(stock(outlet), 5)
  assert.throws(() => routeStock(transfer, 'Received'))
  const id = open(outlet, 'T1', 'Counter', 1000)
  save('basket.' + id, { 0: 2 })
  const sale = charge(id, { ...cash, customer: owner, method: 'Split', cash: 1000, electronic: 400 })
  assert.equal(sale.sale, 1200)
  assert.equal(sale.paid, 1400)
  assert.equal(sale.paid - sale.sale, 200)
  assert.equal(drawer(shifts()[0]), 1800)
  assert.equal(stock(outlet), 3)
  assert.equal(balance(owner).loyalty, 12)
  assert.equal(sale.allocations[0].code, 'LOT-84')
  refund(id, sale.id, 'Demo reversal')
  assert.equal(stock(outlet), 5)
  assert.equal(stock(), 35)
  assert.equal(drawer(shifts()[0]), 1000)
  assert.equal(balance(owner).loyalty, 0)
  assert.throws(() => refund(id, sale.id, 'Duplicate'))
  close(id, 1000)
  assert.ok(shifts()[0].end)
})

test('06 offline POS only accepts cash and reconciliation never posts another movement', t => {
  const id = open('HQ', 'T1', 'Counter', 1000)
  const connection = { onLine: false }
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: connection })
  t.after(() => original ? Object.defineProperty(globalThis, 'navigator', original) : delete globalThis.navigator)
  save('basket.' + id, { 0: 2 })
  assert.throws(() => charge(id, { ...cash, method: 'Card', cash: 0, electronic: 1200 }), /Offline/)
  assert.equal(stock(), 40)
  const sale = charge(id, cash)
  assert.equal(pendingSales().length, 1)
  assert.equal(stock(), 38)
  assert.throws(() => reconcileSale(sale.id), /Reconnect/)
  connection.onLine = true
  reconcileSale(sale.id)
  assert.equal(pendingSales().length, 0)
  assert.throws(() => reconcileSale(sale.id), /already reconciled/)
  assert.equal(stock(), 38)
  assert.equal(journal().length, 1)
})

test('checkout rejects injected return state, cross-account order collisions and blank references', () => {
  const place = extra => storefrontRequest('data', {
    kind: 'orders', revision: 0, value: [{ id: 'BK-A', stage: 0, amount: 1200, items: {0:2}, ...extra }],
  })
  for (const extra of [{claim:{restock:true}}, {cancellation:{status:'Cancelled'}},
    {delivery:{fee:-1}}, {payment:{method:'Transfer',reference:''}}]) {
    assert.throws(() => place(extra))
    assert.equal(stock(),40)
  }
  submit()
  login('another')
  assert.throws(() => place({}))
  assert.equal(stock(),38)
  assert.deepEqual(orders(activeUser()),[])
})

import { adjustStock } from '../src/features/inventory/stock.ts'
import { quarantine, lotStock } from '../src/features/inventory/lots.ts'
import {
  supplier, suppliers, buy, receive, inspect, materials, reserve, purchases, finish, pouches,
} from '../src/features/warehouse/supply.ts'

test('receiving through release, adjustment, quarantine, outlet transfer and recall retains parent lot', () => {
  supplier('Demo supplier', 'Test')
  const po = buy(suppliers()[0].id, 0, 1200, 2400)
  receive(po, 'BULK-84', 'Bin 1', '2098-06-01')
  assert.throws(() => receive(po, 'BULK-84', 'Bin 1', '2098-06-01'))
  inspect(po, 'Available')
  materials(12)
  const batch = reserve(po, 'PACK-84', 100, 9, 30, 1)
  assert.equal(pouches(), 2)
  assert.equal(purchases()[0].left, 170)
  finish(batch, 'Quality review')
  assert.equal(stock(), 40)
  finish(batch, 'Released')
  assert.equal(stock(), 49)
  const lot = lotStock(window.BimContent)[0]
  assert.equal(lot.code, 'PACK-84')
  assert.equal(lot.source, 'BULK-84')
  assert.equal(lot.expiry, '2098-06-01')
  quarantine(lot, true, 'Check seal')
  assert.equal(stock(), 40)
  assert.throws(() => quarantine(lot, true, 'Again'))
  assert.throws(() => adjustStock(0, -41, 'Unavailable'))
  quarantine(lot, false, 'Seal checked')
  assert.equal(adjustStock(0, -1, 'Damage').allocations[0].code, 'PACK-84')
  assert.equal(stock(), 48)
  approve(1)
  const outlet = outlets()[0].id
  requestStock(outlet, 0, 5)
  const transfer = transfers()[0].id
  routeStock(transfer, 'Quoted', 3000)
  for (const state of ['Accepted', 'Sent', 'Received']) routeStock(transfer, state)
  assert.equal(stock(), 43)
  assert.equal(stock(outlet), 5)
  assert.equal(allocate(window.BimContent, {0:5}, outlet)[0].batchId, lot.batchId)
  quarantine(lot, true, 'Investigate')
  assert.equal(stock(outlet), 0)
  finish(batch, 'Recalled', 'Sample recall')
  quarantine(lot, false, 'Remove temporary hold only')
  assert.equal(stock(outlet), 0)
  assert.throws(() => allocate(window.BimContent, {0:1}, outlet))
})
