import assert from 'node:assert/strict'
import {beforeEach,test} from 'node:test'
import {enter,activeUser,shop} from '../src/features/account/profiles.ts'
import {approved,applications} from '../src/features/orders/fulfillment.ts'
import {review,outlets,requestStock,routeStock,transfers,newOutlet,pauseOutlet,outletStatement} from '../src/features/partners/network.ts'
import {ticket,reply,tickets,sendLocal,messages,markMessage,optIn,lesson,courses,toggleCourse,attempt,awards} from '../src/features/engagement/service.ts'
import {availableUnits,journal} from '../src/features/inventory/stock.ts'
import {aging,issue,allocatePayment} from '../src/features/finance/operations.ts'
import {decide} from '../src/features/finance/books.ts'
import {save} from '../src/shared/storage.ts'
import {sources,recheck} from '../src/features/records/links.ts'
import {directory,labels} from '../src/features/records/directory.ts'
import {scenario} from './workspace-fixtures.mjs'

import {renderToStaticMarkup} from 'react-dom/server'
import {createElement} from 'react'
import {OperationsSummary} from '../src/features/records/OperationsSummary.tsx'
import {storefrontRequest} from '../src/features/cart/submit.ts'
import {advance} from '../src/features/orders/fulfillment.ts'
import {open,charge,refund} from '../src/features/pos/register.ts'
import {outletExpense} from '../src/features/partners/network.ts'

const summary=key=>renderToStaticMarkup(createElement(OperationsSummary,{id:'UX-'+key}))
const metric=(key,title,n)=>{
  assert.ok(summary(key).includes('<span>'+title+'</span><strong>'+n+'</strong>'),key+' '+title)
}
const data=new Map()
globalThis.window=new EventTarget()
globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
const login=name=>enter(name+'@example.test',name,'Local')
let owner
beforeEach(()=>{
  data.clear()
  window.BimContent={products:[{price:600,name:['Tea'],cat:0}],club:{lots:[{code:'TEST-LOT',expiry:'2099-02-03'}]}}
  login('Partner')
  owner=activeUser().ref
  shop('data',{kind:'applications',revision:0,value:[0,1,2].map(role=>({role,city:0,business:'Demo '+role}))})
})

for(const [role,segment] of ['Agents','Franchise'].entries()){
  test(segment+' retain identity, opted-in messages, tickets and awards through suspension',()=>{
    const send=()=>sendLocal(segment,'Local invitation')
    optIn(true)
    assert.throws(send)
    review(owner,role,'Rejected')
    assert.throws(send)
    review(owner,role,'Approved')
    assert.equal(approved(activeUser(),role),true)
    assert.equal(applications(activeUser())[role].business,'Demo '+role)
    assert.equal(activeUser().ref,owner)
    optIn(false)
    assert.throws(send)
    optIn(true)
    send()
    const invite=messages()[0]
    assert.deepEqual(invite.recipients,[owner])
    const id=ticket(segment,'Course help')
    reply(id,'Open Academy')
    assert.throws(()=>reply(id,'Duplicate'))
    lesson(segment,'Lesson','Which product?','Tea')
    const course=courses()[0].id
    assert.throws(()=>attempt(course,'Tea'))
    toggleCourse(course)
    assert.throws(()=>attempt(course,'Coffee'))
    attempt(course,'Tea')
    assert.throws(()=>attempt(course,'Tea'))
    review(owner,role,'Suspended')
    assert.throws(send)
    assert.equal(approved(activeUser(),role),false)
    login('Peer')
    assert.throws(()=>markMessage(owner,invite.id,'Read'))
    assert.throws(()=>markMessage(activeUser().ref,invite.id,'Read'))
    login('Partner')
    review(owner,role,'Approved')
    assert.equal(activeUser().ref,owner)
    assert.equal(awards().length,1)
    assert.equal(awards()[0].owner,owner)
    assert.equal(tickets()[0].owner,owner)
    assert.equal(tickets()[0].response,'Open Academy')
    markMessage(owner,invite.id,'Read')
    metric('14-001','Marked read',1)
    metric('14-016','Distinct learners',1)
    metric('12-046','Certificates issued',1)
  })
}

test('an accepted trade quote dispatches once, with a traceable invoice and separately reviewed allocation',()=>{
  review(owner,2,'Approved')
  assert.throws(()=>requestStock('Trade',0,9))
  requestStock('Trade',0,10)
  const {id}=transfers()[0]
  assert.throws(()=>routeStock(id,'Quoted',-1))
  routeStock(id,'Quoted',5000)
  login('Peer')
  assert.throws(()=>routeStock(id,'Accepted'))
  login('Partner')
  routeStock(id,'Accepted')
  review(owner,2,'Suspended')
  assert.throws(()=>routeStock(id,'Sent'))
  review(owner,2,'Approved')
  routeStock(id,'Sent')
  assert.throws(()=>routeStock(id,'Sent'))
  routeStock(id,'Received')
  assert.throws(()=>routeStock(id,'Received'))
  metric('10-001','Received units',10)
  metric('10-013','Received quote value','Rs. 5,000')
  assert.equal(availableUnits(window.BimContent)[0],30)
  assert.equal(journal().filter(x=>x.note==='Dispatch '+id).length,1)
  assert.equal(transfers()[0].allocations[0].code,'TEST-LOT')
  // An operator supplies the transfer ID to Finance. Receipt has no automatic posting.
  assert.equal(aging().length,0)
  const bill={type:'Invoice',ref:id,party:owner,amount:transfers()[0].total,centre:'Trade',due:'2099-01-01'}
  const invoice=issue(bill,0)
  assert.throws(()=>issue(bill,0))
  save('operator','Accounts')
  decide(invoice,true)
  save('operator','Manager')
  const payment=allocatePayment(invoice,3000,'Payment')
  assert.throws(()=>allocatePayment(invoice,2001,'Payment'))
  save('operator','Accounts')
  decide(payment,true)
  assert.equal(aging()[0].open,2000)
})

