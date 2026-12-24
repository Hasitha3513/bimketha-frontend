import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { read, save, today } from '../src/shared/storage.ts'
import { decide, trial, book } from '../src/features/finance/books.ts'
import {
  issue,
  aging,
  allocatePayment,
  buyAsset,
  assetReport,
  depreciate,
  matchBank,
  bankLinks,
  unmatch,
  setBudget,
  periodReport,
} from '../src/features/finance/operations.ts'
const data = new Map()
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  },
})
globalThis.window = new EventTarget()
beforeEach(() => {
  data.clear()
  window.BimContent = { products: [{ price: 600, name: ['Tea'] }], club: { lots: [{ code: 'OPEN' }] } }
})
function approve(id) {
  save('operator', 'Accounts')
  decide(id, true)
  save('operator', 'Manager')
}
const doc = {
  type: 'Invoice',
  party: 'Shop',
  ref: 'AR-01',
  centre: 'Galle',
  due: '2020-01-31',
  amount: 1000,
}
test('invoices, partial payments, credit notes and atomic statement imports reconcile', () => {
  const id = issue(doc, 10)
  assert.throws(() => issue(doc, 10))
  assert.throws(() => allocatePayment(id, 500, 'Payment'))
  approve(id)
  assert.equal(trial().sales, 1000)
  assert.equal(trial().liabilities, 100)
  const p = allocatePayment(id, 550, 'Payment')
  assert.throws(() => allocatePayment(id, 551, 'Payment'))
  approve(p)
  approve(allocatePayment(id, 550, 'Credit'))
  assert.equal(aging()[0].open, 0)
  assert.equal(trial().sales, 500)
  assert.equal(trial().liabilities, 50)
  assert.equal(trial().cash, 550)
  assert.throws(() => matchBank('S1,' + p + ',550\nS2,' + p + ',550'))
  assert.deepEqual(bankLinks(), [])
  matchBank('S1,' + p + ',550')
  assert.throws(() => matchBank('S1,' + p + ',550'))
  unmatch(p)
  assert.deepEqual(read('matches', []), [])
})
test('expense budget, input tax and credit offset the correct cost centre', () => {
  const month = today().slice(0, 7)
  setBudget('Galle', month, 1200)
  const id = issue({ ...doc, type: 'Bill' }, 20)
  approve(id)
  assert.equal(periodReport(month, 'Galle').remaining, 200)
  approve(allocatePayment(id, 600, 'Credit'))
  approve(allocatePayment(id, 600, 'Payment'))
  assert.equal(periodReport(month, 'Galle').remaining, 700)
  assert.equal(periodReport(month, 'Galle').spent, 600)
  assert.equal(trial().assets, trial().result)
})
test('depreciation rounds across periods, cannot double post and protects salvage', () => {
  const a = buyAsset({
    name: 'Scale',
    cost: 1001,
    residual: 100,
    months: 3,
    start: '2021-01',
    centre: 'Galle',
  })
  approve(a)
  for (let i = 0; i < 3; i++) {
    const dep = depreciate(a)
    assert.throws(() => depreciate(a))
    approve(dep)
  }
  assert.equal(assetReport()[0].value, 100)
  assert.equal(trial(book()).expenses, 901)
  assert.throws(() => depreciate(a))
})
import {
  rules,
  propose,
  setRule,
  preview,
  evaluate,
  jobs,
  resolve,
} from '../src/features/automation/rules.ts'
test('automation proposal, preview, dual review, scheduling, deduplication, assigned work and retirement', () => {
  const draft = {
    name: 'Replenish',
    source: 'Stock units',
    comparison: 'At most',
    value: 40,
    action: 'Request review',
    owner: 'Manager',
    start: today(),
    end: '2099-01-01',
  }
  const r = propose(draft)
  assert.equal(preview(draft).length, 1)
  assert.equal(evaluate(), 0)
  assert.throws(() => setRule(r, 'Active'))
  save('operator', 'Reviewer')
  setRule(r, 'Active')
  assert.equal(evaluate(), 1)
  const key = jobs()[0].key
  assert.throws(() => resolve(key, 'Unassigned'))
  assert.equal(evaluate(), 0)
  save('operator', 'Manager')
  resolve(key, 'Contacting supplier')
  resolve(key, 'Ordered')
  assert.equal(jobs()[0].status, 'Resolved')
  const newer = propose({ ...draft, value: 15 }, r)
  save('operator', 'Reviewer')
  setRule(newer, 'Active')
  assert.equal(rules()[1].state, 'Retired')
  assert.equal(evaluate(), 0)
})
import {
  answer,
  projection,
  defaults,
  predict,
  capture,
  scenarios,
} from '../src/features/analytics/forecast.ts'
test('forecasts separate sales channels, omit reversed sales, compare models and keep stock unchanged', () => {
  assert.equal(predict(Array(28).fill(7)).daily, 7)
  assert.equal(predict(Array(28).fill(0)).method, 'No sales')
  const base = { at: Date.now(), units: { 0: -3 }, sale: 1500 }
  save('journal', [
    { id: 'A', ...base },
    { id: 'B', ...base },
    { id: 'C', ...base, reversed: 'B', sale: -1500, units: { 0: 3 } },
  ])
  const run = projection(defaults)
  assert.equal(run[0].sold, 3)
  assert.equal(run[0].stock, 37)
  assert.equal(projection({ ...defaults, channel: 'Web' })[0].sold, 0)
  assert.match(answer('top sales', run), /Tea/)
  capture('Compare', defaults)
  assert.equal(scenarios().length, 1)
  assert.throws(() => capture('Invalid', { ...defaults, horizon: -2 }))
})

