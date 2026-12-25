import {test,expect} from '@playwright/test'
const product='/product/ceylon-black-tea/'
test.use({serviceWorkers:'block'})
test('zoom waits for original artwork and recovers from a real image failure', async ({page})=>{
  let release!: () => void
  const gate = new Promise<void>(resolve=>{release=resolve})
  let requests = 0
  await page.route('**/media/bimketha-2.svg*',async route=>{
    if (++requests === 1) {
      await gate
      return route.fulfill({status:503})
    }
    await route.continue()
  })
  await page.goto(product)
  const photo = page.locator('.productPhoto')
  await photo.press('Enter')
  const zoom = page.locator('.productZoom')
  await expect(zoom.getByRole('status')).toBeVisible()
  await expect(zoom.locator('img')).toBeHidden()
  release()
  await expect(zoom.getByRole('alert')).toBeVisible()
  await zoom.getByText('Try again').click()
  await expect(zoom.locator('img')).toBeVisible()
  expect(await zoom.locator('img').evaluate((img:HTMLImageElement) =>
    img.naturalWidth > 0 && img.naturalHeight > 0 && new URL(img.currentSrc).pathname === '/media/bimketha-2.svg')).toBe(true)
  await page.keyboard.press('Escape')
  await expect(photo).toBeFocused()
})
for (const [lang,width,height] of [['si',320,640],['ta',360,740]] as const) {
  test(lang+' buying action fits and is hittable',async ({page})=>{
    await page.setViewportSize({width,height})
    await page.goto('/'+lang+product)
    await page.locator('#units button').last().press('Enter')
    await page.evaluate(()=>document.fonts.ready)
    await expect.poll(()=>page.locator('#productView .primary').evaluate(button=>{
      const r = button.getBoundingClientRect()
      return r.y >= 0 && r.bottom <= innerHeight && r.height >= 44 &&
        [r.y+6,r.bottom-6].every(y=>button.contains(document.elementFromPoint(r.x+r.width/2,y)))
    })).toBe(true)
    await page.locator('#productView .primary').click()
    await expect(page.locator('#bagView .quantity span')).toHaveText('2')
  })
}
