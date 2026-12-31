import test from 'node:test'
import assert from 'node:assert/strict'
import {preview} from '../src/features/pos/tax.ts'
const categories=new Map([['black','tea'],['green','tea']])
const items=[{slug:'green',sku:'G',price:'10',units:1},{slug:'black',sku:'B',price:'10',units:1}]
const policy={mode:'exclusive',rounding:'half_up',schedule:[
  {scope:'category',slug:'tea',treatment:'taxable',rate:'10'},
  {scope:'product',slug:'black',treatment:'exempt',rate:'0'}
]}
test('discount allocation, product override and included tax',()=>{
  assert.deepEqual(preview(policy,items,categories,18),{tax:0.9,due:18.9})
  assert.deepEqual(preview({...policy,mode:'inclusive'},items,categories,20),{tax:0.91,due:20})
  assert.equal(preview(policy,items,new Map(),20),null)
})
test('rounding ties follow the selected outlet policy',()=>{
  assert.equal(preview(policy,items,categories,0.1).tax,0.01)
  assert.equal(preview({...policy,rounding:'half_even'},items,categories,0.1).tax,0)
})
