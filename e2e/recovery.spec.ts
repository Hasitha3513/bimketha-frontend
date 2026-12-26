import { expect, test } from '@playwright/test'

test('FAQ restore protects the active draft, then succeeds after resolving the conflict', async ({ page }) => {
  await page.goto('/admin.html#records?module=UX-15-003')
  const click = (name: string) => page.getByRole('button',{name,exact:true}).click()
  const filter = page.getByLabel('Filter by state')
  const rows = page.locator('.records tbody tr')
  async function create() {
    await click('Add entry')
    for (const [i,v] of ['Audit question?', 'Sample answer', 'Tea', '10', '8'].entries())
      await page.locator('[name="'+i+'"]').fill(v)
    await click('Save')
    await expect(rows).toHaveCount(1)
  }
  await create()
  await click('Archive')
  await create()
  await filter.selectOption('Archived')
  await click('Restore')
  await expect(page.getByRole('alert')).toContainText('identical open entry')
  await page.reload()
  await expect(rows).toHaveCount(1)
  await click('Edit')
  await page.locator('[name="0"]').fill('Other question?')
  await click('Save')
  await filter.selectOption('Archived')
  await click('Restore')
  await expect(rows).toHaveCount(0)
  await page.reload()
  await expect(rows).toHaveCount(2)
  await expect(rows.filter({hasText:'Audit question?'})).toHaveCount(1)
})

test('discounted exchange reprint reconciles historical gross and net without reposting', async ({page}) => {
  page.on('dialog', dialog => dialog.accept())
  await page.goto('/admin.html#pos')
  const click = (name: string) => page.getByRole('button',{name,exact:true}).click()
  await click('Open shift')
  const scan = async (n: number) => {
    const field = page.getByLabel('Scan code',{exact:true})
    await field.fill('SKU-'+n)
    await field.press('Enter')
    await page.getByLabel('Cash received').fill('10000')
  }
  await scan(1)
  await page.getByLabel('Discount LKR').fill('100')
  await click('Complete sale')
  await expect(page.locator('.receipt')).toContainText('Discount · Rs. -100 / Points · Rs. 0')
  await scan(2)
  await page.getByRole('combobox',{name:'Exchange receipt'}).selectOption({index:1})
  await page.getByLabel('Exchange reason').fill('Demo replacement')
  await click('Complete exchange')
  await expect(page.getByLabel('Exchange reason')).toHaveCount(0)
  await page.reload()
  const snapshot = () => page.evaluate(() => localStorage.getItem('bimketha.web.1.operations'))
  const before = await snapshot()
  await page.getByText('Daily sales and receipt copies').click()
  await page.getByRole('combobox',{name:'Receipt history'}).selectOption({index:2})
  const copy = page.locator('.receiptCopy')
  await expect(copy).toContainText('Reversal of')
  await expect(copy).toContainText('Gross · Rs. -1,250')
  await expect(copy).toContainText('Discount · +Rs. 100')
  await expect(copy).toContainText('Cash · Rs. -1,150')
  await page.evaluate(() => { window.print = () => { document.title = 'Reprint requested' } })
  await click('Reprint receipt')
  await expect(page).toHaveTitle('Reprint requested')
  await page.emulateMedia({media:'print'})
  await expect(copy).toBeVisible()
  await expect(page.locator('.receipt')).toBeHidden()
  expect(await snapshot()).toBe(before)
})

test('unpaid customer cancellation remains cancelled in orders and localized wallet after reload', async ({page}) => {
  page.on('dialog',dialog => dialog.accept('Sample change'))
  await page.goto('/product/ceylon-black-tea/')
  await page.locator('#productView .primary').click()
  await page.locator('#bagView .primary').click()
  await page.getByText('Use demo account',{exact:true}).click()
  await page.locator('[name=street]').fill('Sample Street')
  await page.locator('#pay').selectOption('bank')
  await page.getByText('Place demo order',{exact:true}).click()
  await expect(page.locator('#cuOrders')).toContainText('Payment under review')
  await page.getByText('Cancel order',{exact:true}).first().click()
  await expect(page.locator('#cuOrders')).toContainText('Cancelled')
  // Exercise read-only historical states alongside the real cancellation.
  await page.evaluate(() => {
    const key = 'bimketha.web.1.operations'
    const data = JSON.parse(localStorage.getItem(key)!)
    const orders = data.accounts.find((a: { data: { orders?: {value: unknown[]} } }) => a.data.orders?.value.length).data.orders.value
    const base = {...orders[0], cancellation: undefined, stage: 1}
    const claim = {state:'Refunded', reason:'Example', restock:true}
    const payment = {...base.payment, correction:'Reference mismatch'}
    const states = [
      {stage:4}, {stage:0}, {stage:0,payment}, {stage:0,payment:{method:'Transfer',reference:'DEMO-NEW'}},
      {}, {cancellation:{status:'Pending'}}, {cancellation:{status:'Cancelled'},claim},
      {cancellation:{status:'Declined'}}, {stage:3,claim},
    ]
    orders.push(...states.map((state,i) => ({...base,...state,id:'DEMO-STATUS-'+i})))
    localStorage.setItem(key, JSON.stringify(data))
  })
  for (const [lang,label,rejected,review,correction,confirmed,pending,declined,refund] of [
    ['','Cancelled','Payment rejected','Payment under review','Payment correction requested','Payment confirmed',
      'Cancellation under review','Cancellation declined','Refunded'],
    ['si/','අවලංගු කළා','ගෙවීම ප්‍රතික්ෂේප විය','ගෙවීම පරීක්ෂා කරමින්','ගෙවීම් විස්තර නිවැරදි කරන්න',
      'ගෙවීම තහවුරු කළා','අවලංගු කිරීම සලකා බලමින්','අවලංගු කිරීම ප්‍රතික්ෂේප විය','මුදල් ආපසු දුන්නා'],
    ['ta/','ரத்து செய்யப்பட்டது','கட்டணம் நிராகரிக்கப்பட்டது','கட்டணம் ஆய்வில்','கட்டண விவரங்களைத் திருத்தவும்',
      'கட்டணம் உறுதி செய்யப்பட்டது','ரத்து கோரிக்கை பரிசீலனையில்','ரத்து கோரிக்கை நிராகரிக்கப்பட்டது','திருப்பப்பட்டது'],
  ]) {
    await page.goto('/'+lang+'?discover=account')
    await page.locator('#panel [data-shop-click="memberTools()"]').click()
    const rows = page.locator('#panel details').first().locator('.line')
    await expect(rows.filter({hasNotText:'DEMO-STATUS-'}).locator('span').nth(1)).toHaveText(label)
    const expected = [rejected,review,correction,review,confirmed,pending+' · '+confirmed,
      label+' · '+refund,declined+' · '+confirmed,refund]
    for (const [i,value] of expected.entries())
      await expect(rows.filter({hasText:'DEMO-STATUS-'+i}).locator('span').nth(1)).toHaveText(value)
  }
})
