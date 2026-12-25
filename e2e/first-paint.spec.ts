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
