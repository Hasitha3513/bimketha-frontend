import {test,expect,type Page} from '@playwright/test'
import {offlineFixture} from './redirect.mjs'

const saved = (page:Page)=>page.evaluate(async()=> (await caches.match('/offline-bag'))?.json())
const sync = (page:Page, lang:number) => page.evaluate(async lang=>{
  const data = await (await caches.match('/offline-bag'))!.json()
  const channel = new MessageChannel()
  return new Promise(resolve=>{
    channel.port1.onmessage = e=>resolve(e.data)
    navigator.serviceWorker.controller!.postMessage({...data,lang},[channel.port2])
  })
},lang)

test('complete shelf reuses artwork, survives interruption and replaces changed images',async ({page,context})=>{
  const fixture = await offlineFixture()
  try {
    await page.goto(fixture.origin+'/')
    await expect.poll(()=>saved(page)).toMatchObject({lang:0})
    const before = await saved(page)
    expect(before.items.length).toBe(12)
    const count = fixture.packs.worker + fixture.packs.page
    expect(count).toBe(12)
    const other = await context.newPage()
    await other.goto(fixture.origin+'/')
    await Promise.all([sync(other,0),sync(page,0)])
    expect(fixture.packs.worker + fixture.packs.page).toBe(count)
    await other.close()
    await page.evaluate(async()=> (await caches.open('bk-offline-v1')).delete('/media/bimketha-2.svg'))
    fixture.interrupt(true)
    expect(await sync(page,1)).toBe(false)
    expect(await saved(page)).toEqual(before)
    fixture.interrupt(false)
    expect(await sync(page,1)).toBe(true)
    expect(fixture.packs.worker + fixture.packs.page).toBe(count+2)
    fixture.upgrade()
    await page.evaluate(async()=>{await (await navigator.serviceWorker.ready).update()})
    await expect.poll(()=>page.evaluate(async()=> (await caches.match('/media/bimketha-2.svg'))?.text().then(v=>v.endsWith('<!-- release two -->')))).toBe(true)
    expect(fixture.packs.worker + fixture.packs.page).toBe(count+3)
  } finally { await fixture.close() }
})

test('language changes reach the standalone catalog without downloading packages',async ({page})=>{
  const fixture = await offlineFixture()
  try {
    await page.goto(fixture.origin+'/')
    await expect.poll(()=>saved(page)).toMatchObject({lang:0})
    for (const [from,to,lang] of [['English','සිංහල',1],['සිංහල','தமிழ்',2]] as const) {
      await page.getByRole('button',{name:from,exact:true}).click()
      await page.getByRole('button',{name:to,exact:true}).click()
      await expect.poll(()=>saved(page)).toMatchObject({lang})
    }
    expect(fixture.packs.worker + fixture.packs.page).toBe(12)
  } finally { await fixture.close() }
  for (const [path,lang,caption] of [['/offline.html','ta','கடைசி விலைகள்'],['/si/guide/tea/','si','අවසන් මිල ගණන්']]){
    await page.goto(fixture.origin+path)
    await expect(page.locator('p')).toContainText(caption)
    await expect(page.locator('html')).toHaveAttribute('lang',lang)
    await expect(page.locator('#savedItems article')).toHaveCount(12)
    await expect.poll(()=>page.locator('#savedItems img').evaluateAll(images=>images.every(el=>(el as HTMLImageElement).naturalWidth>0))).toBe(true)
  }
})

test('localized offline dialog retains the saved-price notice and product names',async ({page,context})=>{
  for(const [path,lang,caption] of [['/si/',1,'අවසන් මිල ගණන්'],['/ta/',2,'கடைசி விலைகள்']] as const) {
    await page.goto(path+'?discover=mobile')
    await expect.poll(()=>saved(page)).toMatchObject({lang})
    const record = await saved(page)
    await context.setOffline(true)
    try {
      await page.locator('a[href="/offline.html"]').click()
      await expect(page.locator('.savedCatalog p')).toContainText(caption)
      await expect(page.locator('#savedItems b').first()).toHaveText(record.items[0].title[lang])
      await page.keyboard.press('Escape')
      await expect(page.locator('.savedCatalog')).toBeHidden()
    } finally { await context.setOffline(false) }
  }
})
