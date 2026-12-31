import {test} from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import {route,describe} from '../src/features/catalog/landing.ts'
import {imagePath} from '../src/features/catalog/Asset.tsx'
import {loadCatalog} from '../src/features/catalog/published.ts'

const dom=new JSDOM('<html><head></head><body></body></html>',{url:'https://fixture.example/'})
globalThis.document=dom.window.document
globalThis.location=dom.window.location

test('store slots follow current view and omit referral data from canonical links',()=>{
  const params=new URLSearchParams('outlet=north&product=old&ref=private&locale=si')
  assert.equal(route(params),'product-old')
  describe(params,{categories:[],items:[{slug:'tea',name:'තේ',description:'සිලෝන් තේ',media:['/media/1.jpeg']}]})
  assert.equal(document.title,'තේ · BIMKETHA')
  assert.equal(document.querySelector('link[rel=canonical]').href,'https://fixture.example/?outlet=north&locale=si&product=tea')
  assert.equal(document.querySelectorAll('link[hreflang]').length,3)
  describe(params)
  assert.equal(document.querySelectorAll('link[hreflang]').length,0)
  assert.equal(document.querySelector('meta[name=robots]').content,'noindex,nofollow')
  assert.ok(!document.title.includes('තේ'))
  for(const [key,value] of [['','home'],['category=tea','category-tea'],['shop=1','shop'],['offers=1','offers']])
    assert.equal(route(new URLSearchParams(key)),value)
})

test('uploaded asset requests use separate preview and public authorities',()=>{
  const id='a'.repeat(32), path='/media/upload-'+id+'.webp'
  assert.equal(imagePath(path,'hq'),location.origin+'/api/v1/assets/hq/'+id)
  assert.equal(imagePath(path,'hq',true),location.origin+'/api/v1/outlets/hq/catalog/assets/'+id)
  assert.equal(imagePath('https://untrusted.invalid/example.jpg','hq'),'')
  assert.equal(imagePath('/media/../private.png','hq'),'')
})

test('offers preserve server filters and do not send local prices',async t=>{
  const calls=[]
  t.mock.method(globalThis,'fetch',async url=>{
    calls.push(url)
    return Response.json(url.pathname.endsWith('categories')?[]:{items:[],next_cursor:null})
  })
  await loadCatalog(new URLSearchParams('outlet=a&locale=ta&category=tea&offers=1&cursor=black&q=leaf&price=1'),new AbortController().signal)
  assert.equal(calls[1].pathname,'/api/v1/offers')
  assert.deepEqual(Object.fromEntries(calls[1].searchParams),{outlet:'a',locale:'ta',category:'tea',q:'leaf',cursor:'black'})
})

test('account URLs remain outside public search results',()=>{
  describe(new URLSearchParams('account&memberStaff&outlet=hq'),{categories:[],items:[]})
  assert.equal(document.querySelector('meta[name=robots]').content,'noindex,nofollow')
})
