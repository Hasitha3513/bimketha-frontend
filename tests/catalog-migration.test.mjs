import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'

test('old owner data is isolated and existing scoped records win during migration', async () => {
  const dom = new JSDOM('', {url:'https://example.test/'})
  const {window} = dom
  Object.assign(globalThis, {window,document:window.document,localStorage:window.localStorage})
  const store = window.localStorage
  store.setItem('bimketha.browser.likes','[0,2]')
  store.setItem('bimketha.browser.addresses','["earlier"]')
  store.setItem('bimketha.browser.owner.addresses','["current"]')
  const { BK } = await import('../src/features/catalog/storeData.ts')
  BK.useMember({admin:true,scope:'other',legacy:false,until:0})
  assert.deepEqual(BK.get('likes',[]),[])
  const writes = []
  window.BimLocal = {shop: async (path,data,scope) => {
    writes.push([path,data.kind,scope])
    return {revision:1}
  }}
  BK.useMember({admin:true,scope:'owner',legacy:true,until:Date.now()+60000})
  assert.equal(store.getItem('bimketha.browser.owner.addresses'),'["current"]')
  assert.equal(await BK.importOld(),true)
  assert.deepEqual(BK.legacyKeys(),[])
  assert.equal(writes.length,2)
  assert.ok(writes.every(([path,,scope])=>path==='data' && scope==='owner'))
  assert.deepEqual(BK.get('likes',[]),[0,2])
  assert.equal(store.getItem('bimketha.browser.likes'),null)
  assert.equal(store.getItem('bimketha.browser.addresses'),'["earlier"]')
  assert.deepEqual(BK.get('addresses',[]),['current'])
  BK.useMember({admin:true,scope:'other',legacy:false,until:0})
  assert.deepEqual(BK.get('likes',[]),[])
  dom.window.close()
})
