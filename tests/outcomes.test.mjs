import {test} from 'node:test'
import assert from 'node:assert/strict'
import {checkRecord,directory,labels,rows,upsert} from '../src/features/records/directory.ts'
import {policies} from '../src/features/records/policies/index.ts'
import {sources,recheck} from '../src/features/records/links.ts'
import {scenario} from './workspace-fixtures.mjs'
import {issueCredit} from '../src/features/account/services.ts'
import {enter,shop,activeUser} from '../src/features/account/profiles.ts'
import {review,outlets,requestStock,routeStock,transfers} from '../src/features/partners/network.ts'
import {advance,withdraw,withdrawals,payout} from '../src/features/orders/fulfillment.ts'
import {storefrontRequest} from '../src/features/cart/submit.ts'
import {open,charge,cashMovement,refund,close} from '../src/features/pos/register.ts'
import {save} from '../src/shared/storage.ts'
import {trial} from '../src/features/finance/books.ts'
import {obligations} from '../src/features/finance/reconciliation.ts'

const data=new Map()
globalThis.window=new EventTarget()
globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
const screen=id=>directory.find(s=>s.id==='UX-'+id)
const lookup=id=>sources(screen(id))
const readout=(id,values)=>checkRecord(screen(id),scenario(screen(id),values).map(String))

// Input order follows each policy, not display order. Check the separately computed
// result before and after saving, and ensure review has no accounting side effect.
for(const [id,values,result] of [
  ['05-009',[600,2,5,200],50],['05-013',[2000,30],600],['05-023',[4000,1200],30],
  ['05-024',[3,20],17],['06-012',[600,450],25],['06-014',[600,420],30],
  ['06-037',[12000,7000],5000],['07-013',[500,500],0],['07-023',[3600,600],3000],
  ['08-007',[0.01,0.01,4],0.0001],['08-009',[12,250],3000],['08-010',[30,50],1500],
  ['08-011',[120,106],14],['08-018',[1500,300,200,20],100],['08-020',[40,2],95],
  ['08-021',[80,78,3],-2.5],['08-030',[1475,100],14],['08-031',[10,2],20],
  ['08-032',[120,40,15],65],['09-005',[450,10,150,5000],350],['09-014',[32,35],-3],
  ['09-016',[24,450],10800],['09-020',[5,10,12,21,10],31],['10-001',[30000,4],7500],
  ['10-006',[10000,7200],2800],['10-013',[50000,15],7500],['11-004',[8,300],2400],
  ['11-005',[24,19],5],['12-009',[1200,900],25],['12-025',[2000,800,5],60],
  ['12-058',[200,1000,50000],150000],['13-020',[100,1,20],120],
  ['13-022',[4000,3000],1000],['13-023',[1200,900],25],['14-002',[8000,400],20],
  ['14-003',[1200,10],1080],['14-016',[40,30],75],['15-014',[25,40],15],
])test('UX-'+id+' persists the domain calculation independently of financial posting',()=>{
  data.clear()
  const s=screen(id)
  const inputs=policies[s.id].inputs
  assert.equal(inputs.length,values.length)
  const custom=Object.fromEntries(inputs.map((x,i)=>[x.label,values[i]]))
  assert.throws(()=>readout(id,{...custom,[inputs[0].label]:''}))
  const output=readout(id,custom)
  assert.equal(output.allowed,true,output.summary)
  assert.equal(output.amount,result,output.summary)
  upsert(s,scenario(s,custom).map(String))
  assert.equal(rows(s)[0].assessment.amount,result)
  assert.equal(trial().sales,0)
})

