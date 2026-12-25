import assert from 'node:assert/strict'
import {beforeEach,test} from 'node:test'
import {activate, allowed, assign, presets, staff} from '../src/features/admin/assignments.ts'
import {save} from '../src/shared/storage.ts'
import {raise,decide,trial,journals} from '../src/features/finance/books.ts'

const data=new Map()
globalThis.window=new EventTarget()
globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
const preview=id=>save('staffPreview',id)
beforeEach(()=>{
  data.clear()
  window.BimContent={products:[{price:600,name:['Tea'],cat:0}],club:{lots:[{code:'DEMO',expiry:'2099-01-01'}]}}
})
import {delegate,revoke,canReview} from '../src/features/operations/authority.ts'
import {today} from '../src/shared/storage.ts'
test('INT-45 / INT-58 assigned transaction refuses peers, expiration and suspension at posting',()=>{
  const a=assign('A','Finance reviewer',''), b=assign('B','Finance reviewer','')
  const id=raise('Test','Cash','Equity',100)
  const key=delegate(id,a,today(),today(),'shift')
  assert.throws(()=>delegate(id,b,today(),today(),'conflict'))
  preview(b)
  assert.throws(()=>decide(id,true))
  preview(a)
  assert.ok(canReview(id,'Manager'))
  const now=Date.now
  try{Date.now=()=>now()+86400000;assert.throws(()=>decide(id,true))}finally{Date.now=now}
  preview('');activate(a,false);preview(a)
  assert.throws(()=>decide(id,true))
  preview('');revoke(key);preview(b)
  decide(id,false,'Correct basis')
  assert.equal(journals()[0].reason,'Correct basis')
  assert.throws(()=>decide(id,true))
})
