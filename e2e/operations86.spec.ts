import { test, expect, type Page } from '@playwright/test'

const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
async function desk(page: Page, tab: string) {
  await page.goto('/admin.html#operations')
  await click(page, tab)
}
test('desk tabs fit narrow screens including saved commercial drafts', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await desk(page, 'Policies')
  await page.getByRole('combobox', { name: 'Mode', exact: true }).selectOption('Threshold')
  await page.getByLabel('Threshold LKR').fill('1000')
  await page.getByLabel('Value or percentage').fill('50')
  await page.getByLabel('Sample basis').fill('1200')
  await page.getByRole('combobox', { name: 'Next', exact: true }).selectOption('Save draft')
  await click(page, 'Calculate')
  await expect(page.getByText(/Bonus 50/)).toBeVisible()
  await page.reload()
  await click(page, 'Policies')
  await expect(page.locator('summary').filter({ hasText: 'Threshold' })).toHaveCount(1)
  for (const tab of [
    'Policies',
    'Recovery',
    'Quality',
    'Campaigns',
    'Terminals',
    'Branches',
    'Reconciliation',
    'Outlet counts',
    'Approvals',
    'Insights',
    'Programs',
    'Fulfilment',
  ]) {
    await click(page, tab)
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth), { message: tab })
      .toBeLessThanOrEqual(1)
  }
})
test('approval centre follows a real checkout and clears the reviewed payment', async ({ page }) => {
  await page.goto('/product/ceylon-black-tea/')
  await page.locator('#productView .primary').click()
  await page.locator('#bagView .primary').click()
  await click(page, 'Use demo account')
  await page.locator('[name=street]').fill('Sample Street')
  await page.locator('#pay').selectOption('bank')
  await click(page, 'Place demo order')
  const id = await page.locator('#cuOrders .cuOrder strong').first().innerText()
  await desk(page, 'Approvals')
  await page.getByText('Order and workspace queues').click()
  await page.getByRole('link', { name: 'Review order ' + id }).click()
  await expect(page.locator('article').filter({ hasText: id })).toHaveCount(1)
  await click(page, 'Approve payment')
  await expect(page.locator('article .tag').first()).toHaveText('Confirmed')
  await desk(page, 'Approvals')
  await expect(page.locator('a').filter({ hasText: 'Review order ' + id })).toHaveCount(0)
})
test('local browser diagnostics expose failures and recover without discarding history', async ({ page }) => {
  await desk(page, 'Recovery')
  await page.evaluate(() => {
    const original = Storage.prototype.setItem,
      open = IDBFactory.prototype.open
    const worker = navigator.serviceWorker
    Storage.prototype.setItem = () => {
      throw new Error('probe')
    }
    IDBFactory.prototype.open = () => {
      throw new Error('probe')
    }
    if (worker)
      Object.defineProperty(worker, 'getRegistration', {
        configurable: true,
        value: () => Promise.reject(new Error('probe')),
      })
    window.addEventListener(
      'restore-probes',
      () => {
        Storage.prototype.setItem = original
        IDBFactory.prototype.open = open
        if (worker) Reflect.deleteProperty(worker, 'getRegistration')
      },
      { once: true },
    )
  })
  await click(page, 'Check this browser')
  const status = page.locator('main p[role=status]').filter({ hasText: 'Storage' })
  await expect(status).toContainText('Storage · failed')
  await expect(status).toContainText('Media · failed')
  if (await page.evaluate(() => !!navigator.serviceWorker))
    await expect(status).toContainText('Worker · failed')
  await page.evaluate(() => window.dispatchEvent(new Event('restore-probes')))
  await click(page, 'Check this browser')
  await expect(status).toContainText('Storage · verified')
  await expect(status).toContainText('Media · read verified')
  await expect(page.getByText(/Preserve original data/)).toBeVisible()
})
test('insights checks local sitemap metadata and downloads the event counts', async ({ page }) => {
  await desk(page, 'Insights')
  await click(page, 'Check sitemap metadata')
  await expect(page.getByText('99 local pages · missing metadata 0', { exact: true })).toBeVisible()
  const wait = page.waitForEvent('download')
  await click(page, 'Export CSV')
  const file = await wait
  let csv = ''
  for await (const chunk of await file.createReadStream()) csv += chunk.toString()
  expect(csv).toContain('"checkout","0"')
  expect(csv).toContain('"bag","0"')
})
