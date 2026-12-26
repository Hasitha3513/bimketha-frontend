import assert from 'node:assert/strict'
import {test,beforeEach} from 'node:test'
import {enter,shop,activeUser} from '../src/features/account/profiles.ts'
import {issueCredit,issueGiftCard} from '../src/features/account/services.ts'
import {storefrontRequest} from '../src/features/cart/submit.ts'
import {advance,customerAction,balance,orders} from '../src/features/orders/fulfillment.ts'
import {save} from '../src/shared/storage.ts'
import {featureProduct,spotlight,review,newOutlet,outlets,requestStock,routeStock,transfers,moveBetween,outletStatement,outletExpense,lead,leads} from '../src/features/partners/network.ts'
import {open,charge,refund,collectOrder,drawer,shifts,receipts} from '../src/features/pos/register.ts'
import {availableUnits,journal} from '../src/features/inventory/stock.ts'
import {obligations,propose,reviewStatement,statements,unsettled} from '../src/features/finance/reconciliation.ts'
import {trial} from '../src/features/finance/books.ts'

const data=new Map()
globalThis.window=new EventTarget()
globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
let owner
beforeEach(()=>{
  data.clear()
  window.BimContent={products:[{price:600,name:['Tea'],cat:0}],club:{lots:[{code:'DEMO-85',expiry:'2099-01-01'}]}}
  enter('owner@example.test','Sample','Local')
  owner=activeUser().ref
  shop('data',{kind:'applications',revision:0,value:[{role:0,city:0},{role:1,city:1}]})
})
test('follow-up keeps each phase, rejects stale or duplicate edits, respects suspension',()=>{
  const change=(id,phase,v)=>lead(id,'Demo','2099-01-01',phase,'Sample note',v)
  assert.throws(()=>change('','New'))
  review(owner,0,'Approved')
  change('','New')
  assert.throws(()=>change('','New'))
  const id=leads(owner)[0].id
  change(id,'Contacted',1)
  assert.throws(()=>change(id,'Won',1))
  review(owner,0,'Suspended')
  assert.throws(()=>change(id,'Won',2))
  review(owner,0,'Approved')
  change(id,'Won',2)
  assert.deepEqual(leads(owner)[0].history.map(h=>h.phase),['New','Contacted','Won'])
})
test('handover retains lot lineage, outlet expenses and reviewed receipts reconcile through a late refund',()=>{
  review(owner,1,'Approved')
  newOutlet(owner,'Second')
  const [a,b]=outlets().map(o=>o.id)
  requestStock(a,0,5)
  for(const state of ['Quoted','Accepted','Sent','Received'])routeStock(transfers()[0].id,state,3000)
  const stock=id=>availableUnits(window.BimContent,id)[0]
  assert.throws(()=>moveBetween(a,b,0,6,'Too many'))
  moveBetween(a,b,0,2,'Move')
  assert.throws(()=>moveBetween(a,b,0,1,'move'))
  assert.deepEqual([stock('HQ'),stock(a),stock(b)],[35,3,2])
  assert.equal(journal()[0].allocations[0].code,'DEMO-85')
  const shift=open(b,'T1','Counter',1000)
  save('basket.'+shift,{0:1})
  const sale=charge(shift,{customer:'',discount:0,points:0,cash:600,electronic:0,method:'Cash'})
  outletExpense(b,'E1',100,'Sample')
  assert.throws(()=>outletExpense(b,'e1',500,'Sample'))
  assert.equal(outletStatement(b).net,500)
  assert.equal(outletStatement(a).net,0)
  const draft=()=>propose(b,[sale.id],0,'Demonstration')
  assert.throws(()=>propose(b,[sale.id],601,'Check'))
  const first=draft()
  assert.throws(draft)
  assert.throws(()=>reviewStatement(first,true,'Self'))
  save('operator','Reviewer')
  reviewStatement(first,false,'Correct')
  const second=draft()
  save('operator','Manager')
  reviewStatement(second,true,'Reviewed')
  assert.throws(()=>reviewStatement(second,true,'Again'))
  assert.equal(unsettled(b).length,0)
  assert.equal(trial().sales,600)
  refund(shift,sale.id,'Demo return')
  assert.equal(statements()[0].net,600)
  assert.equal(unsettled(b)[0].sale,-600)
  assert.equal(outletStatement(b).net,-100)
  assert.equal(stock(b),2)
  assert.equal(trial().sales,0)
  enter('another@example.test','Other','Local')
  assert.throws(()=>outletStatement(b))
  assert.throws(()=>moveBetween(b,a,0,1,'Other'))
})
for(const approve of [false,true]) test('reserved card and credit bridge to posted books on '+(approve?'approval':'cancellation'),()=>{
  issueCredit(owner,100,'Sample')
  issueGiftCard(owner,'DEMO-85',300)
  storefrontRequest('data',{kind:'orders',revision:0,value:[
    {id:'TEST',stage:0,amount:1200,items:{0:2},cardId:'DEMO-85',cardAmount:250,credit:50}
  ]})
  const amounts=()=>obligations().rows.slice(0,2).map(x=>[x.available,x.reserved,x.posted,x.variance])
  assert.deepEqual(amounts(),[[50,250,300,0],[50,50,100,0]])
  if(approve)advance(owner,'TEST',0,false)
  else customerAction('TEST','Cancel','Test')
  assert.deepEqual(amounts(),approve?[[50,0,50,0],[50,0,50,0]]:[[300,0,300,0],[100,0,100,0]])
})

