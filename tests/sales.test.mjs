import {feature} from '../scripts/features.mjs'
// Test the same pricing engine in the editor, customer view, and checkout.
import {strict as assert} from 'node:assert'
import {runInNewContext} from 'node:vm'
const read=n=>feature((['sales','flash'].includes(n)?'promotions':n)+'/'+n+'.js')
const S=runInNewContext(read('sales')+';Sales')
const sale=S.demo(),products=Array.from({length:14},(_,i)=>({price:[1250,750,890,1350,650,3200,1650,980,1300,1490,1850,520,500,500][i],name:['Item '+i]}))
const site={flashSales:[sale],products,club:{lots:[]},campaigns:[]}
const start=S.stamp(sale.start),end=S.stamp(sale.end)
assert.equal(new Date(start).toISOString(),'2026-12-23T18:30:00.000Z')
assert.equal(S.local(start),sale.start)
assert.equal(S.offers(site,start-1).size,0)
assert.equal(S.offers(site,end-1).size,4)
assert.equal(S.offers(site,end).size,0)
assert.equal(S.validate(site),'')
assert.equal(S.offers(site,start).get(0).price,1000)
assert.equal(S.offers(site,start).get(6).price,1400)
assert.equal(S.offers(site,start).get(10).price,1572)
assert.equal(S.savings(S.offers(site,start),{0:2,6:1,2:1}).discount,750)
assert.equal(S.savings(S.offers(site,start),{0:2,6:1,2:1},3).discount,2250)
const changed=structuredClone(sale)
changed.id='second'
changed.lines=[{product:0,kind:'fixed',amount:350},{product:6,kind:'percent',amount:10},{product:12,kind:'percent',amount:10}]
site.flashSales.push(changed)
const map=S.offers(site,start,i=>i<12?i:i+2)
assert.equal(map.size,5)
assert.equal(map.get(0).price,900)
assert.equal(map.get(6).price,1400)
assert.equal(map.get(14).price,450)
assert.equal(map.has(12),false)
changed.on=false
assert.equal(S.offers(site,start).get(0).price,1000)
assert.equal(S.offers(site,end,i=>i,'second').get(0).price,900)
products[0].hidden=true
site.club.lots[6]={status:'hold'}
site.club.lots[7]={expiry:'2026-12-23'}
site.club.lots[10]={expiry:'2026-12-24'}
assert.equal(S.offers(site,start).size,1)
assert.equal(S.offers(site,start+86400000).size,0)
products[0].hidden=false;site.club.lots=[]
for(const patch of [{start:'2026-02-30T00:00'},{end:sale.start},{lines:[]},{lines:[sale.lines[0],sale.lines[0]]},{label:['','','']},...[{amount:-2},{amount:0},{amount:2.3},{amount:100},{kind:'invalid'},{product:75},{kind:'fixed',amount:1250}].map(p=>({lines:[{...sale.lines[0],...p}]}))]){
 const view={...site,flashSales:[{...sale,...patch}]}
 assert(S.validate(view))
}
console.log('PASS · Colombo boundaries, overlapping deals, inventory mapping, exclusions, pausing and sale validation')
let ms=start+1200
const ctx={Sales:S,site,P:products,t:(...a)=>a[0],tr:a=>a[0],money:n=>'Rs. '+n,esc:String,SiteModel:{idx:i=>i,live:{serverTime:ms},preview:false},
 Date:class extends Date{static now(){return ms}},bag:{0:1,6:1},count:()=>2,Member:{active:()=>true},
 Club:{deals:(total,d)=>d,deliveryFee:(total,cost)=>cost},get:(k,f)=>k==='appliedCampaign'?'welcome-1':f,giftRates:{hamper:750,delivery:350},
 gOrder:{items:{6:1,7:2},kind:'hamper',others:[{}]}}
