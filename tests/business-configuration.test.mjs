// Local demonstration only. No policy may post to the ledger.
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import {
  draft,
  policies,
  previewPlan,
  reviseGuidance,
  guidance,
  sampleBands,
  reviewPlan,
  revisionKey,
  terms,
} from '../src/features/governance/policy.ts'
import {
  agreement,
  taxes,
  freeze,
  snapshots,
  adjustment,
  statement,
  salesBasis,
} from '../src/features/governance/statements.ts'
import { Royalty, royaltyBasis } from '../src/features/governance/Policies.tsx'
import { exportPlan, inspectPlan, restore } from '../src/features/governance/restore.ts'
import { save, today } from '../src/shared/storage.ts'
import { leaders } from '../src/features/partners/agent.ts'
import { assign } from '../src/features/admin/assignments.ts'
import { journals } from '../src/features/finance/books.ts'
import { activeUser, enter } from '../src/features/account/profiles.ts'
import { storefrontRequest } from '../src/features/cart/submit.ts'
import { orders } from '../src/features/orders/fulfillment.ts'

const store = new Map()
globalThis.window = new EventTarget()
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
beforeEach(() => {
  store.clear()
  window.BimContent = {
    products: [{ price: 600, name: ['Tea'], cat: 0 }],
    club: { lots: [{ code: 'TEST', expiry: '2099-01-01' }] },
  }
})
const plan = (kind, mode, value = 5) => ({
  kind,
  mode,
  value,
  start: '2025-01-01',
  end: '2025-01-31',
  threshold: 1000,
  upper: 10,
})
const bonus = plan('Bonus', 'Progressive')
const royalty = plan('Royalty', 'Percent')
const tax = plan('Tax', 'Exclusive', 10)
const calc = (p, n) => previewPlan(p, n, p.end)
const at = Date.parse('2025-01-15T12:00:00Z')
function sales(...changes) {
  const value = changes.map((change, i) => ({
    id: 'DEMO-' + i,
    stage: 3,
    at,
    amount: 1500,
    benefits: { agent: 'Test', eligible: 1200 },
    ...change,
  }))
  save('accounts', [{ data: { orders: { value, revision: 1 } } }])
  return leaders(bonus.start, bonus.end)
}
const movement = (outlet, sale) => ({ at, outlet, sale })
const quote = (outlet) => renderToStaticMarkup(createElement(Royalty, { outlet }))

test('BC-01 disabled bonus does not pay on any basis', () => {
  for (const n of [0, 1000, 1000000]) assert.equal(calc({ ...bonus, mode: 'Disabled' }, n).amount, 0)
})
test('BC-02 fixed bonus respects its period', () => {
  const fixed = plan('Bonus', 'Fixed', 400)
  assert.equal(calc(fixed, 3500).amount, 400)
  assert.equal(previewPlan(fixed, 3500, '2025-02-01').amount, 0)
})
test('BC-03 whole amount requires ordered tiers and rejects unknown modes', () => {
  const whole = { ...bonus, mode: 'Whole amount', bands: sampleBands() }
  assert.equal(calc(whole, 300000).amount, 3000)
  assert.deepEqual(
    [99999, 100000, 250000, 500000, 1000000].map((n) => calc(whole, n).amount),
    [0, 500, 2500, 7500, 20000],
  )
  assert.throws(
    () =>
      draft({
        ...whole,
        bands: [
          { from: 0, rate: 0 },
          { from: 0, rate: 5 },
        ],
      }),
    /increasing/,
  )
  assert.throws(() => draft({ ...bonus, mode: 'Whole tier' }), /option/)
  assert.deepEqual(policies(), [])
})
test('BC-04 progressive rates are marginal', () => {
  assert.equal(calc(bonus, 1200).amount, 70)
  assert.equal(calc(bonus, 2500).amount, 200)
})
test('BC-05 below, at and above threshold', () => {
  const bases = [999, 1000, 1001]
  assert.deepEqual(
    bases.map((n) => calc({ ...bonus, mode: 'Threshold' }, n).amount),
    [0, 5, 5],
  )
  assert.deepEqual(
    bases.map((n) => calc(bonus, n).amount),
    [49.95, 50, 50.1],
  )
  assert.throws(() => calc({ ...bonus, threshold: 0 }, 1000), /threshold/)
})
test('BC-06 independent upper rate and maximum bonus cap', () => {
  assert.equal(calc(bonus, 2000).amount, 150)
  assert.equal(calc({ ...bonus, cap: 80 }, 2000).amount, 80)
  assert.throws(() => calc({ ...bonus, upper: 101 }, 2000), /range/)
})
test('BC-07 exclude cancelled, pending and out-of-period sales', () => {
  assert.deepEqual(sales({}, { cancellation: { status: 'Cancelled' } }, { stage: 1 }, { at: 0 }), [
    { agent: 'Test', sales: 1200, rank: 1 },
  ])
})
test('BC-08 refunded sale leaves agent preview basis', () => {
  const previous = sales({}, {})[0].sales
  const current = sales({}, { claim: { state: 'Refunded' } })[0].sales
  assert.equal(calc(bonus, previous).amount, 190)
  assert.equal(calc(bonus, current).amount, 70)
})
test('BC-09 repeated previews create no calculation or ledger records', () => {
  draft(bonus)
  const snapshot = [...store]
  for (let i = 0; i < 3; i++) assert.equal(calc(policies()[0], 1200).amount, 70)
  assert.deepEqual([...store], snapshot)
})
function history(p) {
  draft(p, true)
  const original = policies()[0]
  draft({ ...p, value: 20 })
  assert.deepEqual(policies()[1], original)
  return calc(policies()[1], 1200).amount
}
test('BC-10 historical bonus is unchanged', () => assert.equal(history(bonus), 70))
test('BC-11 disabled royalty has no charge', () =>
  assert.equal(calc({ ...royalty, mode: 'Disabled' }, 100000).amount, 0))
