import { test as base, expect, type Page } from '@playwright/test'
const test = base.extend<{ guard: void }>({
  guard: [
    async ({ page }, use) => {
      const failures: string[] = []
      page.on('pageerror', (e) => failures.push(e.message))
      page.on('response', (r) => {
        if (r.status() >= 400 && r.url().startsWith('http://localhost:4281/')) failures.push(r.url())
      })
      await use()
      expect(failures).toEqual([])
    },
    { auto: true },
  ],
})
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const fill = async (page: Page, object: Record<string, string>) => {
  for (const [key, value] of Object.entries(object))
    await page.locator('input[name="' + key + '"]').fill(value)
}
const width = async (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    )
    .toBeLessThanOrEqual(1)
export async function store(page: Page) {
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('#products .smallbag').first()).toBeAttached()
  const offers = page.locator('#panel.fsBoard[open]')
  await page.addLocatorHandler(offers, async () => {
    await offers.locator('.dhead button').click()
  })
}
test('browse, switch languages and keep the bag after refreshing', async ({ page }) => {
  await store(page)
  await width(page)
  await button(page, 'English').click()
  await button(page, 'සිංහල').click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'si')
  await width(page)
  await button(page, 'සිංහල').click()
  await button(page, 'தமிழ்').click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'ta')
  await width(page)
  await page.locator('#products .smallbag:enabled').first().scrollIntoViewIfNeeded()
  await page.locator('#products .smallbag:enabled').first().click()
  await expect(page.locator('#count')).toHaveText('1')
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.locator('#count')).toHaveText('1')
})
test('guest checkout opens the demo sign-in gate and the order reaches administration', async ({
  page,
}) => {
  await store(page)
  await page.locator('#products .smallbag:enabled').first().scrollIntoViewIfNeeded()
  await page.locator('#products .smallbag:enabled').first().click()
  await expect(page.locator('#count')).toHaveText('1')
  await page.locator('button:has(#count)').click()
  await button(page, 'Checkout').click()
  await button(page, 'Use demo account').click()
  await fill(page, { street: 'Sample Lane, Colombo' })
  await page.locator('#pay').selectOption('bank')
  await button(page, 'Place demo order').click()
  await expect(page.locator('#cuOrders')).toContainText('Payment under review')
  await page.goto('/admin.html#orders')
  await button(page, 'Approve payment').click()
  await button(page, 'Dispatch').click()
  await expect(page.locator('article .tag').first()).toHaveText('Dispatched')
  await width(page)
})
test('all admin routes and website editor load on this viewport', async ({ page }) => {
  await page.goto('/admin.html')
  const tabs = page.locator('nav[aria-label="Business"] a')
  await expect(tabs.first()).toBeVisible()
  const count = await tabs.count()
  expect(count).toBeGreaterThanOrEqual(15)
  for (let i = 0; i < count; i++) {
    const a = tabs.nth(i),
      title = await a.innerText()
    await a.click()
    await expect(page.locator('h1').first()).toHaveText(title.trim())
    await width(page)
  }
  await page.goto('/admin.html?studio=recipes')
  await expect(page.getByRole('button', { name: /Add recipe/ })).toBeVisible()
  await width(page)
})
test('supplier to receipt and inspection', async ({ page }) => {
  await page.goto('/admin.html#warehouse')
  await fill(page, { name: 'Sample tea', contact: 'Warehouse' })
  await button(page, 'Save').click()
  await button(page, 'Purchasing').click()
  await fill(page, { grams: '2000', cost: '5000' })
  await button(page, 'Place purchase order').click()
  await button(page, 'Receiving').click()
  await fill(page, { lot: 'BK-FIELD', bin: 'B2', expiry: '2098-04-21' })
  await button(page, 'Send to inspection').click()
  await expect(page.getByRole('table')).toContainText('BK-FIELD')
  await width(page)
})
test('find a workspace, change state and retain it after reload', async ({ page }) => {
  await page.goto('/admin.html')
  await button(page, 'Find pages and records').click()
  await page.getByRole('searchbox').first().fill('UX-05-001')
  await page.getByRole('link', { name: /Agent overview UX-05-001/ }).click()
  await expect(page.getByRole('heading', { name: 'Agent overview', exact: true })).toBeVisible()
  await button(page, 'Add entry').click()
  await fill(page, { '0': 'North coast', '1': 'West region' })
  await button(page, 'Save').click()
  await page
    .getByRole('button', { name: /Move to/ })
    .first()
    .click()
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('table')).toContainText('North coast')
  await width(page)
})
test('offline register reload, keyboard scan, cash sale and local reconciliation', async ({
  page,
  context,
  browserName,
}) => {
  await page.goto('/admin.html#pos')
  await button(page, 'Open shift').click()
  await page.getByText('Offline access & devices').click()
  await button(page, 'Install offline files').click()
  await expect(page.getByText('Ready for offline use')).toBeVisible({ timeout: 30000 })
  await page.getByLabel('Scanner mode').selectOption('Training')
  const code = page.getByLabel('Scan code', { exact: true })
  await code.fill('SKU-1')
  await code.press('Enter')
  await expect(page.getByText('Practice basket updated')).toBeVisible()
  await expect(button(page, 'Hold')).toBeDisabled()
  await page.getByLabel('Scanner mode').selectOption('Cashier')
  await width(page)
  await context.setOffline(true)
  try {
    if (browserName === 'chromium') await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(page.getByText(/Offline · cash only/)).toBeVisible()
    await code.fill('SKU-1')
    await code.press('Enter')
    await page.getByLabel('Cash received').fill('10000')
    await button(page, 'Complete sale').click()
    await expect(page.locator('.receipt')).toContainText('Offline cash')
    await expect(button(page, 'Review unreversed sales')).toBeDisabled()
  } finally {
    await context.setOffline(false)
  }
  await button(page, 'Review unreversed sales').click()
  await expect(button(page, 'Reconcile receipt')).toHaveCount(0)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.locator('.receipt')).toContainText('Offline cash')
  await expect(button(page, 'Reconcile receipt')).toHaveCount(0)
})
