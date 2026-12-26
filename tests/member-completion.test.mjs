import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { activeUser, customers, enter, shop } from '../src/features/account/profiles.ts'
import { issueGiftCard, remember, retainHistory, viewed } from '../src/features/account/services.ts'
import { mailbox, markMessage, messages, optIn, sendLocal } from '../src/features/engagement/service.ts'
import { storefrontRequest } from '../src/features/cart/submit.ts'
import { balance, customerAction, decideCancellation, orders } from '../src/features/orders/fulfillment.ts'

const data = new Map()
globalThis.localStorage = { getItem:key=>data.get(key)??null, setItem:(k,v)=>data.set(k,v) }
globalThis.window = new EventTarget()
const login = name => {
  assert.equal(enter(name+'@example.test',name,'Local'),true)
  return activeUser().ref
}
let owner
beforeEach(()=>{
  data.clear()
  window.BimContent = { products:[{price:600,name:['Tea'],cat:0}], club:{lots:[{code:'DEMO-85',expiry:'2099-09-01'}]} }
  owner = login('member')
})
test('backup access consumes one code only for the enabled owner and never registers a stranger',()=>{
  const { codes } = shop('enable',{code:'246810'})
  shop('leave')
  const recover = (name, code) => enter(name+'@example.test','','Recovery',code)
  assert.equal(recover('unknown',codes[0]),false)
  assert.equal(customers().length,1)
  assert.equal(recover('member','246810'),false)
  assert.equal(recover('member',codes[0]),true)
  assert.equal(activeUser().ref,owner)
  assert.equal(activeUser().codes.length,5)
  shop('leave')
  assert.equal(recover('member',codes[0]),false)
  assert.equal(activeUser(),undefined)
})
test('opt-out retains prior history, mail flags survive sign out and never cross accounts',()=>{
  remember(0)
  window.BimContent.products.push({price:700})
  retainHistory(false,owner)
  remember(1)
  assert.deepEqual(viewed(),[0])
  optIn(true)
  sendLocal('All','Sample')
  const id = messages()[0].id
  markMessage(owner,id,'Read')
  assert.equal(mailbox(owner)[id],'Read')
  markMessage(owner,id,'Archived')
  optIn(false)
  assert.throws(()=>sendLocal('All','After opt out'))
  const other=login('second')
  assert.throws(()=>retainHistory(true,owner))
  assert.throws(()=>markMessage(other,id,'Read'))
  assert.throws(()=>markMessage(owner,id,'Read'))
  remember(1)
  assert.deepEqual(viewed(),[1])
  login('member')
  assert.equal(mailbox(owner)[id],'Archived')
  markMessage(owner,id,'Unread')
  assert.equal(mailbox(owner)[id],'Unread')
  assert.deepEqual(viewed(),[0])
})
test('targeted voucher requires consent at issue and restores the remaining value on approved cancellation',()=>{
  const issue=()=>issueGiftCard(owner,'DEMO-85',900,'Tea invitation')
  assert.throws(issue)
  optIn(true)
  issue()
  assert.throws(issue)
  optIn(false)
  const submit=()=>storefrontRequest('data',{kind:'orders',revision:0,value:[
    {id:'DEMOVOUCHER',stage:1,amount:1200,items:{0:2},cardId:'DEMO-85',cardAmount:700},
  ]})
  login('other')
  assert.throws(submit)
  login('member')
  assert.equal(balance().cards[0].offer,'Tea invitation')
  submit()
  assert.equal(orders(activeUser())[0].amount,500)
  assert.equal(balance().cards[0].amount,200)
  customerAction('DEMOVOUCHER','Cancel','Demo')
  decideCancellation(owner,'DEMOVOUCHER',true)
  assert.equal(balance().cards[0].amount,900)
})
