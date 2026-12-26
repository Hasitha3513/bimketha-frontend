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
  page.once('dialog', dialog=>dialog.accept('DEMO-HANDOVER'))
  await button(page,'Mark delivered').click()
  await expect(page.locator('article .tag').first()).toHaveText('Delivered')
  await page.goto('/?discover=account')
  await page.locator('#panel').getByText('My orders',{exact:true}).first().click()
  await expect(page.locator('#cuOrders [aria-current=step]')).toHaveText('Delivered')
  await expect(page.locator('#cuOrders')).toContainText('DEMO-HANDOVER')
  await expect(page.locator('#cuOrders .trackingSteps li')).toHaveCount(4)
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
  await fill(page, { '0': '50000', '1': '5000', '2': '52000', '3': '12' })
  await expect(page.locator('.decision output')).toContainText('On hold')
  await fill(page, { '2': '2000' })
  await expect(page.locator('.decision output')).toContainText('7,000 LKR')
  await button(page, 'Save').click()
  await page
    .getByRole('button', { name: /Move to/ })
    .first()
    .click()
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('table')).toContainText('Commission exposure · 7,000 LKR')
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
test('catalog search, product quantity, bag changes, line removal', async ({ page }) => {
  await store(page)
  await page
    .locator(
      '#header button[data-shop-click="searchBox()"]:visible, .rfind button[data-shop-click="searchBox()"]:visible',
    )
    .first()
    .click()
  const search = page.locator('#q')
  await search.fill('zzz-no-product')
  await expect(page.locator('#hits')).toContainText('No matches')
  await search.fill('tea')
  await page.locator('#hits .mini').first().click()
  await button(page, 'Increase').click()
  await expect(page.locator('.quantity span')).toHaveText('2')
  await page.locator('.detail .primary').first().click()
  await expect(page.locator('.cartrow .quantity span')).toHaveText('2')
  await width(page)
  await button(page, 'Decrease').click()
  await expect(page.locator('.cartrow .quantity span')).toHaveText('1')
  await button(page, 'Remove').click()
  await expect(page.locator('#bagView')).toContainText('Nothing here yet')
})

