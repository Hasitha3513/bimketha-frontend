import { test, expect, type Page } from '@playwright/test'

async function handleOffers(page: Page) {
  const panel = page.locator('#panel.fsBoard[open]')
  await page.addLocatorHandler(panel, async () => {
    await panel.locator('.dhead button').click()
  })
}

test.beforeEach(async ({ page }) => handleOffers(page))
async function choose(page: Page, mode: 'auto' | 'light' | 'dark') {
  await page.locator('header .shopTheme').click()
  await page.locator('[data-appearance-choice=' + mode + ']').click()
  await expect(page.locator('html')).toHaveAttribute('data-appearance', mode)
}
test.describe('device clock outside Sri Lanka', () => {
  test.use({ timezoneId: 'America/New_York' })
  test('dawn and dusk change an open page, with manual persistence and a return to Auto', async ({
    page,
  }) => {
    await page.clock.install({ time: new Date('2026-07-15T09:59:35.000Z') })
    await page.goto('/')
    const root = page.locator('html')
    await expect(root).toHaveAttribute('data-appearance', 'auto')
    await expect(root).toHaveAttribute('data-shop', 'night')
    await page.clock.fastForward(26_000)
    await expect(root).toHaveAttribute('data-shop', 'day')
    await page.clock.setSystemTime(new Date('2026-07-15T21:59:55.000Z'))
    await page.clock.fastForward(61000)
    await expect(root).toHaveAttribute('data-shop', 'night')
    await choose(page, 'light')
    await page.reload()
    await expect(root).toHaveAttribute('data-shop', 'day')
    await choose(page, 'dark')
    await page.clock.setSystemTime(new Date('2026-07-16T13:03:00.000Z'))
    await page.clock.fastForward(61_000)
    await expect(root).toHaveAttribute('data-shop', 'night')
    await choose(page, 'auto')
    await expect(root).toHaveAttribute('data-shop', 'day')
    await expect(page.locator('#products .smallbag').first()).toBeAttached()
  })
})
test('theme follows other tabs, handles keyboard dismissal and leaves admin alone', async ({
  page,
  context,
}) => {
  await page.goto('/?theme=dark')
  const other = await context.newPage()
  await handleOffers(other)
  await other.goto('/')
  await expect(other.locator('html')).toHaveAttribute('data-shop', 'night')
  await choose(page, 'light')
  await expect(other.locator('html')).toHaveAttribute('data-shop', 'day')
  await other.locator('header .shopTheme').click()
  await other.keyboard.press('Escape')
  await expect(other.locator('#bkAppearanceOptions')).toHaveCount(0)
  await other.goto('/admin.html')
  await expect(other.locator('nav[aria-label=Business]')).toBeVisible()
  await expect(other.locator('html')).not.toHaveAttribute('data-shop')
  await expect(other.locator('.bkAppearance,.wildlife')).toHaveCount(0)
})