test('BC-12 fixed royalty ignores turnover magnitude', () => {
  const fee = plan('Royalty', 'Fixed', 300)
  assert.deepEqual(
    [500, 50000].map((n) => calc(fee, n).amount),
    [300, 300],
  )
})
test('BC-13 editable percentage royalty', () => {
  assert.equal(calc(royalty, 100000).amount, 5000)
  assert.equal(calc({ ...royalty, value: 3 }, 100000).amount, 3000)
})
test('BC-14 combined fee, limits and invalid model', () => {
  const p = { ...royalty, mode: 'Combined', fixed: 2000 }
  assert.equal(calc(p, 100000).amount, 7000)
  assert.equal(calc({ ...p, minimum: 7500 }, 100000).amount, 7500)
  assert.equal(calc({ ...p, cap: 6800 }, 100000).amount, 6800)
  assert.equal(calc({ ...p, mode: 'Royalty-free', minimum: 900 }, 100000).amount, 0)
  assert.throws(() => calc({ ...p, minimum: 3000, cap: 2000 }, 10000), /Maximum/)
  assert.throws(() => draft({ ...royalty, mode: 'Fixed plus percent' }, true), /option/)
  assert.equal(policies().length, 0)
})
test('BC-15 progressive royalty splits at the threshold', () => {
  assert.equal(calc({ ...royalty, mode: 'Progressive' }, 1700).amount, 120)
})
test('BC-16 common royalty component uses the pending revision and ignores a newer draft', () => {
  save('journal', [movement('A', 100000)])
  const id = draft(royalty, true)
  draft({ ...royalty, value: 20 })
  const html = quote('A')
  assert.ok(html.includes(id))
  assert.match(html, /100000 → 5000 · no posting/)
})
test('BC-17 shared component isolates franchise agreements and turnover', () => {
  save('journal', [movement('A', 1000), movement('B', 2500), { ...movement('B', 100), at: 0 }])
  draft(royalty, true)
  assert.match(quote('A'), /1000 → 50/)
  assert.match(quote('B'), /2500 → 125/)
  partners()
  const a = approve({ ...royalty, member: 'Amy', outlet: 'A' })
  assert.equal(agreement('A', atDay).id, a.id)
  assert.equal(agreement('B', atDay), undefined)
})
test('BC-18 historical royalty retains old percentage', () => assert.equal(history(royalty), 60))
test('BC-19 refund reduces eligible turnover, negative basis requires review', () => {
  draft(royalty, true)
  save('journal', [movement('A', 100000), movement('A', -10000)])
  assert.equal(royaltyBasis('A', royalty), 90000)
  assert.match(quote('A'), /90000 → 4500/)
  save('journal', [movement('A', -10000)])
  assert.match(quote('A'), /Review negative turnover/)
})
test('BC-20 requesting review cannot post a royalty', () => {
  save('journal', [movement('A', 3000)])
  draft(royalty, true)
  const snapshot = [...store]
  assert.match(quote('A'), /no posting/)
  assert.deepEqual(journals(), [])
  assert.deepEqual([...store], snapshot)
})
test('BC-21 inclusive sample splits 1100 into 1000 and 100', () => {
  assert.deepEqual(calc({ ...tax, mode: 'Inclusive' }, 1100), {
    base: 1100,
    net: 1000,
    total: 1100,
    amount: 100,
    effective: true,
  })
})
test('BC-22 exclusive sample adds 100 to 1000', () => {
  assert.deepEqual(calc(tax, 1000), { base: 1000, net: 1000, total: 1100, amount: 100, effective: true })
})
test('BC-23 exemption leaves the full amount', () => {
  const result = calc({ ...tax, mode: 'Exempt' }, 1100)
  assert.equal(result.amount, 0)
  assert.equal(result.total, 1100)
})
test('BC-24 zero rate, zero basis and disabled tax', () => {
  assert.equal(calc({ ...tax, value: 0 }, 1000).total, 1000)
  assert.equal(calc(tax, 0).total, 0)
  assert.equal(calc({ ...tax, mode: 'Disabled' }, 1000).total, 1000)
})
test('BC-25 invalid tax rates cannot create revisions', () => {
  for (const value of [-1, 101, NaN, Infinity, 1.555])
    assert.throws(() => draft({ ...tax, value }), /nonnegative|range/)
  assert.deepEqual(policies(), [])
})
test('BC-26 effective dates include both endpoints and reject reversed periods', () => {
  assert.deepEqual(
    ['2024-12-31', tax.start, tax.end, '2025-02-01'].map((d) => previewPlan(tax, 1000, d).amount),
    [0, 100, 100, 0],
  )
  assert.throws(() => draft({ ...tax, end: '2024-12-31' }), /dates/)
})
test('BC-27 inclusive tax rounds to cents', () => {
  assert.equal(calc({ ...tax, mode: 'Inclusive' }, 100).amount, 9.09)
  assert.equal(calc({ ...tax, mode: 'Inclusive' }, 10).amount, 0.91)
})
test('BC-28 product and category assignment preserve catalog', () => {
  const original = structuredClone(window.BimContent)
  draft(tax, true)
  calc(tax, 600)
  const category = approve({ ...tax, scope: 'Category', target: '0', reference: 'C' })
  const product = approve({ ...tax, scope: 'Product', target: '0', reference: 'P' })
  const ctx = { sku: '0', category: '0', invoice: 'test' }
  assert.deepEqual(
    taxes(ctx, atDay).map((p) => p.id),
    [product.id, category.id],
  )
  assert.equal(taxes({ ...ctx, sku: '1' }, atDay)[0].id, category.id)
  assert.deepEqual(window.BimContent, original)
})
test('BC-29 historic tax calculation retains the original rate', () => assert.equal(history(tax), 120))
test('BC-30 pending tax does not change a real simulated checkout', () => {
  const now = today()
  draft({ ...tax, start: now, end: now }, true)
  enter('sample@example.test', 'Sample', 'Local')
  storefrontRequest(
    'data',
    {
      kind: 'orders',
      revision: 0,
      value: [
        { id: 'BK', amount: 1200, stage: 1, items: { 0: 2 }, payment: { method: 'Online' }, shipping: 0 },
      ],
    },
    activeUser().ref,
  )
  assert.equal(orders(activeUser())[0].amount, 1200)
})
test('BC-31 persisted draft is independent of later form edits', () => {
  const p = { ...tax }
  const id = draft(p)
  p.value = 0
  assert.deepEqual(JSON.parse(store.get('bimketha.web.1.operations')).policyPreviews, [
    { ...tax, id, status: 'Draft', by: 'Manager', version: 1 },
  ])
})
test('BC-32 invalid draft and reasoned rejection', () => {
  assert.throws(() => draft({ ...tax, start: '2025-02-30' }), /dates/)
  assert.equal(store.size, 0)
  draft(tax, true)
  const r = policies()[0]
  save('operator', 'Reviewer')
  assert.throws(() => reviewPlan(r, 'Rejected', ''), /reason/)
  reviewPlan(r, 'Rejected', 'Wrong period')
  assert.equal(policies()[0].reason, 'Wrong period')
  assert.equal(policies()[0].status, 'Rejected')
})
test('BC-33 independent approval and stale decision', () => {
  draft(bonus, true)
  assert.equal(policies()[0].status, 'Pending approval')
  const r = policies()[0]
  assert.throws(() => reviewPlan(r, 'Approved', 'Self'), /Independent/)
  save('operator', 'Reviewer')
  reviewPlan(r, 'Approved', 'Verified')
  assert.equal(policies()[0].status, 'Approved')
  assert.throws(() => reviewPlan(r, 'Rejected', 'Again'), /Stale/)
  assert.deepEqual(journals(), [])
})
test('BC-34 restoring a pending revision creates a non-posting draft', async () => {
  draft(royalty, true)
  const file = await exportPlan()
  store.clear()
  await restore(file, '[]')
  assert.equal(policies()[0].status, 'Draft')
  assert.equal(calc(policies()[0], 100000).amount, 5000)
})
test('BC-35 stale restore and stale guidance cannot overwrite current edits', async () => {
  draft(bonus)
  const file = await exportPlan()
  store.clear()
  const { before } = await inspectPlan(file)
  draft(tax)
  reviseGuidance('', 'Test delivery', 'Test return')
  const snapshot = [...store]
  await assert.rejects(restore(file, before), /changed/)
  assert.throws(() => reviseGuidance('', 'Old', 'Old'), /Refresh/)
  assert.equal(guidance()[0].delivery, 'Test delivery')
  assert.deepEqual([...store], snapshot)
})
test('BC-36 cashier cannot submit policies or alter guidance', () => {
  save('staffPreview', assign('Sample', 'Cashier', 'HQ'))
  const snapshot = [...store]
  for (const p of [bonus, royalty, tax]) assert.throws(() => draft(p, true), /Head office/)
  assert.throws(() => reviseGuidance('', 'Change', 'Return'), /head office/)
  assert.deepEqual([...store], snapshot)
})

