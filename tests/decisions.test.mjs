import { flow } from '../src/features/records/directory.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { scenario } from './workspace-fixtures.mjs'
import { policies } from '../src/features/records/policies/index.ts'
import {
  baseLabels,
  directory,
  labels,
  inputs,
  rows,
  upsert,
  transition,
  checkRecord,
} from '../src/features/records/directory.ts'
import { save } from '../src/shared/storage.ts'

const state = new Map()
globalThis.window = new EventTarget()
globalThis.localStorage = {
  getItem: (key) => state.get(key) ?? null,
  setItem: (key, v) => state.set(key, v),
}
const screen = (id) => directory.find((s) => s.id === 'UX-' + id)
test('business rules match all screen IDs and retain existing value positions', () => {
  assert.equal(directory.length, 310)
  assert.deepEqual(Object.keys(policies).sort(), directory.map((s) => s.id).sort())
  for (const s of directory) {
    const base = baseLabels(s)
    assert.deepEqual(labels(s).slice(0, base.length), base)
    assert.equal(new Set(labels(s)).size, labels(s).length)
    assert.ok(policies[s.id].inputs.length)
  }
})
for (const group of new Set(directory.map((s) => s.group))) {
  test(group + ' · exercise each decision and reject malformed input without writing', () => {
    for (const s of directory.filter((x) => x.group === group)) {
      const valid = scenario(s)
      const result = checkRecord(s, valid)
      assert.equal(result.allowed, true, s.id + ' · ' + result.summary)
      assert.doesNotMatch(result.summary, /NaN|undefined|Infinity/)
      for (const input of policies[s.id].inputs) {
        const bad = valid.slice()
        const i = labels(s).indexOf(input.label)
        assert.ok(i >= 0)
        bad[i] =
          {
            date: '2027-02-29',
            time: '24:13',
            percent: '101',
            zero: '0.1',
            count: '0',
            money: '-1',
            positive: '0',
            signed: '1e3',
            choice: 'n/a',
            text: '   ',
          }[input.kind] || ''
        assert.throws(() => upsert(s, bad), undefined, s.id + ' · ' + input.label)
      }
      assert.equal(rows(s).length, 0)
    }
  })
}

const holds = [
  ['05-019', { 'Withdrawable balance': '100', Amount: '120' }],
  ['06-021', { Source: 'A', Destination: 'a' }],
  ['07-011', { Connection: 'Offline', 'Payment method': 'Card' }],
  ['07-014', { 'Bill total': '30.05' }],
  ['08-016', { 'Waste grams': '1' }],
  ['08-023', { 'Finished expiry': '2099-12-31', 'Source expiry': '2099-01-01' }],
  ['09-017', { 'Picked expiry': '2099-06-20' }],
  ['10-006', { 'Outstanding invoices': '501', 'Credit facility': '500' }],
  ['11-007', { 'Recipient check': 'Not verified' }],
  ['12-013', { 'Requested refund': '41' }],
  ['12-017', { 'Referrer ID': 'A', 'Referred account': 'a' }],
  ['13-004', { 'Credit amount': '50' }],
  ['13-015', { Assets: '10000' }],
  ['13-004', { Amount: '35' }],
  ['13-005', { Amount: '5' }],
  ['13-006', { Amount: '5' }],
  ['13-008', { Amount: '5' }],
  ['13-010', { 'Residual value': '1' }],
  ['09-007', { Expiry: '2000-01-01' }],
  ['15-002', { Response: '' }],
  ['14-014', { 'Correct answer': 'Unavailable' }],
  ['15-014', { 'Recovery minutes': '91', 'Recovery target': '90' }],
]
test('holds block movement and can be corrected with the same record ID', () => {
  for (const [id, changes] of holds) {
    state.clear()
    const s = screen(id),
      key = upsert(s, scenario(s, changes)),
      read = () => rows(s)[0]
    assert.equal(read().assessment.allowed, false, id)
    const prior = read()
    assert.throws(() => transition(s, prior, 'next', 'Check'), undefined, id)
    assert.deepEqual(read(), prior)
    assert.equal(upsert(s, scenario(s), prior), key)
    assert.equal(read().assessment.allowed, true)
    assert.equal(read().history.length, 2)
  }
})
test('known results include refunds, material quantities, transport, finance and campaigns', () => {
  for (const [id, changes, expected] of [
    ['05-009', { Amount: '150', Quantity: '4', 'Agent rate': '8', 'Returned value': '100' }, 40],
    ['06-008', { 'Opening time': '22:30', 'Closing time': '04:30' }, 6],
    ['07-012', { Amount: '1275.40', 'Cash tendered': '1500' }, 224.6],
    ['08-030', { 'Available grams': '10000', 'Unit fill grams': '75' }, 133],
    [
      '09-020',
      {
        'Daily demand': '8',
        'Lead days': '3',
        'Safety stock': '8',
        'Free stock': '5',
        'Inbound units': '2',
      },
      25,
    ],
    [
      '10-011',
      { 'Route distance km': '80', 'Average speed km/h': '40', Stops: '4', 'Minutes per stop': '7' },
      148,
    ],
    ['11-004', { 'Parcel count': '20', Rate: '210' }, 4200],
    ['12-013', { 'Captured amount': '2900', 'Already refunded': '125', 'Requested refund': '1000' }, 1775],
    [
      '13-010',
      { Amount: '35000', Cost: '35000', 'Residual value': '5000', 'Useful life months': '12' },
      2500,
    ],
    ['14-001', { 'Campaign revenue': '1500', Spend: '1000' }, 50],
    ['15-008', { 'Target users': '107', 'Rollout percent': '25' }, 26],
  ]) {
    const s = screen(id)
    assert.equal(checkRecord(s, scenario(s, changes)).amount, expected, id)
  }
})
test('in-progress entries revalidate current saved data rather than trusting their snapshot', () => {
  state.clear()
  const s = screen('08-023')
  upsert(s, scenario(s))
  const row = rows(s)[0]
  row.values[labels(s).indexOf('Source expiry')] = '2001-01-01'
  save('register.' + s.key, [row])
  assert.throws(() => transition(s, row, 'next'), /QC/)
})

