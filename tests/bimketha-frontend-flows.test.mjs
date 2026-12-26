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
import { lookupBatch, printable } from '../src/features/packaging/labels.ts'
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
  assert.equal(lookupBatch(lot.code).blocked, false)
  quarantine(lot, true, 'Check seal')
  assert.equal(lookupBatch(lot.code).blocked, true)
  assert.ok(!printable().some(x => x.code === lot.code))
  assert.equal(stock(), 40)
  assert.throws(() => quarantine(lot, true, 'Again'))
  assert.throws(() => adjustStock(0, -41, 'Unavailable'))
  quarantine(lot, false, 'Seal checked')
  assert.equal(lookupBatch(lot.code).blocked, false)
  assert.ok(printable().some(x => x.code === lot.code))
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

import { exchange, registerMember, basket } from '../src/features/pos/register.ts'
import { customers } from '../src/features/account/profiles.ts'

test('counter registration leaves shop session intact and exchanges roll back atomically', () => {
  const id = open('HQ','T1','Counter',1000)
  const member = registerMember(id,'Demo84')
  assert.equal(activeUser().ref, owner)
  assert.throws(() => registerMember(id,'demo84'))
  assert.equal(customers().length,2)
  save('basket.' + id,{0:2})
  const receipt = charge(id,{...cash, customer:member})
  save('basket.' + id,{0:1})
  assert.throws(() => exchange(id,receipt.id,'Wrong member',cash))
  assert.throws(() => exchange(id,receipt.id,'Short tender',{...cash,customer:member,cash:10}))
  assert.equal(journal().length,1)
  assert.equal(balance(member).loyalty,12)
  assert.deepEqual(basket(id),{0:1})
  assert.equal(stock(),38)
  const sale = exchange(id,receipt.id,'Replace',{...cash,customer:member,cash:600})
  assert.equal(sale.sale,600)
  assert.equal(drawer(shifts()[0]),1600)
  assert.equal(stock(),39)
  assert.equal(balance(member).loyalty,6)
  assert.equal(journal().length,3)
  assert.throws(() => refund(id,receipt.id,'Again'))
})

import { pauseOutlet, newStaff, lead } from '../src/features/partners/network.ts'
import { payout, policy, withdraw, withdrawals } from '../src/features/orders/fulfillment.ts'

test('individual outlet pauses survive reapproval and prevent trading until resumed', () => {
  approve(1)
  const outlet = outlets()[0].id
  newStaff(outlet, 'Clerk')
  assert.throws(() => newStaff(outlet, ' clerk '))
  const id = open(outlet, 'T1', 'Clerk', 0)
  pauseOutlet(outlet,true,'Sample inspection')
  assert.throws(() => close(id,0))
  assert.throws(() => open(outlet,'T2','Clerk',0))
  review(owner,0,'Suspended')
  assert.throws(() => pauseOutlet(outlet,false,'Suspended'))
  review(owner,0,'Approved')
  assert.equal(outlets()[0].active,false)
  pauseOutlet(outlet,false,'Checked')
  close(id,0)
  assert.ok(shifts()[0].end)
})

test('agent suspension blocks withdrawals and approvals, historical rates remain fixed', () => {
  const agent = login('agent')
  approve(0)
  assert.throws(() => lead('', 'Test', '2099-02-30', 'New', ''))
  login('shopper')
  assert.throws(() => submit(1,owner))
  submit(1,agent)
  policy(200,20,10,3000)
  advance(owner,'BK-A',1)
  advance(owner,'BK-A',2)
  assert.equal(balance().loyalty,12)
  assert.equal(balance(agent).commission,60)
  login('agent')
  withdraw(30)
  const id = withdrawals()[0].id
  review(agent,0,'Suspended')
  assert.throws(() => payout(id,true))
  assert.throws(() => withdraw(30))
  review(agent,0,'Approved')
  payout(id,true)
  assert.equal(balance().withdrawable,30)
})