function start(){
  data.clear()
  window.BimContent={products:[{price:600,name:['Tea'],cat:0}],club:{lots:[{code:'DEMO-85',expiry:'2099-01-01'}]}}
  enter('partner@example.test','Partner','Local')
  const ref=activeUser().ref
  shop('data',{kind:'applications',value:[{role:0,city:0},{role:1,city:1}],revision:0})
  review(ref,0,'Approved')
  review(ref,1,'Approved')
  return ref
}
function validateSource(id,source,custom={}){
  const s=screen(id)
  const values=scenario(s,{...source.values,...custom}).map(String)
  const check=()=>recheck(s,source.id,labels(s),values)
  check()
  const result=checkRecord(s,values,source.id)
  assert.equal(result.allowed,true,id+' '+result.summary)
  return check
}
test('outlet catalog, net report and drawer snapshots invalidate changed records',()=>{
  start()
  const branch=outlets()[0].id
  assert.equal(lookup('06-011')[0].values['Outlet stock'],0)
  requestStock(branch,0,5)
  for(const state of ['Quoted','Accepted','Sent','Received'])routeStock(transfers()[0].id,state,3000)
  assert.equal(lookup('06-011')[0].values['Outlet stock'],5)
  assert.equal(lookup('05-007')[0].values['Available inventory'],35)
  const [hq,shelf]=lookup('07-024')
  assert.deepEqual([hq.id,hq.values['Shelf quantity'],shelf.id,shelf.values['Shelf quantity']],
    ['SKU-1',35,branch+'/SKU-1',5])
  const availability=validateSource('07-024',shelf,{'Requested units':2})
  const stock=validateSource('06-011',lookup('06-011')[0],{'Order quantity':2})
  const shift=open(branch,'T1','Counter',1000)
  const expected=validateSource('06-024',lookup('06-024')[0])
  cashMovement(shift,200,'Demo')
  assert.throws(expected,/changed/)
  save('basket.'+shift,{0:2})
  const receipt=charge(shift,{customer:'',discount:0,points:0,method:'QR',cash:0,electronic:1200})
  assert.throws(stock,/changed/)
  assert.throws(availability,/changed/)
  const sales=validateSource('06-031',lookup('06-031')[0])
  assert.equal(lookup('06-033')[0].values['Net sales'],1200)
  refund(shift,receipt.id,'Demo')
  assert.throws(sales,/changed/)
  assert.equal(lookup('06-033')[0].values['Net sales'],0)
  const closing=validateSource('06-025',lookup('06-025')[0],{'Actual cash':1200})
  close(shift,1200)
  assert.throws(closing,/eligible/)
})
test('agent attribution filters unrelated orders and reconciles held, cleared and paid earnings',()=>{
  const agent=start()
  for(const id of ['personal','sponsored']){
    enter(id+'@example.test',id,'Local')
    storefrontRequest('data',{kind:'orders',revision:0,value:[{id,stage:1,amount:1200,items:{0:2},referral:id==='personal'?'':agent}]})
  }
  assert.deepEqual(lookup('05-010').map(x=>x.id),['sponsored'])
  assert.equal(lookup('05-010')[0].values['Eligible value'],1200)
  validateSource('05-010',lookup('05-010')[0])
  assert.equal(readout('05-010',{'Eligible value':100,'Refunded portion':101}).allowed,false)
  const [overview]=lookup('05-001')
  assert.equal(overview.values['Pending commission'],60)
  const prior=validateSource('05-001',overview)
  const customer=activeUser().ref
  advance(customer,'sponsored',1)
  advance(customer,'sponsored',2,false,'Demo proof')
  assert.throws(prior,/changed/)
  enter('partner@example.test','Partner','Local')
  withdraw(40)
  assert.equal(lookup('05-001')[0].values['Available commission'],20)
  assert.equal(obligations().rows[2].reserved,40)
  payout(withdrawals()[0].id,true)
  assert.equal(obligations().rows[2].variance,0)
  assert.equal(lookup('05-021')[0].values['Received payout'],40)
  assert.equal(readout('05-022',lookup('05-022')[0].values).amount,20)
  assert.equal(readout('05-017',lookup('05-017')[0].values).amount,20)
  assert.equal(lookup('05-009')[0].values['Agent rate'],5)
})
test('trial balance, income, equity and credit liability come from the posted books',()=>{
  const owner=start()
  assert.equal(readout('13-021',{'Issued value':100,'Redeemed value':101}).allowed,false)
  const prior=validateSource('13-013',lookup('13-013')[0])
  issueCredit(owner,250,'Demo')
  assert.throws(prior,/changed/)
  for(const [id,amount] of [['13-013',0],['13-014',-250],['13-015',0],['13-021',250]]){
    assert.equal(readout(id,lookup(id)[0].values).amount,amount,id)
  }
})