import { post, assignTask, actionFor } from '../src/features/records/actions.ts'
import { jobs, resolve } from '../src/features/automation/rules.ts'
import { sources } from '../src/features/records/links.ts'
import { purchases, materials, runs, suppliers } from '../src/features/warehouse/supply.ts'
import { shifts, drawer, cashMovement } from '../src/features/pos/register.ts'
import { journals, decide } from '../src/features/finance/books.ts'
import { courses } from '../src/features/engagement/service.ts'
import { quotes } from '../src/features/trade/trade.ts'

function reset() {
  state.clear()
  window.BimContent = { products: [{ name: ['Tea'], price: 1000 }], club: { lots: [] } }
}
function reviewed(id, overrides = {}, link = false) {
  const s = screen(id)
  save('operator', 'Manager')
  const source = link ? sources(s)[0] : null
  if (link) assert.ok(source, id)
  const values = scenario(s, { ...source?.values, ...overrides }).map(String)
  const key = upsert(s, values, undefined, 'Manager', '', source?.id)
  const get = () => rows(s).find((r) => r.id === key)
  assert.throws(() => post(s, get(), {}))
  for (const step of flow(s).slice(1)) {
    const r = get()
    if (r.status === 'In review') save('operator', 'Reviewer')
    transition(s, r, 'next', 'Approved evidence')
    assert.equal(get().status, step)
  }
  return [s, get()]
}
test('workflow posts supplier, purchase, GRN, inspection and bulk reservation once with rollback', () => {
  reset()
  const [vendor, approved] = reviewed('09-002', { Supplier: 'Hill' })
  const ref = post(vendor, approved, { contact: 'Agent' })
  assert.equal(suppliers()[0].id, ref)
  assert.throws(() => post(vendor, approved, { contact: 'Test' }))
  const [po, row] = reviewed('09-006', {
    Supplier: 'Hill',
    Product: 'Tea',
    Quantity: '10',
    'Unit cost': '1000',
  })
  post(po, row, { sku: '0', vendor: ref, grams: '1000' })
  assert.equal(purchases()[0].grams, 10000)
  const grn = reviewed(
    '09-007',
    { 'Supplier batch': 'S001', 'Received kg': '10', Expiry: '2099-12-31' },
    true,
  )
  post(...grn, { bin: 'A-1' })
  assert.equal(purchases()[0].status, 'Inspection')
  post(...reviewed('09-008', {}, true), {})
  materials(10)
  const batch = reviewed('08-013', { Product: 'Tea', 'Grams per pack': '100', 'Planned packs': '10' }, true)
  assert.throws(() => post(...batch, { child: 'S001', waste: '0', rejects: '0' }))
  assert.equal(runs().length, 0)
  assert.equal(rows(batch[0])[0].posting, undefined)
  post(...batch, { child: 'FIN1', waste: '0', rejects: '0' })
  assert.equal(purchases()[0].left, 9000)
  assert.equal(runs().length, 1)
})
test('cash actions refresh the drawer, reject stale totals and block duplicate application', () => {
  reset()
  const id = post(
    ...reviewed('07-003', { Terminal: 'Desk', 'Opening cash': '100', 'Float counted': '100' }),
    { cashier: 'Test' },
  )
  const movement = reviewed('07-021', { Type: 'Cash in', Amount: '25' }, true)
  post(...movement, {})
  assert.equal(drawer(shifts()[0]), 125)
  const close = reviewed('07-022', { 'Counted cash': '125' }, true)
  cashMovement(id, 5, 'Change')
  assert.throws(() => post(...close, {}), /changed/)
  assert.ok(!shifts()[0].end)
  post(...reviewed('07-022', { 'Counted cash': '130' }, true), {})
  assert.ok(shifts()[0].end)
})
test('journal goes to a separate reviewer and cannot post twice', () => {
  reset()
  const [s, r] = reviewed('13-004', { 'Debit account': 'Cash', 'Credit account': 'Bank' })
  const entry = post(s, r, {})
  assert.equal(journals()[0].id, entry)
  assert.throws(() => decide(entry, true))
  save('operator', 'Accounts')
  decide(entry, true)
  assert.equal(journals()[0].status, 'Approved')
  assert.equal(actionFor(s, rows(s)[0]), undefined)
  assert.throws(() => post(s, rows(s)[0], {}))
})
test('quoted amount, buyer consent, draft course and assigned work are connected', () => {
  reset()
  const quote = reviewed('05-031', {
    Product: 'Tea',
    Company: 'Demo',
    'Quote amount': '10000',
    Quantity: '10',
  })
  const data = { valid: '2099-01-01', sku: '0', discount: '0', fee: '0', consent: 'Pending' }
  assert.throws(() => post(...quote, data))
  post(...quote, { ...data, consent: 'Confirmed' })
  assert.equal(quotes()[0].amount, 10000)
  const [s, r] = reviewed('14-014')
  post(s, r, { title: 'Tasting', content: 'Tea types' })
  assert.equal(courses()[0].published, false)
  const row = rows(s)[0]
  assignTask(s, row)
  assert.throws(() => assignTask(s, row))
  const j = jobs()[0]
  assert.ok(j.link.endsWith(row.id))
  save('operator', row.owner)
  resolve(j.key, 'Checked')
  resolve(j.key, 'Completed')
  assert.equal(jobs()[0].status, 'Resolved')
})