test('offline queue enforces limits, cash only, and exactly ten pending receipts', t => {
  const id = open('HQ','T1','Counter',0)
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:false}})
  t.after(() => original ? Object.defineProperty(globalThis,'navigator',original) : delete globalThis.navigator)
  window.BimContent.products[0].price=25000
  save('basket.' + id,{0:2})
  assert.throws(()=>charge(id,{...cash,cash:50000}),/Offline/)
  for(let i=0;i<10;i++){
    save('basket.'+id,{0:1})
    assert.throws(()=>charge(id,{...cash,cash:25000,discount:1}),/Offline/)
    charge(id,{...cash,cash:25000})
  }
  save('basket.'+id,{0:1})
  assert.throws(()=>charge(id,{...cash,cash:25000}),/Offline/)
  assert.equal(pendingSales().length,10)
  assert.equal(stock(),30)
})

import { issueCredit, issueGiftCard } from '../src/features/account/services.ts'
import { book, trial } from '../src/features/finance/books.ts'

test('member gift card and store credit have independent balances, journal and refund effects', () => {
  issueCredit(owner,200,'Demo credit')
  issueGiftCard(owner,'demo-84',800)
  assert.throws(()=>issueGiftCard(owner,'DEMO-84',800))
  const place = amount => storefrontRequest('data',{kind:'orders',revision:0,value:[
    {id:'CARD-1',stage:1,amount:1200,items:{0:2},cardId:'DEMO-84',cardAmount:amount,credit:100},
  ]})
  login('other')
  assert.deepEqual(balance().cards,[])
  assert.throws(()=>place(100))
  login('shopper')
  assert.throws(()=>place(801))
  place(700)
  assert.equal(order().amount,400)
  assert.equal(balance().cards[0].amount,100)
  assert.equal(balance().credit,100)
  assert.equal(trial().sales,1200)
  assert.equal(book().find(x=>x.id==='CARD-1-GC').amount,700)
  customerAction('CARD-1','Cancel','Demo')
  decideCancellation(owner,'CARD-1',true)
  assert.equal(balance().credit,200)
  assert.equal(balance().cards[0].amount,800)
  assert.equal(trial().sales,0)
})

test('stale bag or failed storage leaves checkout retryable with no partial reservation', () => {
  shop('data',{kind:'bag',value:{0:2},revision:0})
  const place = (bagRevision,n) => storefrontRequest('data',{
    kind:'orders',revision:0,bagRevision,value:[{id:'BK-ATOMIC',items:{0:n},amount:n*600,stage:1}],
  })
  assert.throws(()=>place(0,2),/Bag changed/)
  assert.throws(()=>place(1,1),/Bag changed/)
  const write = localStorage.setItem
  try {
    localStorage.setItem = () => { throw Error('Quota exceeded') }
    assert.throws(()=>place(1,2),/Quota/)
  } finally { localStorage.setItem = write }
  assert.equal(stock(),40)
  assert.deepEqual(activeUser().data.bag.value,{0:2})
  assert.equal(orders(activeUser()).length,0)
  place(1,2)
  assert.equal(stock(),38)
  assert.deepEqual(activeUser().data.bag,{revision:2,value:{}})
  assert.throws(()=>place(1,2))
  assert.equal(orders(activeUser()).length,1)
})

test('approved membership cannot be transferred by rewriting or reordering applications', () => {
  approve(0)
  const write = value => shop('data',{kind:'applications',revision:1,value})
  assert.throws(()=>write([{role:1,city:0}]))
  assert.throws(()=>write([{role:0,city:0},{role:0,city:1}]))
  assert.throws(()=>write([]))
  write([{role:0,city:0},{role:1,city:0}])
  assert.equal(outlets().length,0)
  review(owner,1,'Approved')
  assert.equal(outlets().length,1)
})