const gift=read('gifting').split('function gPrices()')[1].split('function gChange')[0]
const lib=runInNewContext(read('flash')+';'+read('storefront')+';function gPrices()'+gift+';({discountFor,Flash,saveDeal,available,gPrices})',ctx)
assert.equal(lib.available().length,1)
const d=lib.discountFor(2900)
assert.equal(d.key,'flash');assert.equal(d.discount,500)
assert.equal(lib.saveDeal(d).lines[0].name[0],'Item 0')
assert.equal(lib.Flash.best({discount:600},ctx.bag).better,true)
assert.equal(lib.Flash.best({discount:300},ctx.bag).discount,500)
const giftQuote=lib.gPrices()
assert.equal(giftQuote.deal.discount,1220)
assert.equal(giftQuote.total,8200)
const c={id:'welcome',amount:10,kind:'percent',min:0,on:true,version:1,label:['Welcome']}
site.campaigns=[c,{...c,id:'secondOffer',kind:'notice'},{...c,id:'expired',end:sale.start}]
assert.equal(lib.available().length,3)
assert.equal(lib.discountFor(2900).discount,500)
c.amount=20
assert.equal(lib.discountFor(2900).discount,580)
assert.equal(lib.discountFor(2900).better,true)
ms=end
assert.equal(lib.available().length,2)
assert.equal(lib.Flash.unit(0),1250)
c.on=false
assert.equal(lib.discountFor(2900),null)
console.log('PASS · mixed cart and multi-recipient gifts, saved per-item values, multiple campaigns, better price, expiry')

function popupRun(visible=true){
 const shown=[],callbacks=[],store=new Map()
 let time=0
 const campaigns=[
  {id:'A',delay:3},{id:'B',delay:3},{id:'C',delay:5},{id:'D',trigger:'manual'},{id:'E',trigger:'scroll',delay:0},
  {id:'F',frequency:'once',delay:0}
 ].map(c=>({version:1,on:true,trigger:'timer',frequency:'always',...c}))
 const dialog={open:!visible,classList:{contains:()=>shown.length>0}}
 const events = new Map()
 const sim={location:{pathname:'/'},window:{addEventListener:(name,callback)=>events.set(name,callback)},Sales:S,params:new URLSearchParams(),SiteModel:{preview:false},site:{campaigns,popup:true},scrollY:0,innerHeight:700,
  t:(...a)=>a[0],get:(k,f)=>k==='offer.F-1'?500:store.get(k)??f,dlg:dialog,
  $:k=>k==='offersBtn'?{dataset:{},setAttribute(){}}:{open:false},setInterval:fn=>callbacks.push(fn),
  document:{hidden:false,querySelector:()=>null,addEventListener(){}},
  Flash:{now:()=>time,groups:()=>[],board:list=>{shown.push(list.map(x=>x.id).join(''));dialog.open=true},append:list=>shown.push(list.map(x=>x.id).join(''))}}
 runInNewContext(read('storefront')+';beginPromotions()',sim)
 return {events,tick:(v,y=0)=>{time=v;sim.scrollY=y;callbacks[0]()},shown,dialog}
}
for (const action of ['pointerdown','keydown','popstate']) {
 const landing=popupRun()
 landing.tick(2999)
 landing.events.get(action)()
 landing.tick(3000)
 assert.deepEqual(landing.shown,[])
}
const panel=popupRun()
panel.tick(2999);assert.equal(panel.shown.length,0)
panel.tick(3000);assert.deepEqual(panel.shown,['AB'])
panel.tick(5000);panel.tick(6000,450);assert.deepEqual(panel.shown,['AB','C','E'])
panel.dialog.open=false;panel.tick(9000);assert.equal(panel.shown.length,3)
const blocked=popupRun(false)
blocked.tick(3000);assert.equal(blocked.shown.length,0)
blocked.dialog.open=false;blocked.tick(4000);blocked.tick(7000);assert.deepEqual(blocked.shown,['AB'])
console.log('PASS · multi-popup timing, scrolling, manual-only and dismissed offers, open-dialog protection')
let staleWarning=false
ctx.alert=()=>{staleWarning=true}
ctx.SiteModel.live.revision=1
assert.equal(lib.Flash.currentPrices({storeTime:start,storeRevision:1}),true)
assert.equal(lib.Flash.unit(0),1000)
assert.equal(lib.Flash.currentPrices({storeTime:end,storeRevision:2}),false)
assert(staleWarning)
assert.equal(lib.Flash.unit(0),1250)
console.log('PASS · checkout uses store time and rejects a superseded shop revision')
