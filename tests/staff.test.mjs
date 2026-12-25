import assert from 'node:assert/strict'
import {beforeEach,test} from 'node:test'
import {activate, allowed, assign, presets, staff} from '../src/features/admin/assignments.ts'
import {save} from '../src/shared/storage.ts'
import {basket,checkScans,handover,open,close,charge,refund,drawer,shifts} from '../src/features/pos/register.ts'
import {raise,decide,trial,journals} from '../src/features/finance/books.ts'

const data=new Map()
globalThis.window=new EventTarget()
globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
const preview=id=>save('staffPreview',id)
beforeEach(()=>{
  data.clear()
  window.BimContent={products:[{price:600,name:['Tea'],cat:0}],club:{lots:[{code:'DEMO',expiry:'2099-01-01'}]}}
})
test('role presets fail closed on missing or suspended assignments and restore after activation',()=>{
  assert.throws(()=>assign('','Cashier','HQ'))
  assert.throws(()=>assign('Sample','unknown','HQ'))
  for(const role of Object.keys(presets)){
    const id=assign(role,role,'HQ')
    assert.throws(()=>assign(role.toUpperCase(),role,'HQ'))
    preview(id)
    assert.equal(staff().id,id)
    assert.equal(allowed('governance'),false)
    assert.equal(allowed('finance'),role.startsWith('Finance'))
    assert.throws(()=>activate(id,false))
    preview('')
    activate(id,false)
    preview(id)
    assert.equal(staff(),null)
    assert.equal(allowed(presets[role][0]),false)
    preview('')
    activate(id,true)
    preview(id)
    assert.equal(allowed(presets[role][0]),true)
    preview('')
  }
  preview('missing')
  assert.equal(allowed('pos'),false)
})
test('cashier is restricted to the configured branch and shift, manager reverses once',()=>{
  save('outlets',[{owner:'demo',id:'BR',name:'Branch',active:true,staff:['Sample']}])
  assert.throws(()=>assign('Wrong','Cashier','BR'))
  const other=assign('Sample','Cashier','BR'), cashier=assign('Counter','Cashier','HQ'), manager=assign('Lead','Outlet manager','HQ')
  preview(other)
  assert.throws(()=>open('HQ','T1','Sample',0))
  const branch=open('BR','T1','Sample',0)
  save('outlets',[{owner:'demo',id:'BR',name:'Branch',active:false,staff:['Sample']}])
  assert.throws(()=>close(branch,0))
  preview(cashier)
  assert.throws(()=>open('HQ','T1','Lead',0))
  const id=open('HQ','T1','Counter',100)
  save('basket.'+id,{0:1})
  const tender={method:'Cash',cash:600,electronic:0,customer:'',points:0,discount:0}
  assert.throws(()=>charge(id,{...tender,discount:1}))
  const receipt=charge(id,tender)
  assert.equal(drawer(shifts()[0]),700)
  assert.throws(()=>refund(id,receipt.id,'Test'))
  preview(manager)
  refund(id,receipt.id,'Sample reversal')
  assert.equal(drawer(shifts()[0]),100)
  assert.throws(()=>refund(id,receipt.id,'Test'))
})
test('restricted journal maker and checker require separate authorized actors',()=>{
  const maker=assign('Maker','Finance operator','HQ'),checker=assign('Checker','Finance reviewer','HQ')
  const submit=()=>raise('Sample','Operating expense','Bank',500)
  preview(maker)
  const id=submit()
  assert.throws(()=>decide(id,true))
  assert.equal(trial().expenses,0)
  preview(checker)
  assert.throws(submit)
  decide(id,true)
  assert.equal(trial().expenses,500)
  assert.equal(journals()[0].by,maker)
  assert.equal(journals()[0].checked,checker)
  assert.throws(()=>decide(id,true))
})

import {evaluateExchange} from '../src/features/pos/partial.ts'
import {availableUnits,journal} from '../src/features/inventory/stock.ts'
import {enter,activeUser} from '../src/features/account/profiles.ts'
import {balance} from '../src/features/orders/fulfillment.ts'
test('partial estimate uses sold price and live replacement price, four balances unchanged',()=>{
  enter('sample@example.test','Sample','Local')
  const id=open('HQ','T1','Counter',1000)
  save('basket.'+id,{0:2})
  const sale=charge(id,{method:'Split',cash:1000,electronic:400,customer:activeUser().ref,points:0,discount:0})
  window.BimContent.products[0].price=800
  const snapshot=()=>[availableUnits(window.BimContent)[0],trial().sales,balance().available,drawer(shifts()[0]),journal().length]
  const prior=snapshot()
  assert.deepEqual(prior.slice(0,4),[38,1200,12,1800])
  const estimate=(n,m)=>evaluateExchange('HQ',sale.id,{0:n},{0:m})
  assert.deepEqual(estimate(1,1),{original:600,replacement:800,difference:200,points:0,discount:0})
  for(const [n,m] of [[0,1],[2,1],[1,39],[1,0],[1.5,1]])assert.throws(()=>estimate(n,m))
  assert.deepEqual(snapshot(),prior)
  refund(id,sale.id,'Sample')
  assert.throws(()=>estimate(1,1))
  assert.deepEqual(snapshot().slice(0,4),[40,0,0,1000])
})

test('practice is isolated and self scan cannot replace an active bill or bypass checkout',()=>{
  const id=open('HQ','Mobile','Counter',1000)
  const before=new Map(data)
  assert.throws(()=>checkScans(id,{0:1},2))
  assert.throws(()=>handover(id,{0:41},41))
  assert.equal(checkScans(id,{0:2},2),1200)
  assert.deepEqual(data,before)
  handover(id,{0:2},2)
  assert.throws(()=>handover(id,{0:1},1))
  assert.deepEqual(basket(id),{0:2})
  assert.equal(drawer(shifts()[0]),1000)
  charge(id,{customer:'',discount:0,points:0,method:'Cash',cash:1200,electronic:0})
  assert.equal(drawer(shifts()[0]),2200)
  close(id,2200)
  assert.throws(()=>handover(id,{0:1},1))
})
