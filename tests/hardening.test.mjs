import test from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { metadata, publicLanding, href } from '../src/features/catalog/discovery.ts'
import { guideSettings } from '../src/features/buying-guides/model.ts'
import { setHead } from '../src/features/catalog/head.ts'
import { upload } from '../src/shared/media.ts'
import { resolveLight } from '../src/features/ambience/clock.ts'
import { save } from '../src/shared/storage.ts'

test('device-time boundaries and explicit theme preference', () => {
  for (const [hour,minute,theme] of [[5,59,'dark'],[6,0,'light'],[17,59,'light'],[18,0,'dark'],[23,59,'dark'],[0,0,'dark']]) {
    const instant = new Date(2026,11,24,hour,minute)
    assert.equal(resolveLight('auto',instant),theme)
    for (const mode of ['light','dark']) assert.equal(resolveLight(mode,instant),mode)
  }
})

test('all campaign subsets preserve public routes, private and unknown keys take priority', () => {
  const keys = ['utm_source','utm_medium','utm_campaign','utm_term','utm_content','gclid','fbclid','msclkid']
  for (const kind of ['home','product','category','guide']) for (const lang of [0,1,2]) {
    for (let bits=0;bits<256;bits++) {
      const url = new URL(href(kind,0,lang)+'#details','https://example.test')
      keys.forEach((key,i) => { if (bits & (1<<i)) url.searchParams.append(key,'a&b') })
      assert.ok(publicLanding(url))
      url.searchParams.set(['local','preview','checkout','discover','admin','unknown'][bits%6],'1')
      assert.equal(publicLanding(url),false)
    }
  }
  for (const hash of ['#checkout','#/account','#preview','#token=value'])
    assert.equal(publicLanding(new URL('https://example.test/'+hash)),false)
})

test('localized guide identity follows topic, with per-language introduction fallback', () => {
  for (const lang of [0,1,2]) for (const id of [0,10]) {
    const route = {kind:'guide',id,lang}
    const coffee = metadata({...route,id:7})
    const guide = guideSettings(id,{topic:'coffee'})
    assert.deepEqual(metadata(route,undefined,undefined,guide),coffee)
    guide.intro[lang]='Edited'
    assert.equal(metadata(route,undefined,undefined,guide).description,'Edited')
  }
})

test('product schema round trips as text and is removed on private transitions', () => {
  const dom = new JSDOM()
  const doc = dom.window.document
  const route = {kind:'product',id:0,lang:1}
  const info = metadata(route)
  info.description='</script><img src=x>'
  setHead(doc,route,info,'https://example.test',true)
  const schema = doc.querySelector('script').textContent
  assert.equal(schema.includes('<'),false)
  const product = JSON.parse(schema)
  assert.equal(product.description,info.description)
  assert.equal(product['@type'],'Product')
  assert.equal(product.offers,undefined)
  setHead(doc,route,info,'https://example.test',false)
  assert.equal(doc.querySelector('script,link[rel=canonical],meta[name^="twitter:"],meta[property^="og:"]'),null)
  dom.window.close()
})

test('unsupported, forged, empty and oversized images fail before persistence', async () => {
  for (const type of ['image/png','image/webp','image/jpeg','image/svg+xml'])
    await assert.rejects(upload(new File(['hello'],'photo',{type})),/format|Unsupported/)
  for (const size of [0,3145729])
    await assert.rejects(upload(new File([new Uint8Array(size)],'photo',{type:'image/png'})),/Empty|large/)
})

test('invalid operations containers cannot overwrite local records', () => {
  const prior = Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  try {
    for (const raw of ['null','[]','false','{']) {
      let writes=0
      Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>raw,setItem:()=>writes++}})
      assert.throws(()=>save('operator','Demo'),/Invalid|JSON/)
      assert.equal(writes,0)
    }
  } finally {
    if (prior) Object.defineProperty(globalThis,'localStorage',prior)
    else delete globalThis.localStorage
  }
})
