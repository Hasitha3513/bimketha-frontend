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
