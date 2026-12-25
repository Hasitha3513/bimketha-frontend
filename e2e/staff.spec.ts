import {expect,test} from '@playwright/test'
test('demo staff assignment survives navigation, restricts direct links and supports suspension',async({page})=>{
  await page.goto('/admin.html')
  await page.getByText('Demo staff access',{exact:false}).click()
  await page.getByLabel('Fictional staff alias').fill('Sample cashier')
  await page.getByLabel('Staff role').selectOption('Cashier')
  await page.getByText('Assign role',{exact:true}).click()
  const selector=page.getByRole('combobox',{name:'Preview as',exact:true})
  await selector.selectOption({index:1})
  await expect(page.locator('h1')).toHaveText('Point of sale')
  await page.reload()
  await expect(page.getByRole('combobox',{name:'Cashier',exact:true})).toHaveValue('Sample cashier')
  await expect(page.locator('nav[aria-label=Business] a')).toHaveCount(1)
  await page.goto('/admin.html#finance')
  await expect(page.getByRole('alert')).toContainText('unavailable')
  await expect(page.getByText('Journal review')).toHaveCount(0)
  await page.goto('/admin?studio=site')
  await expect(page.getByRole('alert')).toContainText('Unavailable')
  await page.getByText('Change role').click()
  await selector.selectOption('')
  await page.getByText('Suspend Sample cashier').click()
  await expect(selector.locator('option').last()).toHaveJSProperty('disabled',true)
  await page.getByText('Activate Sample cashier').click()
  await expect(selector.locator('option').last()).toHaveJSProperty('disabled',false)
})

test('partial exchange estimate shows gross values without a second sale',async({page})=>{
  await page.goto('/admin.html#pos')
  await page.getByRole('button',{name:'Open shift'}).click()
  const scan=page.getByLabel('Scan code',{exact:true})
  for(const code of ['SKU-1','SKU-1']){
    await scan.fill(code)
    await scan.press('Enter')
  }
  await page.getByLabel('Cash received').fill('10000')
  await page.getByRole('button',{name:'Complete sale'}).click()
  await page.getByText('Daily sales and receipt copies').click()
  const history=page.getByRole('combobox',{name:'Receipt history'})
  await history.selectOption({index:1})
  await page.getByText('Partial exchange estimate').click()
  await page.getByLabel('Return SKU 1 · sold 2').fill('1')
  await page.getByLabel('Replacement · Ceylon Black Tea').first().fill('1')
  await expect(page.getByText(/Gross difference/)).toContainText('Refund, discounts and rewards require review')
  await page.getByText('Clear estimate').click()
  await expect(page.getByText(/Select part of the original/)).toBeVisible()
  await expect(history.locator('option')).toHaveCount(2)
})

test('eight workspace calculators use their own business rules and clear prior inputs',async({page})=>{
  const cases:[string,number[],string][]=[
    ['05-009',[600,2,5,200],'Net commission · 50 LKR'],
    ['06-014',[600,420],'Gross margin · 30 %'],
    ['06-046',[1100,600,400],'Break-even units · 6'],
    ['08-018',[1500,300,200,20],'Full cost per pack · 100 LKR'],
    ['08-030',[1475,100,25],'14 units · 50 g left'],
    ['12-009',[1200,900],'Product margin · 25 %'],
    ['12-025',[2000,800,5],'Proposed commission · 60 LKR'],
    ['12-058',[4,500,1400],'Simulated operating result · 600 LKR'],
  ]
  for(const [id,values,expected] of cases){
    await page.goto('/admin.html#records?module=UX-'+id)
    const panel=page.getByRole('region',{name:'Scenario calculator'})
    await expect(page.locator('.records')).toContainText('UX-'+id)
    const inputs=panel.getByRole('spinbutton')
    await expect(inputs.first()).toHaveValue('')
    for(const [i,n] of values.entries())await inputs.nth(i).fill(String(n))
    await expect(panel.locator('output')).toContainText(expected)
    await inputs.first().fill('-1')
    await expect(panel.locator('output')).toContainText('Check')
  }
})

test('long linked liability options fit a narrow review screen',async({page})=>{
  await page.setViewportSize({width:320,height:640})
  await page.goto('/admin.html#records?module=UX-13-021')
  await page.getByRole('button',{name:'Add entry',exact:true}).click()
  const source=page.getByLabel('Use local data')
  await source.selectOption({index:1})
  await expect(source).toBeVisible()
  await expect(page.getByText('Linked values must still match the source when reviewed.')).toBeVisible()
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
})

test('practice scans stay isolated and an assisted basket goes to Billing once',async({page})=>{
  await page.goto('/admin.html#pos')
  await page.getByRole('button',{name:'Open shift'}).click()
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  const scan=async()=>{
    await page.getByLabel('Pack SKU or batch').fill('SKU-1')
    await click('Add scan')
    await page.getByLabel('Bag count').fill('1')
  }
  await click('Training')
  await scan()
  await page.getByLabel('Practice cash').fill('10000')
  await click('Finish practice')
  await expect(page.getByText(/Practice finished/)).toBeVisible()
  await click('Self scan')
  await scan()
  await page.getByLabel('Bag count').fill('2')
  await click('Hand to cashier')
  await expect(page.getByText('Bag count must match scanned units.')).toBeVisible()
  await page.getByLabel('Bag count').fill('1')
  await click('Hand to cashier')
  await expect(page.getByText(/Handed over/)).toBeVisible()
  await click('Billing')
  await expect(page.locator('.receipt')).toHaveCount(0)
  await page.getByLabel('Cash received').fill('10000')
  await click('Complete sale')
  await expect(page.locator('.receipt')).toContainText('Ceylon Black Tea')
})

test('approved agent can switch the storefront QR between home and a product',async({page})=>{
  await page.goto('/?discover=account')
  await page.getByText('Use demo account',{exact:true}).click()
  const panel=page.locator('#partnerView')
  await page.getByText('Partner workspace',{exact:true}).click()
  await panel.locator('.line').filter({hasText:'Marketing agent'}).getByText('Apply',{exact:true}).click()
  await page.locator('#partnerName').fill('Demo partner')
  await page.getByText('Submit sample',{exact:true}).click()
  await expect(panel).toContainText('Pending')
  await page.goto('/admin.html#applications')
  await page.getByText('Verify & approve').click()
  await expect(page.locator('tbody')).toContainText('Approved')
  const show=async()=>{
    await page.goto('/?discover=account')
    await page.getByText('Partner workspace',{exact:true}).click()
    await panel.getByText('My storefront and QR').click()
  }
  await show()
  const picker=panel.getByLabel('Featured product')
  const target=panel.locator('details a').first()
  const code=panel.getByRole('img',{name:'QR',exact:true})
  const initial=await code.innerHTML()
  await picker.selectOption('0')
  await expect(target).toHaveAttribute('href',/discover=product&item=0$/)
  expect(await code.innerHTML()).not.toEqual(initial)
  await target.click()
  await expect(page.locator('#productView')).toContainText('Ceylon Black Tea')
  await show()
  await expect(picker).toHaveValue('0')
  await picker.selectOption('-1')
  await expect(target).toHaveAttribute('href',/\?ref=[^&]+$/)
  expect(await code.innerHTML()).toEqual(initial)
})
