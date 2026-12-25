import { redirectFixture, offlineFixture } from './redirect.mjs'
import { expect, test } from '@playwright/test'

test('a host stripping .html reaches the editor with one redirect', async ({ page, baseURL }) => {
  const requests: string[] = []
  page.on('request', r => {
    if (r.isNavigationRequest() && r.frame() === page.mainFrame()) requests.push(r.url())
  })
  const fixture = await redirectFixture(baseURL!)
  try {
    await page.goto(fixture.origin + '/admin.html?studio=catalog#edit')
  } finally {
    fixture.close()
  }
  const visible = page.locator('[data-path="categoryEnabled.0"]')
  await visible.uncheck()
  await visible.check()
  await expect(page).toHaveURL(/\/admin\?studio=catalog#edit$/)
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/)
  expect(requests).toHaveLength(2)
})

test('admin aliases preserve display mode and fragment navigation', async ({ page }) => {
  for (const path of ['/admin/', '/admin.html', '/admin']) {
    await page.goto(path + '?display=sample#screen')
    await expect(page.locator('.admin .tag').first()).toBeVisible()
    await expect(page).toHaveURL(/\?display=sample#screen$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  }
  await page.goto('/admin/#records')
  await expect(page.locator('.moduleList')).toBeVisible()
})

test('published pages have localized HTML, discovery files and reciprocal links',async ({request,page})=>{
  const sectionHint = /<link[^>]*rel="preload"[^>]*href="\/assets\/sections-[^"]+\.css"/
  for (const path of ['/', '/si/', '/ta/']) {
    const home = await (await request.get(path)).text()
    expect(sectionHint.test(home), path).toBe(path !== '/')
  }
  const robots = await request.get('/robots.txt')
  expect(robots.headers()['content-type']).toContain('text/plain')
  expect(await robots.text()).toContain('Sitemap: https://')
  const xml = await request.get('/sitemap.xml')
  expect(xml.headers()['content-type']).toContain('xml')
  const paths = Array.from((await xml.text()).matchAll(/<loc>(.*?)<\/loc>/g),m=>new URL(m[1]).pathname)
  expect(new Set(paths).size).toBe(99)
  expect(paths.every(s=>!s.includes('admin') && !s.includes('?'))).toBeTruthy()
  for(const [lang,path] of [['en','/guide/tea/'],['si','/si/guide/tea/'],['ta','/ta/guide/tea/']]){
    const source = await (await request.get(path)).text()
    expect(source).toContain('<html lang="'+lang+'"')
    expect(source).toContain('<h1>')
    await page.goto(path)
    await expect(page.locator('.bgReader')).toBeVisible()
    await expect(page.locator('link[hreflang]')).toHaveCount(4)
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',new RegExp(path+'$'))
    expect(source).toContain('<title>'+await page.title()+'</title>')
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content',/^https:/)
  }
})

test('keyboard discovery, quantity, filter and history survive navigation',async ({page})=>{
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('/')
  await expect(page.locator('#products .name[href]')).toHaveCount(12)
  await expect(page.locator('#filters a[href]')).toHaveCount(11)
  const tea=page.locator('#filters a[href="/category/tea/"]')
  await tea.press('Enter')
  await expect(page).toHaveURL(/\/category\/tea\/$/)
  await page.locator('#products a.name').first().press('Enter')
  await expect(page).toHaveURL(/\/product\/ceylon-black-tea\/$/)
  await page.getByRole('button',{name:'Increase',exact:true}).click()
  // Use the browser reload operation. Playwright Firefox page.reload()
  // after pushState issued a new navigation and appended a duplicate entry.
  await Promise.all([page.waitForEvent('load'), page.evaluate(() => location.reload())])
  await expect(page.locator('#productView .quantity span')).toHaveText('2')
  await page.goBack()
  await expect(tea).toHaveAttribute('aria-current','page')
  await expect(page.locator('#panel')).not.toBeVisible()
  await page.goForward()
  await expect(page.locator('#productView .quantity span')).toHaveText('2')
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/\/category\/tea\/$/)
  expect(errors).toEqual([])
})