test('suspended and individually paused branches cannot serve stale stock reviews',()=>{
  review(owner,1,'Approved')
  newOutlet(owner,'Second')
  assert.throws(()=>newOutlet(owner,'SECOND'))
  const [a,b]=outlets()
  const s=directory.find(x=>x.id==='UX-07-024')
  const prior=sources(s).find(x=>x.id===b.id+'/SKU-1')
  const values=scenario(s,prior.values).map(String)
  const check=()=>recheck(s,prior.id,labels(s),values)
  check()
  pauseOutlet(b.id,true,'Review')
  assert.throws(check,/eligible/)
  review(owner,1,'Suspended')
  assert.deepEqual(sources(s).map(x=>x.id),['SKU-1'])
  review(owner,1,'Approved')
  assert.throws(check,/eligible/)
  assert.equal(outletStatement(a.id).net,0)
  pauseOutlet(b.id,false,'Reopened')
  check()
  login('Peer')
  assert.throws(()=>outletStatement(a.id))
  assert.throws(()=>requestStock(b.id,0,3))
})

test('catalog stock and price reviews invalidate independently',()=>{
  const check=id=>{
    const s=directory.find(x=>x.id==='UX-'+id)
    const source=sources(s)[0]
    const values=scenario(s,source.values).map(String)
    const verify=()=>recheck(s,source.id,labels(s),values)
    verify()
    return verify
  }
  const price=check('12-008'),stock=check('12-039'),agent=check('05-007')
  window.BimContent.products[0].price=650
  assert.throws(price,/changed/)
  assert.throws(agent,/changed/)
  stock()
  review(owner,1,'Approved')
  requestStock(outlets()[0].id,0,3)
  const id=transfers()[0].id
  for(const step of ['Quoted','Accepted','Sent'])routeStock(id,step,1500)
  assert.throws(stock,/changed/)
  assert.equal(availableUnits(window.BimContent)[0],37)
})

test('dispatch and agent totals follow delivery while pickup stays outside routes',()=>{
  review(owner,0,'Approved')
  login('Shopper')
  const user=activeUser().ref
  storefrontRequest('data',{kind:'orders',revision:0,value:[
    {id:'A85',stage:1,items:{0:2},amount:1200,referral:owner}
  ]})
  metric('05-037','Eligible sales','Rs. 1,200')
  metric('12-027','Pending commission','Rs. 60')
  metric('11-001','Awaiting route',1)
  advance(user,'A85',1)
  advance(user,'A85',2,false,'Sample')
  metric('12-027','Pending commission','Rs. 0')
  metric('12-027','Cleared before payouts','Rs. 60')
  login('Pickup')
  storefrontRequest('data',{kind:'orders',revision:0,value:[
    {id:'B85',stage:1,shipping:1,items:{0:1},amount:600}
  ]})
  metric('11-001','Awaiting route',0)
})

test('department summaries exclude cancelled output and separate expired bulk',()=>{
  save('purchases',[
    {status:'Available',expiry:'2010-01-01',left:30},
    {status:'Available',expiry:'2099-01-01',left:900},
    {status:'Ordered',left:900},
  ])
  save('batches',[
    {status:'Released',count:9,rejects:1,waste:30,size:100},
    {status:'Cancelled',count:90,rejects:1,waste:200,size:100},
  ])
  metric('09-001','Expired bulk (g)',30)
  metric('09-001','Eligible bulk (g)',900)
  metric('12-040','Open orders',1)
  metric('08-001','Released packs',9)
  metric('08-033','Loss incl. rejects (g)',130)
})

test('branch comparisons subtract local expenses and signed reversals exactly once',()=>{
  review(owner,1,'Approved')
  const outlet=outlets()[0].id
  requestStock(outlet,0,5)
  for(const step of ['Quoted','Accepted','Sent','Received'])routeStock(transfers()[0].id,step,2500)
  const shift=open(outlet,'Mobile','Counter',0)
  save('basket.'+shift,{0:2})
  const receipt=charge(shift,{cash:1200,method:'Cash',electronic:0,discount:0,customer:'',points:0})
  outletExpense(outlet,'A1',200,'Demo')
  assert.match(summary('06-001'),/Rs\. 1,000/)
  assert.match(summary('12-035'),/Outlet 1<\/td><td>1<\/td>/)
  refund(shift,receipt.id,'Review')
  assert.match(summary('06-045'),/Rs\. -200/)
  assert.match(summary('07-032'),/Outlet 1<\/td><td>1<\/td><td>1<\/td><td>1<\/td><td>Rs\. 0/)
})