import { policies } from '../src/features/records/policies/index'
import modules from '../src/features/records/modules.json' with { type: 'json' }
test('each of the 310 workspace screens opens its own check, form, action link and layout', async ({
  page,
}) => {
  test.setTimeout(360000)
  await page.goto('/admin.html#records')
  let count = 0
  const groups = Object.entries(modules)
  for (const [group, rows] of groups) {
    await page.getByLabel('Workspace', { exact: true }).selectOption(group)
    const buttons = page.locator('.moduleList button')
    await expect(buttons).toHaveCount(rows.length)
    for (const [index, row] of rows.entries()) {
      await buttons.nth(index).click()
      const section = page.locator('.records > section')
      await expect(section.locator('h2').first()).toHaveText(row.title)
      await expect(section).toContainText(row.task)
      await expect(section.getByRole('link', { name: 'Open related tools' })).toHaveAttribute(
        'href',
        new RegExp('(?:#|studio=)' + row.tool + '$'),
      )
      await section.getByRole('button', { name: 'Add entry', exact: true }).click()
      await expect(section.getByRole('heading', { name: 'New entry' })).toBeVisible()
      await expect(section.getByRole('combobox', { name: 'Assign to', exact: true })).toBeVisible()
      const code =
        'UX-' +
        String(groups.findIndex(([name]) => name === group) + 5).padStart(2, '0') +
        '-' +
        String(index + 1).padStart(3, '0')
      const controls = await section.locator('form label').allTextContents()
      for (const control of policies[code].inputs)
        expect(
          controls.some((t) => t.startsWith(control.label)),
          code + ' ' + control.label,
        ).toBeTruthy()
      await width(page)
      count++
    }
  }
  expect(count).toBe(310)
})
test('trade quotation to a reviewed finance invoice', async ({ page }) => {
  await page.goto('/admin.html#quote')
  await page.getByLabel('Buyer alias').fill('Sample store')
  await page.getByLabel('Buyer consent').selectOption('Confirmed')
  await button(page, 'Prepare quote').click()
  await button(page, 'Approve quote').click()
  await expect(page.getByRole('alert')).toContainText('independent')
  await page.getByLabel('Demo operator').selectOption('Reviewer')
  await button(page, 'Approve quote').click()
  await button(page, 'Create invoice').click()
  await expect(page.getByRole('table')).toContainText('Invoiced')
  await width(page)
  await page.goto('/admin.html#finance')
  await button(page, 'Journal review').click()
  await page.getByLabel('Demo operator').selectOption('Accounts')
  await button(page, 'Approve').click()
  await button(page, 'Financial operations').click()
  await expect(page.getByRole('table').first()).toContainText('Sample store')
  await expect(page.getByRole('table').first()).toContainText('Approved')
  await width(page)
})
test('automation review, task assignment and forecast comparison', async ({ page }) => {
  await page.goto('/admin.html#automation')
  await page.getByLabel('Threshold').fill('999')
  await button(page, 'Submit rule').click()
  await expect(button(page, 'Approve')).toBeDisabled()
  await page.getByLabel('Demo operator').selectOption('Reviewer')
  await button(page, 'Approve').click()
  await page.getByLabel('Demo operator').selectOption('Manager')
  await page.getByLabel('Update', { exact: true }).first().fill('Counted')
  await button(page, 'Start task').first().click()
  await page.getByLabel('Update', { exact: true }).first().fill('Replenished')
  await button(page, 'Resolve').first().click()
  await expect(page.getByText('Resolved', { exact: true }).first()).toBeVisible()
  await width(page)
  await page.goto('/admin.html#analytics')
  await page.getByLabel('Scenario name').fill('Retail case')
  await button(page, 'Save scenario').click()
  await page.getByLabel('Compare with').selectOption({ index: 1 })
  await expect(page.getByLabel('Compare with')).toContainText('Retail case')
  await width(page)
})
test('a label, QR preview and referral poster use inventory', async ({ page }) => {
  await page.goto('/admin.html#labels')
  await page.getByLabel('Label heading').fill('Test batch')
  await page.getByLabel('Label width').selectOption('50')
  await expect(page.locator('.packLabel').first()).toContainText('Test batch')
  await expect(page.locator('.packLabel svg path').first()).toHaveAttribute('d', /^M/)
  await width(page)
  await page.goto('/admin.html#poster')
  await page.getByLabel('Headline').fill('Hill country')
  await page.getByLabel('Referral code').fill('REFERENCE')
  await expect(page.getByRole('link', { name: 'Test QR link' })).toHaveAttribute('href', /ref=REFERENCE/)
  await expect(page.locator('.tradePoster')).toContainText('Hill country')
  await width(page)
})

test('recipe shelf, live filtering, pantry checklist and shopping list', async ({ page }) => {
  await page.goto('/?discover=kitchen', { waitUntil: 'domcontentloaded' })
  const filter = page.locator('#recipeView input[type=search]')
  await filter.fill('no matching recipe xyz')
  await expect(page.locator('.recipeEmpty')).toContainText('No matches')
  await filter.fill('')
  await page.locator('.ccRecipes .ccRecipe').first().click()
  await page.locator('.ccCheck input').first().check()
  await expect(page.locator('.recipeHeading').first()).toContainText('1/')
  await expect(page.locator('.ccSteps li').first()).toBeVisible()
  await width(page)
  await page.getByRole('button', { name: /Add listed packs/ }).click()
  await expect(page.locator('.cartrow').first()).toBeVisible()
})

test('one offline export can be applied only once on a separate browser profile', async ({
  page,
  browser,
  context,
}) => {
  await page.goto('/admin.html#pos')
  await button(page, 'Open shift').click()
  const scan = page.getByLabel('Scan code', { exact: true })
  await scan.fill('SKU-1')
  await scan.press('Enter')
  await context.setOffline(true)
  try {
    await expect(page.getByText(/Offline · cash only/)).toBeVisible()
    await page.getByLabel('Cash received').fill('10000')
    await button(page, 'Complete sale').click()
    await expect(page.locator('.receipt')).toContainText('Offline cash')
  } finally {
    await context.setOffline(false)
  }
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Export receipt queue' }).click()
  const path = await (await download).path()
  const receiver = await browser.newPage()
  try {
    await receiver.goto(page.url())
    await receiver.getByText('Offline access & devices').click()
    await receiver.getByText('Receive cash sales from another browser').click()
    const file = receiver.getByLabel('Receipt file')
    await file.setInputFiles(path)
    await button(receiver, 'Post receipt file').click()
    await expect(receiver.getByText('Imported cash and stock movements')).toBeVisible()
    await file.setInputFiles(path)
    await expect(receiver.getByText(/Duplicate receipt/)).toBeVisible()
    await expect(button(receiver, 'Post receipt file')).toBeDisabled()
    await width(receiver)
  } finally {
    await receiver.close()
  }
})