import { breakdown } from '../src/features/pos/receipt.ts'
import { orderStatus } from '../src/features/orders/status.ts'
import { logistics } from '../src/features/orders/fulfillment.ts'

test('sale and reversal copies reconcile original prices, points, split, cash and store credit without writes', () => {
  const id = open('HQ','T1','Counter',1000)
  const customer = owner
  issueCredit(customer,1200,'Demo credit')
  save('basket.'+id,{0:2})
  charge(id,{...cash,customer})
  const before = () => [stock(),drawer(shifts()[0]),balance(customer),trial()]
  for (const tender of [
    cash,
    {...cash,customer,method:'Split',cash:800,electronic:400,discount:100,points:10},
    {...cash,customer,method:'Store credit',cash:0,electronic:1100,discount:100},
    {...cash,customer,method:'Card',cash:0,electronic:1200},
    {...cash,method:'QR',cash:0,electronic:1200},
  ]) {
    const original = before()
    save('basket.'+id,{0:2})
    const sale = charge(id,tender)
    refund(id,sale.id,'Demo return')
    assert.deepEqual(before(),original)
    const snapshot = [...data]
    const reversal = journal().find(m => m.reversed === sale.id)
    window.BimContent.products[0].price = 9999
    const legacy = {...reversal,discount:undefined,points:undefined,prices:undefined}
    for (const r of [reversal,legacy]) {
      const details = breakdown(r,[sale])
      assert.equal(details.reconciled,true)
      assert.equal(details.gross,-1200)
      assert.equal(details.discount,tender.discount)
      assert.equal(details.points,tender.points)
      assert.equal(details.gross+details.discount+details.points,-sale.sale)
    }
    assert.equal(breakdown(legacy,[]).reconciled,false)
    assert.equal(breakdown(legacy,[]).discount,undefined)
    const copy = breakdown(sale,[])
    assert.equal(copy.reconciled,true)
    assert.equal(copy.points,0-tender.points)
    assert.equal(copy.discount,0-tender.discount)
    assert.deepEqual([...data],snapshot)
    window.BimContent.products[0].price = 600
  }
})

test('payment correction, resubmission, rejection and customer cancellation retain different labels', () => {
  submit()
  const state = () => orderStatus(order()).summary
  assert.equal(state(),'Payment under review')
  logistics(owner,'BK-A','Correction','Demo mismatch')
  assert.equal(state(),'Payment correction requested')
  customerAction('BK-A','Resubmit','DEMO-NEW')
  assert.equal(state(),'Payment under review')
  advance(owner,'BK-A',0,true)
  assert.equal(state(),'Payment rejected')
  assert.equal(stock(),40)
})

test('unpaid cancellation is distinct from rejection in each customer language', () => {
  submit()
  customerAction('BK-A','Cancel','Demo change')
  const snapshot = [...data]
  assert.deepEqual([0,1,2].map(i => orderStatus(order(),i).summary),
    ['Cancelled','අවලංගු කළා','ரத்து செய்யப்பட்டது'])
  assert.deepEqual([...data],snapshot)
})

for (const approve of [true,false]) {
  test('paid cancellation status, approval = '+approve, () => {
    submit(1)
    assert.equal(orderStatus(order()).summary,'Payment confirmed')
    customerAction('BK-A','Cancel','Demo change')
    assert.equal(orderStatus(order()).summary,'Cancellation under review · Payment confirmed')
    decideCancellation(owner,'BK-A',approve)
    assert.equal(orderStatus(order()).summary,approve?'Cancelled · Refunded':'Cancellation declined · Payment confirmed')
    if (!approve) {
      advance(owner,'BK-A',1)
      advance(owner,'BK-A',2)
      customerAction('BK-A','Return','Sample return')
      resolveClaim(owner,'BK-A','Approved')
      resolveClaim(owner,'BK-A','Refunded')
      assert.equal(orderStatus(order()).payment,'Refunded')
    }
  })
}