const atDay = '2025-01-20'
function approve(p) {
  save('operator', 'Manager')
  draft(p, true)
  save('operator', 'Reviewer')
  reviewPlan(policies()[0], 'Approved', 'Demo reviewed')
  return policies()[0]
}
function partners() {
  save(
    'accounts',
    ['Amy', 'Ben'].map((ref) => ({ ref, data: { applications: { value: [{ role: 1 }] } } })),
  )
  save('applications', { Amy0: 'Approved', Ben0: 'Approved' })
  save('outlets', [
    { id: 'A', owner: 'Amy', active: true },
    { id: 'B', owner: 'Ben', active: true },
  ])
}
test('monthly bonus, percent, progressive boundaries and zero activity', () => {
  const p = { ...bonus, bands: sampleBands() }
  assert.deepEqual(
    [0, 100000, 250000, 300000, 500000, 1000000].map((n) => calc(p, n).amount),
    [0, 0, 750, 1250, 3250, 10750],
  )
  assert.equal(calc({ ...bonus, mode: 'Fixed' }, 0).amount, 0)
  assert.equal(calc({ ...bonus, mode: 'Percent', value: 1.5 }, 10000).amount, 150)
  assert.equal(calc({ ...bonus, mode: 'Monthly target' }, 999).amount, 0)
  assert.equal(calc({ ...bonus, mode: 'Monthly target' }, 1000).amount, 5)
  assert.equal(calc({ ...bonus, minimum: 2000 }, 1500).amount, 0)
  assert.throws(() => calc({ ...bonus, mode: 'Percent', value: -1 }, 900), /range/)
  assert.throws(() => calc(p, -10), /basis/)
})
test('approved monthly agent snapshot preserves amounts, exclusions and reversals', () => {
  const order = { stage: 3, at, amount: 1500, benefits: { agent: 'Sue', eligible: 1200 } }
  const value = [
    order,
    { ...order, at: Date.parse('2025-02-01') },
    { ...order, claim: { state: 'Refunded' } },
    { ...order, cancellation: { status: 'Cancelled' } },
  ]
  save('accounts', [
    { ref: 'Sue', data: { applications: { value: [{ role: 0 }] } } },
    { ref: 'Buyer', data: { orders: { value } } },
  ])
  save('applications', { Sue0: 'Approved' })
  const p = approve({ ...bonus, member: 'Sue', end: '2025-02-28' })
  assert.equal(statement(p, 'Sue', atDay).amount, 70)
  assert.equal(salesBasis('Sue', { ...bonus, basis: 'Order total' }), 1500)
  freeze(p, atDay, 'Sue', 1200)
  assert.throws(() => freeze(p, atDay, 'Sue', 1200), /Already/)
  assert.equal(adjustment(p, 1200, 1200).change, -70)
  assert.throws(() => statement(p, 'Ben', atDay), /eligible/)
  save('applications', { Sue0: 'Suspended' })
  assert.throws(() => statement(p, 'Sue', atDay), /eligible/)
  assert.equal(snapshots()[0].amount, 70)
  assert.deepEqual(journals(), [])
})
test('franchise view and HQ share approved revision without cross-outlet leakage', () => {
  enter('sample@example.test', 'Sample', 'Local')
  const member = activeUser()
  member.data.applications = { value: [{ role: 1 }], revision: 1 }
  save('accounts', [member])
  save('applications', { [member.ref + '0']: 'Approved' })
  save('outlets', [
    { id: 'A', owner: member.ref, active: true },
    { id: 'B', owner: 'Other', active: true },
  ])
  save('journal', [{ at: Date.now(), outlet: 'A', sale: 100000 }])
  const p = approve({
    ...royalty,
    start: today(),
    end: today(),
    reference: 'Demo royalty',
    member: member.ref,
  })
  const memberQuote = (outlet) => renderToStaticMarkup(createElement(Royalty, { outlet, memberView: true }))
  assert.equal(memberQuote('A'), quote('A'))
  assert.match(memberQuote('A'), /100000 → 5000/)
  assert.equal(memberQuote('B'), '')
  freeze(p, today(), 'A', 100000)
  save('journal', [
    { at: Date.now(), outlet: 'A', sale: 100000 },
    { at: Date.now(), outlet: 'A', sale: -10000 },
  ])
  assert.equal(statement(p, 'A', today()).amount, 4500)
  assert.equal(adjustment(p, 100000, 10000).change, -500)
  assert.equal(snapshots()[0].amount, 5000)
  assert.deepEqual(journals(), [])
})
test('invoice precedence, old snapshot, duplicate and stale draft protections', () => {
  const key = revisionKey()
  const standard = approve({ ...tax, reference: 'Standard' })
  assert.throws(() => draft(tax, false, key), /Reload/)
  const ctx = { invoice: 'INV', sku: '0', category: '0' }
  const invoice = approve({ ...tax, reference: 'Special', scope: 'Invoice', target: 'INV', mode: 'Exempt' })
  assert.equal(taxes(ctx, atDay)[0].reference, 'Special')
  assert.equal(taxes(ctx, '2025-03-01').length, 0)
  assert.throws(() => freeze(standard, atDay, 'INV', 1000, ctx), /precedence/)
  freeze(invoice, atDay, 'INV', 1000, ctx)
  assert.throws(() => freeze(invoice, atDay, 'INV', 1000, ctx), /Already/)
  draft({ ...terms(invoice), mode: 'Exclusive' })
  assert.equal(snapshots()[0].amount, 0)
  assert.equal(snapshots()[0].plan.reference, 'Special')
  assert.deepEqual(journals(), [])
})

test('backup round trip retains configured tiers, restores as draft and rejects duplicate updates', async () => {
  const p = { ...bonus, name: 'Local', bands: sampleBands() }
  const original = approve(p)
  const file = await exportPlan()
  store.clear()
  await restore(file, '[]')
  const restored = policies()[0]
  assert.equal(restored.status, 'Draft')
  assert.deepEqual(terms(restored), terms(original))
  assert.equal(calc(restored, 300000).amount, 1250)
  assert.throws(() => draft(p), /Identical/)
  reviewPlan(restored, 'Pending approval', '')
  assert.throws(() => reviewPlan(restored, 'Pending approval', ''), /Stale/)
})