test('agent storefront link selection respects owner, publication, version and suspension',()=>{
  assert.throws(()=>featureProduct(owner,0,0))
  review(owner,0,'Approved')
  featureProduct(owner,0,0)
  assert.equal(spotlight().sku,0)
  assert.throws(()=>featureProduct(owner,-1,0))
  window.BimContent.products[0].hidden=true
  assert.equal(spotlight().sku,-1)
  assert.throws(()=>featureProduct(owner,0,1))
  window.BimContent.products[0].hidden=false
  enter('other@example.test','Other','Local')
  assert.equal(spotlight(),undefined)
  assert.throws(()=>featureProduct(owner,-1,1))
  enter('owner@example.test','Sample','Local')
  assert.equal(spotlight().sku,0)
  review(owner,0,'Suspended')
  assert.equal(spotlight(),undefined)
  assert.throws(()=>featureProduct(owner,-1,1))
})

test('sales totals and register rows reconcile card and credit across payment and refund',async()=>{
  const {renderToStaticMarkup}=await import('react-dom/server')
  const {createElement}=await import('react')
  const {Reports}=await import('../src/features/finance/Reports.tsx')
  const {decideCancellation}=await import('../src/features/orders/fulfillment.ts')
  const check=expected=>{
    const html=renderToStaticMarkup(createElement(Reports))
    const value='Rs. '+expected.toLocaleString('en-US')
    assert.equal(trial().sales,expected)
    assert.equal(html.split('Web · confirmed or later')[1].split('</strong>')[0].includes(value),true,'web total '+value)
    assert.equal(html.split('MIXED-85</td>')[1].split('</tr>')[0].endsWith('<td>'+value+'</td>'),true,'sales register '+value)
  }
  issueCredit(owner,200,'Example credit')
  issueGiftCard(owner,'DEMO-MIXED85',800)
  storefrontRequest('data',{kind:'orders',revision:0,value:[
    {id:'MIXED-85',stage:0,amount:1200,items:{0:2},credit:100,cardId:'DEMO-MIXED85',cardAmount:700}
  ]})
  check(0)
  advance(owner,'MIXED-85',0)
  check(1200)
  customerAction('MIXED-85','Cancel','Demo')
  decideCancellation(owner,'MIXED-85',true)
  check(0)
})

test('collection earns once with proof and no second reservation or drawer movement',()=>{
  const id=open('HQ','T1','Counter',1000)
  storefrontRequest('data',{kind:'orders',revision:0,value:[
    {id:'COLLECT-85',stage:1,shipping:1,amount:1200,items:{0:2}}
  ]})
  assert.throws(()=>collectOrder(id,'COLLECT-85','Sample'))
  advance(owner,'COLLECT-85',1)
  assert.equal(balance().available,0)
  assert.throws(()=>collectOrder(id,'COLLECT-85',' '))
  assert.throws(()=>collectOrder(id,'OTHER','Sample'))
  collectOrder(id,'COLLECT-85','PICKUP-85')
  assert.throws(()=>collectOrder(id,'COLLECT-85','Duplicate'))
  assert.equal(orders(activeUser())[0].proof,'PICKUP-85')
  assert.equal(balance().available,12)
  assert.equal(availableUnits(window.BimContent)[0],38)
  assert.equal(drawer(shifts()[0]),1000)
  assert.equal(receipts(id).length,0)
})
