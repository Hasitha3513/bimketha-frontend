import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { read, save, subscribe } from '../src/shared/storage.ts'
import { latest, publish, releases } from '../src/features/website-editor/releases.ts'
import { access, activeUser, demoCode, enter, shop, customers } from '../src/features/account/profiles.ts'
import { advance, orders } from '../src/features/orders/fulfillment.ts'
import { storefrontRequest as request } from '../src/features/cart/submit.ts'
import { availableUnits, balances, pack, journal, record, sell } from '../src/features/inventory/stock.ts'
import { community } from '../src/features/community/community.ts'
import { upload } from '../src/shared/media.ts'

const memory = new Map()
const store = {
  getItem: key => memory.get(key) ?? null,
  setItem: (key, value) => memory.set(key, String(value)),
  removeItem: key => memory.delete(key)
}
Object.defineProperty(globalThis, 'localStorage', { value: store, configurable: true })
globalThis.window = new EventTarget()
const shopData = () => ({
  products: [{price: 100, name: ['Tea']}, {price: 200, name: ['Coffee']}],
  club: { lots: [{status:'ready'}, {status:'ready'}], recipes: [] }
})
beforeEach(() => {
  memory.clear()
  window.BimContent = shopData()
})
const login = (n=1, code='') => enter('user'+n+'@example.test', 'Guest '+n, 'Email', code)
const order = (id='BK-1', stage=0, n=2) => ({ id, stage, amount: n*100, items:{0:n} })
const submit = (value, revision=0) => request('data',{kind:'orders',value,revision},access().scope)

test('the admin observes a local change and unsubscribes cleanly', () => {
  let times=0
  const dispose=subscribe(()=>times++)
  save('counter',1)
  dispose()
  save('counter',2)
  assert.equal(times,1)
  assert.equal(read('counter',0),2)
})

test('recipe publication is a snapshot, stale drafts fail and history is bounded', () => {
  const draft=shopData()
  draft.club.recipes.push({name:['Iced tea','අයිස් තේ','ஐஸ் டீ'],on:true})
  assert.equal(latest().revision,0)
  publish(draft,0)
  draft.club.recipes[0].on=false
  assert.throws(()=>publish(draft,0),/out of date/)
  assert.equal(latest().content.club.recipes[0].on,true)
  for(let i=1;i<=17;i++) publish(draft,i)
  assert.equal(releases().length,15)
  assert.equal(access().storeRevision,18)
  assert.equal(latest().content.club.recipes[0].on,false)
})

test('account validation, profile and sign-out do not expose another shopper’s records', () => {
  assert.throws(()=>enter('bad','User','Email'))
  assert.throws(()=>request('profile'),{status:401})
  login()
  const first=access().scope
  request('profile',{name:'Sample',phone:'0000000000'})
  assert.equal(request('profile').name,'Sample')
  request('data',{kind:'addresses',value:['Demo lane'],revision:0})
  request('leave')
  assert.equal(activeUser(),undefined)
  login(2)
  assert.throws(()=>request('data',undefined,first),{status:401})
  assert.deepEqual(request('data'),{})
  login(1)
  assert.equal(customers().length,2)
  assert.deepEqual(request('data').addresses.value,['Demo lane'])
  assert.throws(()=>request('data',{kind:'addresses',value:[],revision:0}),/Newer/)
})

test('demo second factor checks the code and consumes each recovery code once', () => {
  login()
  assert.throws(()=>shop('enable',{code:'wrong'}))
  const {codes}=shop('enable',{code:demoCode})
  shop('leave')
  assert.equal(login(),false)
  assert.equal(login(1,codes[0]),true)
  assert.equal(shop('profile').left,codes.length-1)
  shop('leave')
  assert.equal(login(1,codes[0]),false)
  assert.equal(login(1,demoCode),true)
  shop('disable',{code:demoCode})
  assert.equal(shop('profile').factor,false)
})

test('cart, saved gifts and favourites are isolated, revisioned and recoverable', () => {
  login()
  for(const kind of ['bag','likes','myDesign','giftDraft','appliedCampaign','cookbook','dailyPrize','applications']){
    const data={kind,revision:0,value:{key:'sample'}}
    assert.equal(request('data',data).revision,1)
    assert.throws(()=>request('data',data),/Newer/)
    assert.deepEqual(request('data')[kind].value,data.value)
  }
  assert.throws(()=>request('data',{kind:'unknown',revision:0}))
})

test('a web order reserves units, rescheduling holds once, rejection frees stock', () => {
  login()
  const ref=access().scope
  submit([order()])
  assert.deepEqual(balances(2),[38,40])
  submit([{...order(),delivery:{date:'2030-06-01'}}],1)
  assert.deepEqual(balances(2),[38,40])
  assert.throws(()=>submit([],2))
  assert.throws(()=>submit([order('BK-1',1)],2))
  advance(ref,'BK-1',0,true)
  assert.equal(orders(activeUser())[0].stage,4)
  assert.deepEqual(balances(2),[40,40])
  assert.throws(()=>advance(ref,'BK-1',0))
  assert.throws(()=>submit([order()],2),/Newer/)
})