import { aging, assetReport, budgets, issue } from '../src/features/finance/operations.ts'
import { enter } from '../src/features/account/profiles.ts'
import { people } from '../src/features/people/workforce.ts'
import { ticket, tickets } from '../src/features/engagement/service.ts'
import { today } from '../src/shared/storage.ts'
function signOff(id) {
  save('operator', 'Accounts')
  decide(id, true)
}
for (const [id, type, label] of [
  ['13-005', 'Invoice', 'Receipts applied'],
  ['13-006', 'Bill', 'Payments applied'],
  ['13-008', 'Invoice', 'Allocation'],
]) {
  test(id + ' allocates once, holds pending funds and releases them only on rejection', () => {
    reset()
    save('operator', 'Manager')
    const doc = issue(
      { ref: 'DOC1', party: 'Store', type, due: '2099-01-01', amount: 1000, centre: 'HQ' },
      0,
    )
    signOff(doc)
    const pair = reviewed(id, { [label]: '120', Amount: '120' }, true)
    const stale = reviewed(id, { [label]: '50', Amount: '50' }, true)
    const pending = post(...pair, {})
    assert.equal(aging()[0].available, 880)
    assert.equal(aging()[0].open, 1000)
    assert.throws(() => post(...pair, {}))
    assert.throws(() => post(...stale, {}), /changed/)
    save('operator', 'Accounts')
    decide(pending, false)
    assert.equal(aging()[0].available, 1000)
    save('operator', 'Reviewer')
    signOff(post(...stale, {}))
    assert.equal(aging()[0].open, 950)
  })
}
test('an approved asset supports depreciation and a reviewed budget reaches finance', () => {
  reset()
  const period = today().slice(0, 7)
  const asset = reviewed('13-010', {
    Reference: 'Equipment',
    Amount: '1300',
    Cost: '1300',
    'Residual value': '100',
    'Useful life months': '12',
  })
  const ref = post(...asset, { month: period, centre: 'HQ' })
  assert.equal(assetReport()[0].due, false)
  signOff(ref)
  assert.equal(assetReport()[0].next, 100)
  assert.equal(assetReport()[0].due, true)
  post(...reviewed('13-012', { Budget: '2500' }), { month: period, centre: 'HQ' })
  assert.deepEqual(budgets(), [{ centre: 'HQ', month: period, limit: 2500 }])
})
test('staff, wholesale quotes and lesson drafts keep their distinct review boundaries', () => {
  reset()
  const staff = reviewed('06-009', { Employee: 'Employee 2', Role: 'Assistant' })
  assert.throws(() => post(...staff, { rate: '-2' }))
  assert.equal(people().length, 0)
  post(...staff, { rate: '2200' })
  assert.equal(people()[0].status, 'Applicant')
  assert.equal(people()[0].department, 'Demo')
  const quote = reviewed('10-005', {
    Product: 'Tea',
    Company: 'Wholesale store',
    Quantity: '20',
    'Quoted rate': '950',
  })
  const data = { valid: '2099-01-01', sku: '0', discount: '0', fee: '0', consent: 'Confirmed' }
  assert.throws(() => post(...quote, data))
  post(...quote, { ...data, discount: '5' })
  assert.equal(quotes()[0].amount, 19000)
  const course = reviewed('14-012', { Course: 'Tea tasting', Lesson: 'Brew a sample' })
  post(...course, { question: 'What do we brew?', answer: 'Tea' })
  assert.equal(courses()[0].title, 'Tea tasting')
  assert.equal(courses()[0].published, false)
})
test('customer reply resolves only the linked open ticket', () => {
  reset()
  enter('customer@example.test', 'Customer', 'Email')
  ticket('Question one', 'Delivery window')
  const target = ticket('Question two', 'Collection point')
  const pair = reviewed('15-002', { Response: 'At the counter' }, true)
  assert.equal(post(...pair, {}), target)
  assert.equal(tickets()[0].response, 'At the counter')
  assert.equal(tickets()[0].status, 'Resolved')
  assert.equal(tickets()[1].status, 'Open')
  assert.throws(() => post(...pair, {}))
})

test('linked receiving uses grams, requires full weight and checks the source again', () => {
  reset()
  const ref = post(...reviewed('09-002', { Supplier: 'Hill' }), { contact: 'Agent' })
  post(...reviewed('09-006', { Supplier: 'Hill', Product: 'Tea', Quantity: '1', 'Unit cost': '30' }), {
    sku: '0',
    vendor: ref,
    grams: '125',
  })
  const grn = screen('09-007'),
    source = sources(grn)[0]
  const partial = scenario(grn, { ...source.values, 'Received kg': '0.100', Expiry: '2099-12-01' }).map(
    String,
  )
  assert.equal(checkRecord(grn, partial).allowed, true)
  upsert(grn, partial, undefined, 'Manager', '', source.id)
  const draft = rows(grn)[0]
  assert.equal(draft.assessment.allowed, false)
  assert.throws(() => transition(grn, draft, 'next', 'Received'))
  const full = partial.slice()
  full[labels(grn).indexOf('Received kg')] = '0.125'
  upsert(grn, full, draft, 'Manager', '', source.id)
  assert.ok(rows(grn)[0].assessment.allowed)
})
