// Supplemental checks for local reviews. An allowed decision may still need a separate transaction.
import assert from 'node:assert/strict'
import {directory, flow, rows, transition, upsert} from '../src/features/records/directory.ts'
import {policies} from '../src/features/records/policies/index.ts'
import {scenario} from '../tests/workspace-fixtures.mjs'
import {save} from '../src/shared/storage.ts'

const store=new Map()
globalThis.window=new EventTarget()
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
const before='2098-11-30', after='2098-12-02', expired='2000-01-01'
// ID, inputs in policy order, independently expected amount (or approval only), optional held inputs.
const checks=[
  ['05-006',[3,4],1,[5,4]],
  ['05-007',[40,5],35,[40,41]],
  ['05-011',[40,2],38,[1,2]],
  ['05-025',[2500,1000,120],240],
  ['05-030',[5,4],1,[4,5]],
  ['06-001',[9000,1800,6000,500],20],
  ['06-012',[600,450],25],
  ['06-019',[after],null,[expired]],
  ['06-020',[10,3],7,[3,10]],
  ['06-022',[10,1],9,[1,10]],
  ['06-026',[1200,800],400,[800,1200]],
  ['06-027',['Recipient verified'],null,['Awaiting pickup']],
  ['06-029',[8,5],3,[4,5]],
  ['06-031',[5000,800,3],1400,[5000,5100,3]],
  ['06-035',[3000,4],120],
  ['06-041',[5000,4900,250],0],
  ['07-009',['A','B'],null,['A','a']],
  ['08-004',[12,2],10000,[2,12]],
  ['10-011',[30,40,5,10],95],
  ['11-010',[4,4],0,[4,2]],
  ['12-001',[7500,4500],40],
  ['12-002',['Maker','Reviewer'],null,['Maker','maker']],
  ['12-008',[1200,20],960],
  ['12-010',[3,3],0,[3,2]],
  ['12-020',[1200,5],60],
  ['12-028',[1200,60],95],
  ['12-030',[8,5],3,[4,5]],
  ['12-033',[3000,4],120],
  ['12-035',[8,6],75,[8,9]],
  ['12-039',[40,2],38,[2,40]],
  ['12-053',['தமிழ்','Asia/Colombo','LKR'],null,['English','Bad/Zone','LKR']],
  ['12-054',['Passed'],null,['Failed']],
  ['12-057',[5000,8000],-3000],
  ['13-011',[8000,3],240],
  ['13-020',[100,1,20],120],
  ['13-022',[4000,3000],1000],
  ['14-002',[8000,400],20],
  ['14-003',[1200,10],1080],
  ['05-002',['DEMO1','DEMO1'],null,['DEMO1','DEMO2']],
  ['05-003',[after],null,[expired]],
  ['05-004',['A1','Accepted',after],null,['A1','Declined',after]],
  ['05-008',[1200,5],60],
  ['05-012',['Opted in'],null,['Opted out']],
  ['05-015',['22:30','01:00'],2.5,['08:00','08:00']],
  ['05-016',[600,125],475],
  ['05-020',['DEMO','DEMO'],null,['DEMO','DIFFERENT']],
  ['05-024',[4,12],8,[13,12]],
  ['05-026',[after],null,[expired]],
  ['05-029',[before,after],3,[after,before]],
  ['05-032',['A','B'],null,['A','a']],
  ['05-033',[29000,20000],9000,[19000,20000]],
  ['05-034',[8,6],75,[8,9]],
  ['05-035',[90,70],20,[69,70]],
  ['05-036',[14,30],16,[31,30]],
  ['05-037',[1500,3],500],
  ['05-038',[3000,1250],1750],
  ['05-039',[12,25,600],1800],
  ['06-002',['DEMO','DEMO'],null,['A','B']],
  ['06-003',['Verified'],null,['Incomplete']],
  ['06-004',[before,after],3,[after,before]],
  ['06-006',[80000,60000],20000,[1,2]],
  ['06-007',[15,25],10,[26,25]],
  ['06-008',['09:30','18:00'],8.5,['12:00','12:00']],
  ['06-010',['22:15','06:15'],8,['12:00','12:00']],
  ['06-013',[590,500],90,[499,500]],
  ['06-016',[2000,1250],750,[2000,2001]],
  ['06-023',['Paired'],null,['Unpaired']],
  ['06-028',[6,8],2,[9,8]],
  ['06-030',[1200,15],1020],
  ['06-033',[1400,1900],-500],
  ['06-034',[1900,1400],500,[1400,1900]],
  ['06-037',[4500,3200],1300,[3200,4500]],
  ['06-038',[7,3],4,[7,8]],
  ['06-039',[5,4],80,[5,6]],
  ['06-040',[80,75],5,[74,75]],
  ['06-042',[after],null,[expired]],
  ['06-043',['Accepted'],null,['Escalated']],
  ['06-044',[after],null,[expired]],
  ['06-045',[1800,3],600],
  ['06-047',[10000,12],11200],
  ['07-010',[240,90],150,[240,241]],
  ['07-020',['A','B'],null,['B','b']],
  ['07-028',['C1','C1'],null,['C1','C2']],
  ['07-029',['Passed'],null,['Failed']],
  ['07-030',[24500,25000],500,[25001,25000]],
  ['07-031',[3,3],0,[3,2]],
  ['07-032',[4500,3],1500],
  ['07-033',['Sandbox'],null,['Live']],
  ['08-001',[1000,950],95,[1000,1100]],
  ['08-002',[2.5],2500],
  ['08-009',[8,250],2000],
  ['08-012',['08:00','12:30'],4.5,['09:00','09:00']],
  ['08-014',[450,3],150],
  ['08-019',[4,6,250],6000],
  ['08-032',[200,70,50],80],
  ['08-033',[200,150,5],1500],
  ['08-034',[0],0,[2]],
  ['09-001',[3600,6],600],
  ['09-003',[before,after],3,[after,before]],
  ['09-004',[before,after],3,[after,before]],
  ['09-009',[90,28],62,[90,91]],
  ['09-019',[80,90],85],
  ['09-021',[19,15,21],19,[22,15,21]],
  ['09-022',[after],null,[expired]],
  ['10-001',[9000,3],3000],
  ['10-003',[1200,20],960],
  ['10-006',[15000,1200],13800,[1200,15000]],
  ['10-007',['A','B'],null,['B','b']],
  ['10-008',[300,190],110,[300,301]],
  ['10-009',[5000,5],250],
  ['10-010',[12,1800],21600],
  ['10-012',[30000,2900],27100],
  ['10-013',[30000,8],2400],
  ['11-001',[4,2,8,1],7],
  ['11-003',[6,2,8],6,[9,2,8]],
  ['11-004',[5,240],1200],
  ['11-006',[20,30],10,[31,30]],
  ['12-003',[500,375],75],
  ['12-004',[3500,7],500],
  ['12-007',['P','V'],null,['P','p']],
  ['12-012',['A','A'],null,['A','B']],
  ['12-016',[350,250],100,[249,250]],
  ['12-021',[after],null,[expired]],
  ['12-022',['Cleared'],null,['Changes needed']],
  ['12-027',[10000,4],2500],
  ['12-036',[4,6],2,[7,6]],
  ['12-037',[1200,1200],0,[1200,1190]],
  ['12-038',[1200,600],600,[1200,1201]],
  ['12-040',[30000,21000],9000,[30000,31000]],
  ['12-042',[70000,5],14000],
  ['12-043',[10000,14000],40],
  ['12-045',[after],null,[expired]],
  ['12-046',[24,18],75,[24,25]],
  ['12-047',[4000,300],3700,[300,4000]],
  ['12-048',[after],null,[expired]],
  ['12-051',['S1','S1'],null,['S1','S2']],
  ['12-052',[99,97],2,[89,97]],
  ['12-055',[9600,25],2400],
  ['12-056',[0],0,[1]],
  ['12-059',[150,180,6,100],-80],
  ['13-009',[1000,250],750,[1000,1001]],
  ['14-001',[1800,1200],50],
  ['14-004',[before,after],3,[after,before]],
  ['14-007',[after],null,[expired]],
  ['14-009',[180,45],25,[180,190]],
  ['14-016',[8,6],75,[8,9]],
  ['15-007',[200,120],80,[200,201]],
  ['15-008',[103,25],25],
  ['15-010',['member','member'],null,['member','order']],
  ['15-012',[98,95],3,[90,95]],
  ['15-013',['Passed'],null,['Failed']],
  ['15-014',[25,40],15,[41,40]],
]
assert.equal(checks.length,152)
assert.equal(checks.length,new Set(checks.map(([key])=>key)).size)
for(const [key,valid,expected,held] of checks){
  store.clear()
  const s=directory.find(x=>x.id==='UX-'+key)
  const fields=policies[s.id].inputs
  const values=list=>{
    assert.equal(list.length,fields.length,key)
    return scenario(s,Object.fromEntries(fields.map(({label},i)=>[label,String(list[i])])))
  }
  const current=()=>rows(s)[0]
  if(held){
    upsert(s,values(held))
    const blocked=current()
    assert.equal(blocked.assessment.allowed,false,key)
    assert.throws(()=>transition(s,blocked,'next','Demo proof'))
    assert.deepEqual(current(),blocked)
  }
  upsert(s,values(valid),current())
  const start=current()
  assert.equal(start.assessment.allowed,true,key)
  if(expected!==null)assert.equal(start.assessment.amount,expected,key)
  for(const stage of flow(s).slice(1)){
    if(current().status==='In review')save('operator','Reviewer')
    transition(s,current(),'next','Reviewed '+s.proof)
    assert.equal(current().status,stage,key)
  }
  const end=current()
  assert.equal(end.id,start.id)
  assert.equal(rows(s).length,1)
  assert.equal(end.proof,'Reviewed '+s.proof)
  assert.deepEqual(end.assessment,start.assessment)
  assert.equal(end.posting,undefined)
  assert.throws(()=>transition(s,start,'next','Replay'))
  assert.deepEqual(current(),end)
  console.log(s.id,end.assessment.summary)
}