test('payment review, dispatch, delivery and prevention of duplicate transitions', () => {
  login()
  const ref=access().scope
  submit([order()])
  for(const from of [0,1,2]){
    advance(ref,'BK-1',from)
    assert.throws(()=>advance(ref,'BK-1',from))
    assert.equal(orders(activeUser())[0].stage,from+1)
  }
  assert.throws(()=>advance(ref,'BK-1',3))
  assert.equal(balances(2)[0],38)
})

test('POS, multi-recipient gift orders and a second customer share one stock balance', () => {
  const c=window.BimContent
  login()
  const gift={...order('gift',1,30),gift:{recipient:{name:'Demo'},others:[{name:'Test'}]}}
  submit([gift])
  assert.throws(()=>sell(c,{0:11},1200))
  const receipt=sell(c,{0:9,1:1},1200)
  assert.equal(receipt.sale,1100)
  assert.equal(receipt.paid-receipt.sale,100)
  login(2)
  assert.throws(()=>submit([order()]),{reason:'stock'})
  assert.deepEqual(orders(activeUser()),[])
  submit([order('BK-2',1,1)])
  assert.deepEqual(availableUnits(c),[0,39])
  assert.equal(journal().length,1)
})

test('invalid quantities, repeated IDs, expired, hidden and held products are blocked', () => {
  login()
  const c=window.BimContent
  for(const n of [0,0.3,-1,41])assert.throws(()=>submit([order('x',1,n)]))
  assert.throws(()=>submit([order(),order()]))
  assert.throws(()=>sell(c,{0:1},50))
  assert.throws(()=>sell(c,{0:1},NaN))
  assert.throws(()=>record(2,{units:{2:3},note:'Missing SKU'}))
  for(const mode of ['hidden','hold','expired']){
    c.products[0].hidden=mode==='hidden'
    c.club.lots[0]={status:mode,expiry:mode==='expired'?'2020-01-01':''}
    assert.throws(()=>submit([order()]),{reason:'stock'})
    assert.throws(()=>sell(c,{0:1},100))
  }
  assert.deepEqual(journal(),[])
})

test('a batch adds packaged units once and rejects excess output and waste', () => {
  pack(2,0,'RAW01','FIN01',1000,100,9,80)
  assert.throws(()=>pack(2,0,'RAW01',' FIN01 ',1000,100,9,80))
  assert.throws(()=>pack(2,0,'RAW01','FIN02',1000,100,10,1))
  assert.throws(()=>pack(2,0,'RAW01','FIN03',1000,100,0,1))
  record(2,{units:{1:-3},note:'Damaged'})
  assert.deepEqual(balances(2),[49,37])
})

test('moderation hides pending posts and votes are one per shopper', () => {
  assert.throws(()=>community('vote',{choice:0}))
  login()
  community('post',{kind:'review',item:0,comment:'Fresh',score:5})
  const {pending,posts}=community('feed')
  assert.equal(posts.length,0)
  assert.equal(pending.length,1)
  community('vote',{choice:1})
  community('vote',{choice:2})
  login(2)
  assert.equal(community('feed').pending.length,0)
  community('moderate',{id:pending[0].id,state:'approved',reply:'Thanks'})
  assert.equal(community('feed').posts[0].reply,'Thanks')
  assert.deepEqual(community('feed').votes,[{choice:2,n:1}])
  community('moderate',{id:pending[0].id,state:'hidden'})
  assert.equal(community('feed').posts.length,0)
})

test('refills validate dates, advance once when due and support pause, skip and cancel', () => {
  login()
  const due=new Date(Date.now()+19800000).toISOString().slice(0,10)
  const savePlan={action:'save',items:{0:1},days:7,due}
  const plans=body=>community('plans',body).plans
  assert.throws(()=>plans({...savePlan,due:'2026-02-30'}))
  assert.throws(()=>plans({...savePlan,items:{}}))
  const [plan]=plans(savePlan)
  const id=plan.id
  assert(plan.ready&&plan.due>due)
  assert.equal(plans({id,action:'collect'})[0].due,plan.due)
  assert.equal(plans({id,action:'paused'})[0].status,'paused')
  assert.equal(plans({id,action:'active'})[0].status,'active')
  assert(plans({id,action:'skip'})[0].due>plan.due)
  login(2)
  assert.throws(()=>plans({id,action:'cancel'}))
  login()
  assert.equal(plans({id,action:'cancel'}).length,0)
})

test('unsupported and oversized uploads fail before browser storage is opened', async () => {
  await assert.rejects(upload({type:'text/html',size:1}),/Unsupported/)
  await assert.rejects(upload({type:'image/png',size:4*1024*1024}),/large/)
})

test('community refuses orphaned, unavailable and malformed reviews before saving', () => {
  login()
  const post = {kind:'review', item:0, score:5, comment:'Demo note'}
  window.BimContent.products[1].hidden = true
  for (const item of [undefined, null, NaN, -1, 0.5, 1, 2])
    assert.throws(()=>community('post',{...post,item}),/available product/)
  for (const score of [0, 2.5, NaN, 6])
    assert.throws(()=>community('post',{...post,score}),/rating/)
  assert.throws(()=>community('post',{...post,kind:'other'}),/submission type/)
  assert.equal(community('activity').posts.length,0)
  community('post',post)
  assert.equal(community('feed').pending[0].item,0)
})
