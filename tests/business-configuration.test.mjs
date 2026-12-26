// Characterize the current non-posting contract. A boundary check for an
// unavailable mode does not certify that mode as implemented.
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { draft, policies, previewPlan, reviseGuidance, guidance } from '../src/features/governance/policy.ts'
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
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k,v) => store.set(k,v) }
beforeEach(() => {
  store.clear()
  window.BimContent = {
    products: [{ price: 600, name: ['Tea'], cat: 0 }],
    club: { lots: [{ code: 'TEST', expiry: '2099-01-01' }] },
  }
})
const plan = (kind, mode, value = 5) => ({
  kind, mode, value, start: '2025-01-01', end: '2025-01-31', threshold: 1000, upper: 10,
})
const bonus = plan('Bonus','Progressive')
const royalty = plan('Royalty','Percent')
const tax = plan('Tax','Exclusive',10)
const calc = (p, n) => previewPlan(p,n,p.end)
const at = Date.parse('2025-01-15T12:00:00Z')
function sales(...changes) {
  const value = changes.map((change,i) => ({
    id: 'DEMO-'+i, stage: 3, at, amount: 1500, benefits: {agent:'Test', eligible:1200}, ...change,
  }))
  save('accounts',[{data:{orders:{value,revision:1}}}])
  return leaders(bonus.start,bonus.end)
}
const movement = (outlet,sale) => ({at,outlet,sale})
const quote = outlet => renderToStaticMarkup(createElement(Royalty,{outlet}))

