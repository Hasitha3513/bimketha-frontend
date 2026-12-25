import {test, expect} from '@playwright/test'

const product = '/product/ceylon-black-tea/'
test.describe('production feature downloads', () => {
  test.use({serviceWorkers:'block'})
  for (const feature of ['SignIn','Checkout','Kitchen']) {
    test(feature+' recovers in place after a failed import',async ({page})=>{
      let attempts = 0
      const errors:string[] = []
      page.on('pageerror',error => errors.push(error.message))
      await page.route(new RegExp('/assets/'+feature+'-[\\w-]+\\.js'), route =>
        ++attempts === 1 ? route.fulfill({status:503}) : route.continue())
      await page.goto(feature === 'Kitchen' ? '/?discover=kitchen' : product)
      if (feature !== 'Kitchen') {
        await page.locator('#productView .primary').press('Enter')
        await page.locator('#bagView .primary').press('Enter')
        if (feature === 'Checkout') await page.getByText('Use demo account',{exact:true}).click()
      }
      const retry = page.getByRole('button',{name:'Try again',exact:true})
      await expect(retry).toBeFocused()
      await page.evaluate(()=>{ document.body.dataset.probe='original' })
      await retry.press('Enter')
      await expect(retry).toHaveCount(0)
      if (feature === 'Kitchen') await expect(page.locator('#recipeView button').first()).toBeVisible()
      else {
        if (feature === 'SignIn') await page.getByText('Use demo account',{exact:true}).click()
        await expect(page.getByText('Place demo order',{exact:true})).toHaveCount(1)
        await expect(page.locator('#count')).toHaveText('1')
      }
      await expect(page.locator('body')).toHaveAttribute('data-probe','original')
      expect(attempts).toBe(2)
      expect(errors).toEqual([])
    })
  }
})