test('all visual editor sections and their mobile layouts', async ({ page }) => {
  await page.goto('/admin.html?studio=site', { waitUntil: 'domcontentloaded' })
  const tabs = page.locator('#cNav button')
  await expect(tabs).toHaveCount(14)
  for (let n = 0; n < 14; n++) {
    const tab = tabs.nth(n)
    const title = (await tab.innerText()).trim()
    await tab.click()
    await expect(page.locator('#tabname')).toHaveText(title)
    await expect(page.locator('#cFields > *').first()).toBeAttached()
    await width(page)
  }
})
test('customer experience links and sign-in gates open across the shop', async ({ page }) => {
  test.setTimeout(130000)
  for (const feature of [
    'assistant',
    'designer',
    'play',
    'passport',
    'plans',
    'delivery',
    'community',
    'seasons',
    'mobile',
    'account',
    'saved',
  ]) {
    await page.goto('/?discover=' + feature, { waitUntil: 'domcontentloaded' })
    await expect(page.locator('#panel[open],#memberGate[open]').first()).toBeVisible()
    await expect(page.locator('dialog[open]').first()).not.toBeEmpty()
    await width(page)
  }
})

test('create a refill, adjust quantities and reopen the saved subscription', async ({ page }) => {
  await page.goto('/?discover=plans')
  await button(page, 'Use demo account').click()
  await page.getByRole('button', { name: /Create a refill/ }).click()
  const items = page.locator('#ccPlanItems')
  await items
    .getByRole('button', { name: /Increase/ })
    .first()
    .click()
  await expect(items.locator('output').first()).toHaveText('2')
  await page.locator('#ccDays').selectOption('14')
  await page.locator('#panel button[data-shop-click*="planSave"]').click()
  await expect(page.locator('#ccPlans')).toContainText('× 2')
  await page.reload()
  await expect(page.locator('#ccPlans')).toContainText('14 days')
  await width(page)
})

test('the customer can search a saved catalog without a connection', async ({
  page,
  context,
  browserName,
}) => {
  await page.goto('/?discover=mobile')
  await expect
    .poll(
      () =>
        page.evaluate(
          async () => !!navigator.serviceWorker.controller && !!(await caches.match('/offline-bag')),
        ),
      { timeout: 30000 },
    )
    .toBe(true)
  await context.setOffline(true)
  try {
    await page.getByRole('link', { name: 'Open offline catalog' }).click()
    await expect(page).toHaveURL(/offline\.html$/)
    await expect(page.getByRole('article').first()).toBeVisible()
    await page.getByRole('searchbox').fill('zz-no-product')
    await expect(page.locator('.savedCatalog').getByRole('status')).toHaveText('No matching products')
    await page.getByRole('searchbox').fill('pepper')
    await expect(page.locator('#savedItems')).toContainText(/pepper/i)
    if (browserName !== 'webkit') {
      await page.reload()
      await expect(page.locator('#offline #savedItems article').first()).toBeVisible()
    }
    await width(page)
  } finally {
    await context.setOffline(false)
  }
})