import { findScan, weigh, testDrawer } from '../src/features/pos/station.ts'
test('keyboard scanner, lot QR, ambiguous codes, whole packs and isolated simulated drawer', () => {
  const items = [{}, {}, { hidden: true }],
    lots = [{ sku: 1, code: 'Tea-22' }]
  assert.equal(findScan('SKU-1', items, lots), 0)
  assert.equal(findScan('https://example.org/?batch=TEA-22', items, lots), 1)
  assert.throws(() => findScan('Tea-22', items, [...lots, { sku: 0, code: 'Tea-22' }]))
  assert.throws(() => findScan('SKU-3', items, lots))
  assert.equal(weigh(550, 50, 100), 5)
  assert.throws(() => weigh(543, 50, 100))
  testDrawer('T1')
  assert.equal(read('drawerTests.T1', 0), 1)
  assert.deepEqual(read('journal', []), [])
})
import {
  requestPrint,
  jobs as labelJobs,
  printable,
  lookupBatch,
} from '../src/features/packaging/labels.ts'
test('label printing gates, expiry, reprint reason and production passport recall', () => {
  const design = { width: 50, accent: '#116622', heading: 'Tea', price: true }
  assert.equal(printable()[0].code, 'OPEN')
  requestPrint(0, 'OPEN', 2, design, '')
  assert.throws(() => requestPrint(0, 'OPEN', 2, design, ''))
  requestPrint(0, 'OPEN', 1, design, 'Damaged')
  assert.equal(labelJobs().length, 2)
  save('batches', [{ parent: 'A', sku: 0, label: 'L1', status: 'Recalled', size: 100 }])
  save('purchases', [{ id: 'A', lot: 'L0', expiry: '2099-01-01' }])
  assert.equal(lookupBatch('l1').blocked, true)
  save('recallHolds', [0])
  assert.throws(() => requestPrint(0, 'OPEN', 2, design, 'On hold'))
  assert.deepEqual(printable(), [])
})
import { prepare, decideQuote, quotes } from '../src/features/trade/trade.ts'
test('consented quote snapshots, independent approval and one draft invoice', () => {
  const offer = { buyer: 'Shop', sku: 0, discount: 10, fee: 150, units: 4, consent: true, valid: today() }
  assert.throws(() => prepare({ ...offer, consent: false }))
  const id = prepare(offer)
  window.BimContent.products[0].price = 700
  assert.equal(quotes()[0].amount, 2310)
  assert.throws(() => decideQuote(id, 'Approve'))
  save('operator', 'Reviewer')
  decideQuote(id, 'Approve')
  decideQuote(id, 'Invoice')
  assert.throws(() => decideQuote(id, 'Invoice'))
  assert.equal(quotes()[0].state, 'Invoiced')
  assert.equal(aging().length, 1)
  assert.equal(aging()[0].state, 'Pending')
  assert.equal(book().length, 0)
  approve(quotes()[0].invoice)
  assert.equal(book().length, 1)
})
import { importSales, previewSales } from '../src/features/pos/transfer.ts'
import { balances } from '../src/features/inventory/stock.ts'
test('cash transfer checks duplicate IDs, price, lot, outlet, closed period and rolls back a partial batch', () => {
  const receipt = {
    id: 'abc12345',
    shift: 'SH-AF012345',
    at: Date.now(),
    units: { 0: -2 },
    sale: 1200,
    allocations: [{ sku: 0, code: 'OPEN', quantity: 2, expiry: '' }],
  }
  const file = (...rows) => JSON.stringify({ version: 1, outlet: 'HQ', rows })
  const data = file(receipt)
  assert.deepEqual(previewSales(data, 'HQ'), { count: 1, amount: 1200 })
  assert.throws(() => importSales(data, 'Other'))
  assert.throws(() => importSales(file(receipt, receipt), 'HQ'))
  assert.throws(() => importSales(file({ ...receipt, sale: 100 }), 'HQ'))
  assert.throws(() => importSales(file(receipt, { ...receipt, id: 'cab12345', allocations: [] }), 'HQ'))
  assert.equal(balances(1)[0], 40)
  save('closed', today())
  assert.throws(() => importSales(data, 'HQ'))
  save('closed', '')
  importSales(data, 'HQ')
  assert.throws(() => importSales(data, 'HQ'))
  assert.equal(balances(1)[0], 38)
  assert.equal(trial().sales, 1200)
})
