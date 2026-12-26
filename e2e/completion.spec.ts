import {expect,test,type Page} from '@playwright/test'

async function publish(page:Page) {
  await page.locator('[data-act=publish]').click()
  await page.locator('#cConfirm').click()
  await expect(page.locator('#cNotice')).toContainText('Saved version')
}

test('member preferences, tier and referral survive account switching without crossing owners',async ({page})=>{
  await page.goto('/?discover=account')
  const panel = page.locator('#panel')
  const wallet = async ()=>{
    await panel.getByText('Wallet, invoices & alerts').click()
    await panel.getByText('Membership & referral link').click()
  }
  await page.getByText('Use demo account',{exact:true}).click()
  await wallet()
  await expect(panel.getByRole('progressbar')).toHaveAttribute('value','0')
  const link=panel.locator('a[href*="?ref="]')
  const first=await link.getAttribute('href')
  expect(first).toContain('?ref=BK-')
  await panel.getByText('Copy referral link').click()
  await expect(panel.getByText(/Link copied|Copy the link below/)).toBeVisible()
  await panel.getByLabel('Remember future product views').uncheck()
  await page.goto('/?discover=account')
  await panel.getByText('Switch account').click()
  await page.locator('#memberGate').getByText('Google · Demo').click()
  await wallet()
  await expect(link).not.toHaveAttribute('href',first!)
  await expect(panel.getByLabel('Remember future product views')).toBeChecked()
  await page.goto('/?discover=account')
  await panel.getByText('Switch account').click()
  await page.getByText('Use demo account',{exact:true}).click()
  await wallet()
  await expect(link).toHaveAttribute('href',first!)
  await expect(panel.getByLabel('Remember future product views')).not.toBeChecked()
})

test('published passport and delivery guidance follow the selected locale',async ({page})=>{
  await page.goto('/admin?studio=features&feature=access')
  const languages=['','si/','ta/']
  const notes=['Demo only','ආදර්ශය','மாதிரி']
  for (const i of [0,1,2]){
    await page.locator('[data-act="lang:'+i+'"]').first().click()
    await page.locator('[data-path="club.deliveryNote.'+i+'"]').fill(notes[i])
  }
  await page.locator('[data-act="feature:passport"]').click()
  for (const i of [0,1,2]){
    await page.locator('[data-act="lang:'+i+'"]').first().click()
    for(const k of ['origin','storage','ingredients','note'])
      await page.locator('[data-path="club.lots.0.'+k+'.'+i+'"]').fill(notes[i]+' '+k)
  }
  await publish(page)
  for(const i of [0,1,2]){
    await page.goto('/'+languages[i]+'?discover=passport')
    for(const k of ['origin','storage','ingredients','note'])
      await expect(page.locator('#panel')).toContainText(notes[i]+' '+k)
    await page.goto('/'+languages[i])
    await page.locator('footer [data-shop-click="shopHelp()"]').click()
    await expect(page.locator('#panel')).toContainText(notes[i])
  }
})

test('previous revision restores seasonal settings only after publication',async ({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-25T05:00:00Z'))
  const editor='/admin?studio=features&feature=seasons'
  await page.goto(editor)
  const enabled=page.locator('[data-path="club.seasons"]')
  await enabled.check()
  await page.locator('[data-path="club.previewMotion"]').uncheck()
  await page.locator('[data-switch=seasonDate]').fill('2026-05-01')
  await expect(page.locator('#bkMatch')).toContainText('Vesak')
  await publish(page)
  await page.goto('/')
  await expect(page.locator('body')).toHaveAttribute('data-season','festive')
  await page.goto(editor)
  await enabled.uncheck()
  await publish(page)
  await page.goto('/admin?studio=versions')
  await page.locator('[data-act="restore:1"]').click()
  await page.locator('#cConfirm').click()
  await page.locator('[data-act="tab:features"]').first().click()
  await page.locator('[data-act="feature:seasons"]').click()
  await expect(enabled).toBeChecked()
  const guest=await page.context().newPage()
  await guest.goto('/')
  await expect(guest.locator('body')).toHaveAttribute('data-season','classic')
  await expect(guest.locator('#products .product').first()).toBeVisible()
  await publish(page)
  // The liveRevision storage handler reloads this tab. Confirm that update
  // before issuing a second navigation to verify persistence.
  await expect(guest.locator('body')).toHaveAttribute('data-season','festive')
  await guest.waitForLoadState('load')
  await guest.reload()
  await expect(guest.locator('body')).toHaveAttribute('data-season','festive')
})

test('opted-in shopper manages local messages and a personal voucher reaches checkout',async ({page})=>{
  const inbox=async()=>{
    await page.goto('/?discover=account')
    await page.getByText('Inbox, help & learning').click()
  }
  await page.goto('/?discover=account')
  await page.locator('.mEnter').click()
  await page.getByText('Inbox, help & learning').click()
  await page.getByLabel('Receive shop updates here').check()
  await page.goto('/admin.html#engagement')
  await page.getByText('Campaigns',{exact:true}).click()
  await page.getByLabel('Message for local inboxes').fill('Demo notice')
  await page.getByText('Publish to demo inboxes').click()
  await expect(page.getByText('1 recipients',{exact:false})).toBeVisible()
  await page.goto('/admin.html#customers')
  const form=page.locator('form').filter({hasText:'Personal offer ·'})
  await form.locator('[name=code]').fill('DEMO-85')
  await form.locator('[name=offer]').fill('Tea invitation')
  await form.locator('[name=amount]').fill('250')
  await form.getByText('Issue stored-value voucher').click()
  await expect(form.getByRole('status')).toContainText('Saved')
  await inbox()
  await page.getByText('Mark read',{exact:true}).click()
  await expect(page.getByText('Mark unread')).toBeVisible()
  await page.getByText('Archive',{exact:true}).click()
  await inbox()
  await expect(page.getByText('No messages')).toBeVisible()
  await page.getByText('Archived messages').click()
  await expect(page.getByText('Demo notice')).toBeVisible()
  await page.getByText('Restore',{exact:true}).click()
  await page.getByText('Inbox',{exact:true}).click()
  await expect(page.getByText('Mark read')).toBeVisible()
  await page.goto('/product/ceylon-black-tea/')
  await page.locator('#productView .primary').click()
  await page.locator('#bagView .primary').click()
  const total=async()=>Number((await page.locator('#checkoutView .total').innerText()).replace(/[^0-9]/g,''))
  const before=await total()
  await page.getByRole('combobox',{name:/Demo gift card/}).selectOption('DEMO-85')
  expect(await total()).toBe(before-250)
})
