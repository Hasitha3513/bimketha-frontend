import {test} from 'node:test'
import assert from 'node:assert/strict'
import templates from '../src/features/records/recommendations.json' with {type:'json'}

test('Every decision has editable, bounded terms and no approval or activation data',()=>{
  assert.deepEqual(Object.keys(templates),Array.from({length:14},(_,i)=>'D'+String(i+1).padStart(2,'0')))
  for(const [id,plan] of Object.entries(templates)){
    assert(Object.keys(plan.terms).length>=3)
    for(const text of Object.values(plan.terms))assert(text.trim() && text.length<=500)
    for(const key of Object.keys(plan))assert(['mode','threshold','fixed','cap','rate','terms'].includes(key))
    if(id>'D03')assert.deepEqual(Object.keys(plan),['terms'])
  }
  assert.equal(templates.D03.mode,'disabled')
  assert.match(templates.D08.terms['Tender allocation'],/customer consent/)
  assert.match(templates.D11.terms['Queue limit'],/100,000/)
})
