import { test, expect, type Page } from '@playwright/test'
import { askBim, bimImage } from '../src/features/assistant/identity'

async function shop(page: Page, theme = 'light') {
  const offers = page.locator('#panel.fsBoard[open]')
  await page.addLocatorHandler(offers, async () => {
    await offers.locator('.dhead button').click()
  })
  await page.goto('/?theme=' + theme)
  const bot = page.locator('.bimLauncher')
  await expect(bot).toBeVisible()
  await expect(bot.locator('img')).toHaveAttribute('src', bimImage)
  await expect(bot.locator('img')).toHaveJSProperty('naturalWidth', 1024)
  return bot
}

test('BIM AI resumes after sign-in and recommends products with the existing basket actions', async ({ page }) => {
  const bot = await shop(page)
  await expect(bot).toHaveAccessibleName(askBim[0])
  await expect(bot.locator('.bim-ai-wrapper')).toHaveCSS('animation-name', 'none')
  await bot.click()
  const gate = page.locator('#memberGate')
  await expect(gate.locator('.bim-ai-img')).toBeVisible()
  await expect(bot).toBeHidden()
  await gate.getByRole('button', { name: 'Use demo account' }).click()
  const panel = page.locator('#panel')
  await expect(panel.locator('.ccBot img')).toHaveAttribute('src', bimImage)
  await expect(bot).toBeHidden()
  const query = panel.locator('#ccQuery')
  await query.fill('Tea under 2000')
  await query.press('Enter')
  await expect(panel.locator('.ccEntry').first()).toContainText(/Tea/i)
  await panel.locator('.ccEntry .ccAdd').first().click()
  await expect(page.locator('#count')).toHaveText('1')
  await panel.locator('.dhead .round').click()
  await expect(bot).toBeVisible()
  await bot.focus()
  await bot.press('Enter')
  await expect(query).toBeVisible()
})

test('BIM AI animations, translated labels and floating controls work together', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const bot = await shop(page, 'dark')
  await expect(page.locator('html')).toHaveAttribute('data-shop', 'night')
  for (const [selector, animation] of [
    ['.bim-ai-wrapper', 'bimFloat'], ['.glow-ring', 'bimSpin'], ['.bimPortrait', 'bimBreathe'],
    ['.ambient-halo', 'bimHalo'], ['.status-dot', 'bimPing'],
  ]) await expect(bot.locator(selector)).toHaveCSS('animation-name', new RegExp(animation))
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('English').click()
  await button('සිංහල').click()
  await expect(bot).toHaveAccessibleName(askBim[1])
  await button('සිංහල').click()
  await button('தமிழ்').click()
  await expect(bot).toHaveAccessibleName(askBim[2])
  await expect(bot).toHaveCount(1)
  const clear = () => bot.evaluate((el) => {
    const b = el.getBoundingClientRect()
    return b.left > innerWidth / 2 && b.right <= innerWidth && b.bottom <= innerHeight
      && Array.from(document.querySelectorAll('#offersBtn,.ccDock button,#header,.rcta,.ccAsk')).every((node) => {
        const c = node.getBoundingClientRect()
        return !c.width || getComputedStyle(node).visibility === 'hidden'
          || b.bottom <= c.top || b.top >= c.bottom || b.left >= c.right || b.right <= c.left
      })
  })
  await expect.poll(clear).toBe(true)
  await page.locator('#products .visual img').first().scrollIntoViewIfNeeded()
  await expect(page.locator('#header')).toHaveClass(/pinned/)
  await expect.poll(() => bot.evaluate((el) => el.getBoundingClientRect().width)).toBeLessThanOrEqual(72)
  const dock = page.locator('.ccDock')
  if (await dock.isVisible()) {
    await expect(dock.locator('.ccDockAsk')).toBeHidden()
    await expect.poll(() => bot.evaluate((el) =>
      el.getBoundingClientRect().top >= document.querySelector('.ccDock')!.getBoundingClientRect().top,
    )).toBe(true)
  }
  await expect.poll(clear).toBe(true)
  await bot.click()
  await expect(page.locator('#memberGate')).toBeVisible()
})

test('the website editor can hide only the floating button or disable the whole assistant', async ({ page }) => {
  const editor = '/admin.html?studio=features'
  await page.goto(editor)
  await expect(page.locator('.bimLauncher')).toHaveCount(0)
  const toggle = page.locator('[data-path="club.assistantLauncher"]')
  await expect(toggle).toBeChecked()
  await toggle.uncheck()
  const publish = async () => {
    await page.locator('[data-act=publish]').click()
    await page.locator('#cConfirm').click()
    await expect(page.locator('#cNotice')).toContainText('Saved version')
    await page.goto('/')
    await expect(page.locator('#header .logo')).toBeVisible()
    await expect(page.locator('.bimLauncher')).toHaveCount(0)
  }
  await publish()
  await expect(page.locator('.ccAsk')).toHaveCount(1)
  await page.goto(editor)
  await toggle.check()
  await page.locator('[data-path="club.assistant"]').uncheck()
  await publish()
  await expect(page.locator('.ccAsk')).toHaveCount(0)
})
