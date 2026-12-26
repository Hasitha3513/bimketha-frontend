import { expect, test, type Page } from '@playwright/test'

// Hold only the application entry. The landing guard and real assets still run.
async function beforeStore(page: Page, path: string, check: () => Promise<void>) {
  let resume!: () => void
  const gate = new Promise<void>(resolve => { resume = resolve })
  await page.route('**/assets/start-*.js', async route => {
    await gate
    await route.continue()
  })
  try {
    await page.goto(path, { waitUntil: 'commit' })
    await page.waitForFunction(() => document.readyState !== 'loading' && !document.querySelector('template[data-landing]'))
    await check()
  } finally {
    resume()
  }
}

// A new context per route keeps the prior shop's worker out of the network gate.
for (const [path, title, target, alt] of [
  ['/category/cinnamon/', 'Cinnamon', '#filters .active', 'Cinnamon'],
  ['/product/ceylon-black-tea/', 'Ceylon Black Tea', '#productView .primary', 'Ceylon Black Tea · 100 g'],
  ['/guide/tea/', 'Find your kind of tea', '.bgReader', 'Tea'],
]) {
  test(path + ' shows its public copy and artwork before the shop bundle', async ({ page }) => {
    await beforeStore(page, path, async () => {
      await expect(page.locator('#firstPaint h1')).toHaveText(title)
      await expect(page.locator('#firstPaint p')).not.toBeEmpty()
      await expect(page.locator('#firstPaint img')).toBeVisible()
      await expect(page.locator('#firstPaint img')).toHaveAttribute('alt', alt)
      await page.locator('#firstPaint img').evaluate(el => (el as HTMLImageElement).decode())
      await expect(page.locator('#shopHeading')).toHaveCount(0)
    })
    await expect(page.locator(target)).toBeVisible()
    await expect(page.locator('#firstPaint')).toHaveCount(0)
    await expect(page.locator('h1')).toHaveCount(1)
  })
}

test('existing release history suppresses the static product introduction', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('bimketha.web.1.releases', '[]')
  })
  await beforeStore(page, '/product/ceylon-black-tea/', async () => {
    await expect(page.locator('#firstPaint')).toHaveCount(0)
  })
  await expect(page.locator('#productView .primary')).toBeVisible()
})

test('wide product introduction keeps the scene title stable above the requested pack', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  let top = 0
  await beforeStore(page, '/product/ceylon-black-tea/', async () => {
    const brand = page.locator('#firstPaint .brandLine')
    await expect(brand).toHaveText('Flavours of Ceylon')
    await expect(page.locator('h1')).toHaveText('Ceylon Black Tea')
    await page.evaluate(() => document.fonts.ready)
    const box = (await brand.boundingBox())!
    top = box.y
    expect(box.y + box.height).toBeLessThan((await page.locator('#firstPaint h1').boundingBox())!.y)
    await expect(page.locator('#firstPaint img')).toBeInViewport({ ratio: 0.99 })
  })
  await expect(page.locator('#productView .primary')).toBeVisible()
  await expect(page.locator('.brandLine')).toHaveCount(0)
  await page.keyboard.press('Escape')
  const title = page.locator('#shopHeading')
  await expect(title).toHaveText('Flavours of Ceylon')
  expect(Math.abs((await title.boundingBox())!.y - top)).toBeLessThan(4)
})

for (const lang of ['si', 'ta']) {
  test(lang + ' first hero action opens a single interactive grid during startup', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.addInitScript(() => {
      const observer = new MutationObserver(() => {
        const shop = document.querySelector<HTMLButtonElement>('#landing .rcta')
        if (shop) {
          observer.disconnect()
          shop.click()
        }
      })
      observer.observe(document, { childList: true, subtree: true })
    })
    await page.goto('/' + lang + '/')
    await expect(page.locator('#filters .active')).toBeInViewport()
    await expect(page.locator('#products .product')).toHaveCount(12)
    await page.locator('#products .smallbag').first().click()
    await expect(page.locator('#count')).toHaveText('1')
  })
}
