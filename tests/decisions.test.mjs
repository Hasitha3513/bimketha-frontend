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
    ['13-010', { Cost: '35000', 'Residual value': '5000', 'Useful life months': '12' }, 2500],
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
