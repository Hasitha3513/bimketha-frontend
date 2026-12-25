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
