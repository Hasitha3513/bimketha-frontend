import { expect, test, type Page } from '@playwright/test'

async function checkPair(page: Page) {
  const photos = page.locator('.bgSamplePhoto img')
  await expect(photos).toHaveCount(2)
  const urls = await photos.evaluateAll(nodes => nodes.map(img => img.getAttribute('src')))
  expect(new Set(urls).size).toBe(2)
  await expect.poll(() => photos.evaluateAll(nodes => nodes.every(img => (img as HTMLImageElement).naturalWidth > 0))).toBe(true)
  const root = page.locator('#panel')
  expect(await root.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
  const [left, right] = await photos.evaluateAll(nodes => nodes.map(img => img.getBoundingClientRect().top))
  expect(Math.abs(left - right)).toBeLessThan(2)
}

test('compare any two tea samples, swap duplicates and enlarge without losing selections', async ({ page }) => {
  await page.goto('/?guide=tea&photos=1&theme=light')
  await checkPair(page)
  const selects = page.locator('.bgSamplePicker select')
  const left = selects.first(), right = selects.last()
  await expect(left.locator('option')).toHaveText(['BOPF', 'BOP', 'OP', 'OP1', 'PEKOE', 'Green tea'])
  await left.selectOption({label:'OP'})
  await expect(right).toHaveValue('0')
  await right.selectOption({label:'OP1'})
  await checkPair(page)
  await page.getByRole('button', {name:'Enlarge · OP1',exact:true}).click()
  const modal = page.locator('.bgZoom[open]')
  await expect(modal).toBeVisible()
  await expect(modal.locator('img')).toHaveAttribute('alt','OP1')
  await expect(modal).toContainText('WJ Houtman')
  await page.keyboard.press('Escape')
  await expect(modal).toHaveCount(0)
  await expect(right).toHaveValue('3')
  for (let i = 0; i < 6; i++) {
    await left.selectOption(String(i))
    await checkPair(page)
    await expect(page.locator('.bgSamplePhoto img').first()).toHaveAttribute('alt', await left.locator('option').nth(i).innerText())
  }
  await expect(page.locator('.bgGrades dt img')).toHaveCount(5)
  await page.locator('.bgCredits summary').click()
  await expect(page.locator('.bgCredits .bgCredit')).toHaveCount(6)
  await page.locator('.bgModes button').first().click()
  await page.locator('.bgChoices button').last().click()
  await page.locator('.bgPeek').click()
  await expect(left).toHaveValue('5')
  await checkPair(page)
})

test('all ten categories have comparison photos with localized labels and tips', async ({ page }) => {
  await page.goto('/?theme=dark&guide=tea')
  const change = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await page.addLocatorHandler(page.locator('#panel.fsBoard[open]'), async () => { await page.locator('#panel .dhead button').click() })
  for (const [current, next, script] of [['English', 'සිංහල', /[අ-ෆ]/], ['සිංහල', 'தமிழ்', /[அ-ஹ]/]] as const) {
    await page.locator('#panel .dhead button').click()
    await change(current)
    await change(next)
    await page.locator('.bgEntry').click()
    for (let i = 0; i < 10; i++) {
      await page.locator('.bgHero select').selectOption(String(i))
      await page.locator('.bgPeek').click()
      await checkPair(page)
      await expect(page.locator('.bgSampleText p').first()).toContainText(script)
      await expect(page.locator('.bgSampleText p').last()).toContainText(script)
    }
  }
})

test('the editor adds a photo with a new grade label, can remove it and keeps the defaults', async ({page}) => {
  const editor = '/admin.html?studio=catalog'
  async function publish() {
    await page.locator('[data-act=publish]').click()
    await page.locator('#cConfirm').click()
    await expect(page.locator('#cNotice')).toContainText('Saved version')
  }
  await page.goto(editor)
  await page.locator('[data-act=addGuidePhoto]').click()
  const prefix = 'guides.0.photos.0.'
  await page.locator('[data-path="' + prefix + 'name.0"]').fill('Estate sample')
  await page.locator('[data-path="' + prefix + 'desc.0"]').fill('Check the twist on the leaf.')
  await page.locator('[data-upload="' + prefix + 'img"]').setInputFiles('public/media/compare/tea-op1.webp')
  await expect(page.locator('[data-path="' + prefix + 'img"]')).toHaveValue(/^\/bk-image\//)
  await publish()
  await page.goto('/?guide=tea&photos=1')
  await page.locator('.bgSamplePicker select').first().selectOption({label: 'Estate sample'})
  await checkPair(page)
  await expect(page.locator('.bgSampleText').first()).toContainText('Check the twist on the leaf.')
  await expect(page.locator('.bgSamplePhoto img').first()).toHaveAttribute('src', /^blob:/)
  await page.goto(editor)
  await page.locator('[data-act="removeGuidePhoto:0"]').click()
  await publish()
  await page.goto('/?guide=tea&photos=1')
  await expect(page.locator('.bgSamplePicker select').first().locator('option')).toHaveCount(6)
})
