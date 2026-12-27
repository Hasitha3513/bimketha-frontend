import test from 'node:test'
import assert from 'node:assert/strict'
import { ApiError, request, apiUrl } from '../src/shared/api.ts'

globalThis.location = new URL('https://shop.example/')
test('only API-relative paths can carry credentials', () => {
  for(const path of ['../admin','//elsewhere.invalid/x','/api/v10/x']) assert.throws(()=>apiUrl(path))
})
test('client preserves typed failures without retrying rejected commands', async t => {
  const mock = t.mock.method(globalThis,'fetch')
  for(const status of [401,403,409,422]){
    const problem = {code:'fixture',request_id:'trace',field_errors:{name:'required'}}
    mock.mock.mockImplementation(async()=>Response.json(problem,{status}))
    await assert.rejects(request('outlets/hq/records',{key:'one'}), e =>
      e instanceof ApiError && e.status===status && e.problem.request_id==='trace' && e.problem.field_errors.name==='required')
  }
  assert.equal(mock.mock.callCount(),4)
})
test('retry preserves bytes and credentials only for known idempotent operations',async t=>{
  const calls=[]
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    calls.push([url.href,init])
    if(calls.length===1)throw new TypeError('lost reply')
    return Response.json({id:123})
  })
  assert.deepEqual(await request('outlets/hq/records',{key:'one'}),{id:123})
  assert.equal(calls.length,2)
  assert.deepEqual(calls[0],calls[1])
  const [url,init]=calls[0]
  assert.equal(url,'https://shop.example/api/v1/outlets/hq/records')
  assert.equal(init.credentials,'include')
  assert.equal(init.headers['X-Bimketha-CSRF'],'1')
  assert.equal(init.body,'{"key":"one"}')
})
test('no local success, unsafe replay or retry on cancellation',async t=>{
  const mock=t.mock.method(globalThis,'fetch',async()=>{throw new TypeError('offline')})
  await assert.rejects(request('auth/challenge',{key:'one'}),{status:0})
  await assert.rejects(request('outlets/hq/records',{}),{status:0})
  await assert.rejects(request('products'),{status:0})
  assert.equal(mock.mock.callCount(),4)
  await assert.rejects(request('products',undefined,AbortSignal.abort()),{name:'AbortError'})
  assert.equal(mock.mock.callCount(),5)
})
test('safe reads retry a gateway error once and never cache session data',async t=>{
  let calls=0
  t.mock.method(globalThis,'fetch',async(_,init)=>{
    assert.equal(init.cache,'no-store')
    assert.deepEqual(init.headers,{})
    return ++calls===1 ? new Response(null,{status:503}) : Response.json({id:1})
  })
  assert.deepEqual(await request('auth/me'),{id:1})
  assert.equal(calls,2)
})

test('only a keyed membership command replays after a lost response',async t=>{
  const mock=t.mock.method(globalThis,'fetch',async()=>{throw new TypeError('lost')})
  await assert.rejects(request('outlets/hq/membership',{action:'spend',key:'unique',amount:'3.00'}),{status:0})
  assert.equal(mock.mock.callCount(),2)
  assert.equal(mock.mock.calls[0].arguments[1].body,mock.mock.calls[1].arguments[1].body)
  await assert.rejects(request('outlets/hq/interests',{version:1,history:false}),{status:0})
  assert.equal(mock.mock.callCount(),3)
})
