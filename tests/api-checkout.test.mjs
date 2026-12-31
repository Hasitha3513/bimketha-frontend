import {test} from 'node:test'
import assert from 'node:assert/strict'
import {currentQuote,selections,initialGift} from '../src/features/orders/checkoutOptions.ts'
import {request} from '../src/shared/api.ts'

globalThis.location=new URL('https://shop.example/')
test('review expires at the exact boundary and rejects changed bag versions',()=>{
  const quote={version:3,expires:'2030-01-01T00:00:00Z'}
  const end=Date.parse(quote.expires)
  assert(currentQuote(quote,3,end-1))
  assert(!currentQuote(quote,3,end))
  assert(!currentQuote(quote,4,end-1))
  assert(!currentQuote({...quote,expires:'invalid'},3,end-1))
})
test('checkout forwards only chosen options and ignores URL amounts and recipient',()=>{
  const params=new URLSearchParams('ref=a&assist=b&total=1&recipient=unknown&price=0&collection_site=foreign')
  assert.deepEqual(selections(params,'desk',initialGift),{ref:'a',assist:'b',collection_site:'desk',gift:initialGift})
  assert.deepEqual(selections(new URLSearchParams()),{ref:null,assist:null,collection_site:null,gift:null})
})
test('lost order, review and quote responses replay only the original command',async t=>{
  for(const path of ['quotes','orders','outlets/hq/order-center/1122-aa']){
    const fetch=t.mock.method(globalThis,'fetch',async()=>{throw new TypeError('lost')})
    await assert.rejects(request(path,{key:'one'}),{status:0})
    assert.equal(fetch.mock.callCount(),2)
    assert.equal(fetch.mock.calls[0].arguments[1].body,fetch.mock.calls[1].arguments[1].body)
    await assert.rejects(request(path,{}),{status:0})
    assert.equal(fetch.mock.callCount(),3)
    fetch.mock.restore()
  }
})
