import {test} from 'node:test'
import assert from 'node:assert/strict'
import {offlineBlock} from '../src/features/pos/offlineQueue.ts'

const state={rules:{enabled:true,receipt:'25000',total:'100000',tickets:10},used:0,spent:'0',
  server_time:'2026-05-12T08:00:00Z',expires:'2026-05-12T12:00:00Z'}
const item={sku:'Tea',slug:'tea',price:'12500',units:2}
const sale={bill:{items:[item]},offline:true}
const block=(w=state,queue=[],product=item,time=0,available=20)=>offlineBlock(w,time,queue,[product],[{...item,available}])

test('offline cash uses integer cents, verified stock, pending and synced device exposure',()=>{
  assert.equal(block(state,[sale,sale,sale]),undefined)
  assert.match(block({...state,spent:'0.01'},[sale,sale,sale]),/Combined/)
  assert.match(block(state,[],{...item,price:'12500.01'}),/sale limit/)
  assert.match(block({...state,used:9},[sale]),/receipt limit/)
  assert.match(block(state,[sale],item,0,3),/stock/)
  assert.match(block(state,[{...sale,offline:false}]),/Reconcile/)
})
test('offline activation fails closed on expiry and disabled settings',()=>{
  assert.equal(block(state,[],item,14399999),undefined)
  assert.match(block(state,[],item,14400000),/expired/)
  assert.match(block({...state,rules:{...state.rules,enabled:false}}),/disabled/)
  assert.match(block(null),/disabled/)
})