test('idle promotions still open but do not interrupt theme selection or catalog navigation',async ({page})=>{
  await page.clock.install({time:new Date('2026-12-25T12:00:00+05:30')})
  await page.goto('/')
  await page.locator('.product').first().waitFor()
  await page.clock.fastForward(5000)
  await expect(page.locator('#panel.fsBoard[open]')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('#panel')).not.toBeVisible()
  await page.goto('/')
  await page.locator('header .shopTheme').click()
  await page.clock.fastForward(5000)
  await page.locator('[data-appearance-choice=light]').click()
  await page.clock.fastForward(5000)
  await expect(page.locator('#panel')).not.toBeVisible()
  await page.locator('#hero .rcta').click()
  await page.clock.fastForward(5000)
  await expect(page.locator('#panel')).not.toBeVisible()
  await expect(page.locator('#hero .landscape img').first()).toHaveCSS('object-fit','cover')
  await expect(page.locator('.rshop .rkicker')).toHaveCSS('color','rgb(112, 80, 29)')
})

test('comparison display is consolidated and selected samples survive reload',async ({page})=>{
  await page.goto('/?guide=tea&photos=1')
  const sample = page.locator('.bgSamplePicker select').last()
  await sample.selectOption({label:'OP1'})
  // Use the browser reload operation. Playwright Firefox page.reload()
  // after pushState issued a new navigation and appended a duplicate entry.
  await Promise.all([page.waitForEvent('load'), page.evaluate(() => location.reload())])
  await expect(sample).toHaveValue('3')
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',/\/guide\/tea\/$/)
  await page.goto('/?preview=1')
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content',/noindex/)
})

test('a paused category cannot be reopened from a bookmarked public page',async ({page})=>{
  await page.goto('/admin?studio=catalog')
  await page.locator('[data-path="categoryEnabled.0"]').uncheck()
  await page.locator('[data-act=publish]').click()
  await page.locator('#cConfirm').click()
  await expect(page.locator('#cNotice')).toContainText('Saved version')
  for (const path of ['/category/tea/','/product/ceylon-black-tea/','/guide/tea/']){
    await page.goto(path)
    await expect(page.locator('#products .product')).toHaveCount(10)
    await expect(page.locator('#panel')).not.toBeVisible()
    await expect(page.locator('#products')).not.toContainText('Ceylon Black Tea')
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content',/noindex/)
  }
})

test('product photo enlarges and Escape returns focus without changing quantity',async ({page})=>{
  await page.goto('/product/ceylon-black-tea/')
  await page.getByRole('button',{name:'Increase',exact:true}).click()
  const photo = page.getByRole('button',{name:'Enlarge photo · Ceylon Black Tea'})
  await photo.press('Enter')
  const large = page.locator('dialog.productZoom[open] img')
  await expect(large).toBeVisible()
  const original = await photo.locator('img').evaluate((el:HTMLImageElement)=>el.src)
  expect(original).toMatch(/\/media\/bimketha-2\.svg$/)
  await expect.poll(()=>large.evaluate(async (el:HTMLImageElement,src)=>{
    await el.decode()
    return el.currentSrc === src && el.naturalWidth > 0 && el.naturalHeight > 0
  },original)).toBe(true)
  await page.keyboard.press('Escape')
  await expect(photo).toBeFocused()
  await expect(page.locator('#productView .quantity span')).toHaveText('2')
})

test('saved catalog serves nested links after the static host stops',async ({page})=>{
  const fixture=await offlineFixture()
  try {
    await page.goto(fixture.origin+'/?discover=mobile')
    await expect.poll(()=>page.evaluate(async()=>!!navigator.serviceWorker.controller && !!(await caches.match('/offline-bag')))).toBe(true)
  } finally {
    await fixture.close()
  }
  await page.goto(fixture.origin+'/si/guide/tea/')
  await expect(page.locator('#offline #savedItems article').first()).toBeVisible()
  await expect.poll(()=>page.locator('#savedItems img').first().evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(0)
})