test('workspace close, supplier registration and follow-up survive navigation', async ({ page }) => {
  await page.goto('/admin.html#records?module=UX-09-002')
  await button(page, 'Add entry').click()
  const form = page.locator('.records form')
  for (const [field, value] of Object.entries({
    Supplier: 'Lanka demo',
    Category: 'Tea',
    'Quality score': '95',
    'Required score': '80',
  })) {
    await form.getByLabel(field).fill(value)
  }
  await button(page, 'Save').click()
  const table = page.getByRole('table')
  await table.getByRole('button', { name: /Move to/ }).click()
  await table.locator('input').first().fill('Quality review complete')
  await table.getByRole('button', { name: modules['Warehouse & procurement'][1].task, exact: true }).click()
  await table.locator('summary').filter({ hasText: 'Register supplier' }).click()
  await table.getByLabel('Contact alias').fill('Supply desk')
  await button(page, 'Register supplier').click()
  await expect(table).toContainText('SUP-')
  await button(page, 'Assign follow-up').click()
  await page.getByRole('link', { name: 'Assigned work', exact: true }).click()
  await page.getByRole('link', { name: /Supplier qualification margin/ }).click()
  await expect(page.getByRole('table')).toContainText('Lanka demo')
  await expect(button(page, 'Register supplier')).toHaveCount(0)
  await width(page)
})

test('save a delivery address and submit a gift to the sample recipient', async ({ page }) => {
  await page.goto('/?discover=addresses')
  await button(page, 'Use demo account').click()
  const panel = page.locator('#panel')
  await panel.locator('[data-shop-click="Customer.editAddress(-1)"]').click()
  await panel.locator('[name=street]').fill('44 Test Road, Colombo')
  await panel.locator('form .primary').click()
  await expect(panel).toContainText('44 Test Road')
  await page.goto('/?discover=designer')
  await panel.locator('#ghamper').click()
  await panel.locator('#gProducts .gplus').first().click()
  await panel.locator('#gNext').click()
  await panel.locator('[data-shop-click="gExample()"]').click()
  await panel.locator('#gNext').click()
  await expect(panel.locator('#gPay')).toBeVisible()
  await panel.locator('#gPay').selectOption({ index: 1 })
  await expect(panel.locator('#gBank')).toBeVisible()
  await panel.locator('#gNext').click()
  await expect(panel).toContainText('Gift order saved')
  await expect(panel).toContainText('A. Sample')
  await button(page, 'View my orders').click()
  await expect(page.locator('#cuOrders')).toContainText('Payment under review')
  await width(page)
})

test('signed-in account actions and shopping assistant run without inline scripts', async ({ page }) => {
  await page.goto('/?discover=account')
  await button(page, 'Use demo account').click()
  const panel = page.locator('#panel')
  await expect(panel).toBeVisible()
  await panel.locator('[data-shop-click*="preferences"]').first().click()
  const theme = panel.locator('[data-shop-click*="theme"]').first()
  const before = await page.locator('html').getAttribute('data-shop')
  await theme.click()
  await expect(page.locator('html')).not.toHaveAttribute('data-shop', before!)
  await page.goto('/?discover=assistant')
  await page.locator('#ccQuery').fill('Tea under 2000')
  await page.locator('#ccQuery').press('Enter')
  await expect(panel.locator('.ccEntry').first()).toBeVisible()
  await panel.locator('.ccEntry .ccAdd').first().click()
  await expect(page.locator('#count')).toHaveText('1')
  await expect(page.locator('[onclick],[onsubmit],[onchange],[oninput]')).toHaveCount(0)
  await width(page)
})

test('a finance hold survives reload, blocks review and can be corrected in place', async ({ page }) => {
  await page.goto('/admin.html#records?module=UX-13-005')
  await button(page, 'Add entry').click()
  const form = page.locator('.records form')
  for (const [name, value] of Object.entries({
    Reference: 'INV100',
    Amount: '50',
    'Invoice total': '100',
    'Receipts applied': '60',
  })) {
    await form.getByLabel(name, { exact: true }).fill(value)
  }
  await expect(form.locator('output')).toContainText('On hold')
  await button(page, 'Save').click()
  await page.reload()
  const table = page.getByRole('table')
  const next = table.getByRole('button', { name: 'Move to In review' })
  await expect(table).toContainText('On hold')
  await expect(next).toBeDisabled()
  await table.getByRole('button', { name: 'Edit', exact: true }).click()
  await form.getByLabel('Amount', { exact: true }).fill('60')
  await expect(form.locator('output')).toContainText('Ready · Open receivable · 40 LKR')
  await button(page, 'Save').click()
  await next.click()
  await expect(table).toContainText('In review')
  await expect(table.locator('tbody tr')).toHaveCount(1)
  await width(page)
})
