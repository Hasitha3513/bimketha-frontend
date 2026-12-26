import { test, expect } from '@playwright/test'
import { offlineFixture } from './redirect.mjs'
import { metadata } from '../src/features/catalog/discovery'

test('localized campaign landings keep their identity without promoting preview content', async ({page}) => {
  const tracking='?utm_source=test&utm_medium=email&utm_campaign=c&utm_term=t&utm_content=link&gclid=g&fbclid=f&msclkid=m#details'
  for (const path of ['/product/ceylon-black-tea/','/si/category/tea/','/ta/guide/tea/']) {
    await page.goto(path+tracking)
    await expect(page.locator('#products .product').first()).toBeAttached()
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',new RegExp(path+'$'))
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','index,follow')
    expect(page.url().endsWith(tracking)).toBeTruthy()
  }
  await page.goto('/?guide=tea&photos=1&utm_source=partner')
  await expect(page.locator('.bgSamplePhoto img')).toHaveCount(2)
  await expect(page).toHaveURL(/guide\/tea\/\?photos=1&utm_source=partner$/)
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',/guide\/tea\/$/)
  await page.goto('/category/tea/?utm_source=x&preview=1')
  await expect(page.locator('#products .product')).toHaveCount(2)
  await expect(page.locator('link[rel=canonical],script[data-catalog]')).toHaveCount(0)
  const missing = await page.goto('/product/unknown/')
  expect(missing?.status()).toBe(404)
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex')
})

test('local guide metadata follows reassignments, locale, reload and history', async ({page}) => {
  await page.goto('/admin?studio=catalog')
  await page.locator('[data-path="guides.0.topic"]').selectOption('coffee')
  await page.locator('[data-act=addCategory]').click()
  await page.locator('[data-path="categories.10.0"]').fill('Beans')
  await page.locator('[data-path="guides.10.topic"]').selectOption('coffee')
  await page.locator('[data-act=publish]').click()
  await page.locator('#cConfirm').click()
  await expect(page.locator('#cNotice')).toContainText('Saved version')
  for (const [lang,prefix] of ['/','/si/','/ta/'].entries()) {
    const coffee = metadata({kind:'guide',id:7,lang})
    for (const path of ['guide/tea/','?local=guide-10']) {
      await page.goto(prefix+path)
      await expect(page.locator('.bgHero h2')).toHaveText(coffee.heading)
      await expect(page).toHaveTitle(coffee.title)
      await expect(page.locator('meta[name=description]')).toHaveAttribute('content',coffee.description)
      await expect(page.locator('meta[name=robots]')).toHaveAttribute('content',/noindex/)
      await expect(page.locator('script[data-catalog],meta[property="og:url"]')).toHaveCount(0)
    }
  }
  await page.reload()
  await expect(page.locator('.bgHero select')).toHaveValue('10')
  await page.locator('.bgHero select').selectOption('2')
  await page.goBack()
  await expect(page).toHaveTitle(metadata({kind:'guide',id:7,lang:2}).title)
  await page.goForward()
  await expect(page).toHaveTitle(metadata({kind:'guide',id:2,lang:2}).title)
  await expect(page.locator('.bgHero select')).toHaveValue('2')
})

test('disabled guide links return to a private fallback',async ({page})=>{
  await page.goto('/admin?studio=catalog')
  await page.locator('[data-switch="category"]').selectOption('1')
  await page.locator('[data-path="guides.1.on"]').uncheck()
  await page.locator('[data-act=publish]').click()
  await page.locator('#cConfirm').click()
  await expect(page.locator('#cNotice')).toContainText('Saved version')
  await page.goto('/guide/pepper/')
  await expect(page.locator('#products .product').first()).toBeAttached()
  await expect(page.locator('.bgReader')).toHaveCount(0)
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content',/noindex/)
})

test('saved offline shell upgrades without replacing browser records',async ({page})=>{
  const fixture = await offlineFixture()
  try {
    await page.goto(fixture.origin+'/?discover=mobile')
    await expect.poll(()=>page.evaluate(async()=>!!navigator.serviceWorker.controller && !!await caches.match('/offline-bag'))).toBe(true)
    const before = await page.evaluate(async()=>{
      localStorage.setItem('test-sentinel','kept')
      return (await caches.match('/offline-bag'))!.text()
    })
    fixture.upgrade()
    await page.evaluate(async()=>{await (await navigator.serviceWorker.ready).update()})
    await expect.poll(()=>page.evaluate(async()=>(await caches.match('/offline.html'))?.text())).toContain('release two')
    expect(await page.evaluate(async()=> (await caches.match('/offline-bag'))!.text())).toEqual(before)
    expect(await page.evaluate(()=>localStorage.getItem('test-sentinel'))).toEqual('kept')
  } finally {
    await fixture.close()
  }
  for (const path of ['/category/tea/','/ta/product/ceylon-black-tea/']) {
    await page.goto(fixture.origin+path)
    await expect(page.locator('#savedItems article').first()).toBeVisible()
  }
})