test('BC-01 disabled bonus does not pay on any basis', () => {
  for (const n of [0,1000,1000000]) assert.equal(calc({...bonus,mode:'Disabled'},n).amount,0)
})
test('BC-02 fixed bonus respects its period', () => {
  const fixed = plan('Bonus','Fixed',400)
  assert.equal(calc(fixed,3500).amount,400)
  assert.equal(previewPlan(fixed,3500,'2025-02-01').amount,0)
})
test('BC-03 boundary: no whole-amount tier activation', () => {
  assert.throws(() => draft({...bonus,mode:'Whole tier'}), /option/)
  assert.deepEqual(policies(),[])
})
test('BC-04 progressive rates are marginal', () => {
  assert.equal(calc(bonus,1200).amount,70)
  assert.equal(calc(bonus,2500).amount,200)
})
test('BC-05 below, at and above threshold', () => {
  const bases = [999,1000,1001]
  assert.deepEqual(bases.map(n => calc({...bonus,mode:'Threshold'},n).amount),[0,5,5])
  assert.deepEqual(bases.map(n => calc(bonus,n).amount),[49.95,50,50.1])
  assert.throws(() => calc({...bonus,threshold:0},1000), /threshold/)
})
test('BC-06 boundary: upper rate is not a bonus cap', () => {
  assert.equal(calc(bonus,2000).amount,150)
  assert.throws(() => calc({...bonus,upper:101},2000), /range/)
})
test('BC-07 exclude cancelled, pending and out-of-period sales', () => {
  assert.deepEqual(sales({}, {cancellation:{status:'Cancelled'}}, {stage:1}, {at:0}),
    [{agent:'Test',sales:1200,rank:1}])
})
test('BC-08 refunded sale leaves agent preview basis', () => {
  const previous = sales({},{})[0].sales
  const current = sales({}, {claim:{state:'Refunded'}})[0].sales
  assert.equal(calc(bonus,previous).amount,190)
  assert.equal(calc(bonus,current).amount,70)
})
test('BC-09 repeated previews create no calculation or ledger records', () => {
  draft(bonus)
  const snapshot = [...store]
  for (let i=0;i<3;i++) assert.equal(calc(policies()[0],1200).amount,70)
  assert.deepEqual([...store],snapshot)
})
function history(p) {
  draft(p,true)
  const original = policies()[0]
  draft({...p,value:20})
  assert.deepEqual(policies()[1],original)
  return calc(policies()[1],1200).amount
}
test('BC-10 historical bonus is unchanged', () => assert.equal(history(bonus),70))
test('BC-11 disabled royalty has no charge', () => assert.equal(calc({...royalty,mode:'Disabled'},100000).amount,0))
test('BC-12 fixed royalty ignores turnover magnitude', () => {
  const fee = plan('Royalty','Fixed',300)
  assert.deepEqual([500,50000].map(n => calc(fee,n).amount),[300,300])
})
test('BC-13 editable percentage royalty', () => {
  assert.equal(calc(royalty,100000).amount,5000)
  assert.equal(calc({...royalty,value:3},100000).amount,3000)
})
test('BC-14 boundary: combined fees cannot be silently submitted', () => {
  assert.throws(() => draft({...royalty,mode:'Fixed plus percent'},true), /option/)
  assert.equal(policies().length,0)
})
test('BC-15 progressive royalty splits at the threshold', () => {
  assert.equal(calc({...royalty,mode:'Progressive'},1700).amount,120)
})
test('BC-16 common royalty component uses the pending revision and ignores a newer draft', () => {
  save('journal',[movement('A',100000)])
  const id = draft(royalty,true)
  draft({...royalty,value:20})
  const html = quote('A')
  assert.ok(html.includes(id))
  assert.match(html,/100000 → 5000 · no posting/)
})
test('BC-17 boundary: turnover is outlet-specific under one shared plan', () => {
  save('journal',[movement('A',1000),movement('B',2500),{...movement('B',100),at:0}])
  draft(royalty,true)
  assert.match(quote('A'),/1000 → 50/)
  assert.match(quote('B'),/2500 → 125/)
})
test('BC-18 historical royalty retains old percentage', () => assert.equal(history(royalty),60))
test('BC-19 refund reduces eligible turnover, negative basis requires review', () => {
  draft(royalty,true)
  save('journal',[movement('A',100000),movement('A',-10000)])
  assert.equal(royaltyBasis('A',royalty),90000)
  assert.match(quote('A'),/90000 → 4500/)
  save('journal',[movement('A',-10000)])
  assert.match(quote('A'),/Review negative turnover/)
})
test('BC-20 requesting review cannot post a royalty', () => {
  save('journal',[movement('A',3000)])
  draft(royalty,true)
  const snapshot = [...store]
  assert.match(quote('A'),/no posting/)
  assert.deepEqual(journals(),[])
  assert.deepEqual([...store],snapshot)
})
test('BC-21 inclusive sample splits 1100 into 1000 and 100', () => {
  assert.deepEqual(calc({...tax,mode:'Inclusive'},1100),{base:1100,net:1000,total:1100,amount:100,effective:true})
})
test('BC-22 exclusive sample adds 100 to 1000', () => {
  assert.deepEqual(calc(tax,1000),{base:1000,net:1000,total:1100,amount:100,effective:true})
})
test('BC-23 exemption leaves the full amount', () => {
  const result = calc({...tax,mode:'Exempt'},1100)
  assert.equal(result.amount,0)
  assert.equal(result.total,1100)
})
test('BC-24 zero rate, zero basis and disabled tax', () => {
  assert.equal(calc({...tax,value:0},1000).total,1000)
  assert.equal(calc(tax,0).total,0)
  assert.equal(calc({...tax,mode:'Disabled'},1000).total,1000)
})
test('BC-25 invalid tax rates cannot create revisions', () => {
  for (const value of [-1,101,NaN,Infinity,1.5]) assert.throws(() => draft({...tax,value}), /nonnegative|range/)
  assert.deepEqual(policies(),[])
})
test('BC-26 effective dates include both endpoints and reject reversed periods', () => {
  assert.deepEqual(['2024-12-31',tax.start,tax.end,'2025-02-01'].map(d => previewPlan(tax,1000,d).amount),[0,100,100,0])
  assert.throws(() => draft({...tax,end:'2024-12-31'}),/dates/)
})
test('BC-27 inclusive tax rounds to cents', () => {
  assert.equal(calc({...tax,mode:'Inclusive'},100).amount,9.09)
  assert.equal(calc({...tax,mode:'Inclusive'},10).amount,0.91)
})
test('BC-28 boundary: preview leaves product prices and category unchanged', () => {
  const original = structuredClone(window.BimContent)
  draft(tax,true)
  calc(tax,600)
  assert.deepEqual(window.BimContent,original)
})
test('BC-29 historic tax calculation retains the original rate', () => assert.equal(history(tax),120))
test('BC-30 pending tax does not change a real simulated checkout', () => {
  const now = today()
  draft({...tax,start:now,end:now},true)
  enter('sample@example.test','Sample','Local')
  storefrontRequest('data',{kind:'orders',revision:0,value:[
    {id:'BK',amount:1200,stage:1,items:{0:2},payment:{method:'Online'},shipping:0},
  ]},activeUser().ref)
  assert.equal(orders(activeUser())[0].amount,1200)
})
test('BC-31 persisted draft is independent of later form edits', () => {
  const p = {...tax}
  const id = draft(p)
  p.value = 0
  assert.deepEqual(JSON.parse(store.get('bimketha.web.1.operations')).policyPreviews,[{...tax,id,status:'Draft'}])
})
test('BC-32 boundary: invalid draft rejected before storage', () => {
  assert.throws(() => draft({...tax,start:'2025-02-30'}), /dates/)
  assert.equal(store.size,0)
})
test('BC-33 boundary: submission remains pending, no implicit approval', () => {
  draft(bonus,true)
  assert.equal(policies()[0].status,'Pending approval')
  assert.deepEqual(journals(),[])
})
test('BC-34 restoring a pending revision creates a non-posting draft', async () => {
  draft(royalty,true)
  const file = await exportPlan()
  store.clear()
  await restore(file,'[]')
  assert.equal(policies()[0].status,'Draft')
  assert.equal(calc(policies()[0],100000).amount,5000)
})
test('BC-35 stale restore and stale guidance cannot overwrite current edits', async () => {
  draft(bonus)
  const file = await exportPlan()
  store.clear()
  const {before} = await inspectPlan(file)
  draft(tax)
  reviseGuidance('','Test delivery','Test return')
  const snapshot = [...store]
  await assert.rejects(restore(file,before), /changed/)
  assert.throws(() => reviseGuidance('','Old','Old'),/Refresh/)
  assert.equal(guidance()[0].delivery,'Test delivery')
  assert.deepEqual([...store],snapshot)
})
test('BC-36 cashier cannot submit policies or alter guidance', () => {
  save('staffPreview',assign('Sample','Cashier','HQ'))
  const snapshot = [...store]
  for (const p of [bonus,royalty,tax]) assert.throws(() => draft(p,true), /Head office/)
  assert.throws(() => reviseGuidance('','Change','Return'),/head office/)
  assert.deepEqual([...store],snapshot)
})
