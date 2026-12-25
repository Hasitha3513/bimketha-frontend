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

test.describe('garden motion', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } })
  test('catalog entrance moves the artwork while the add button stays in place',async({page})=>{
    await page.goto('/?theme=light')
    const product=page.locator('#products .product').last()
    await product.locator('.smallbag').waitFor()
    await product.evaluate(el=>{
      el.scrollIntoView({block:'center',behavior:'instant'})
      function inspect(){
        const animations=el.getAnimations({subtree:true})
        const effects=animations.map(a=>a.effect).filter((a):a is KeyframeEffect=>a instanceof KeyframeEffect)
        if(!effects.some(a=>a.target===el)){
          requestAnimationFrame(inspect)
          return
        }
        const moves=(effect:KeyframeEffect)=>effect.getKeyframes().some(frame=>frame.translate || frame.transform)
        el.dataset.entrance=JSON.stringify({
          artwork:effects.some(a=>a.target===el.querySelector('.visual img') && moves(a)),
          movesButton:effects.some(a=>a.target?.contains(el.querySelector('.smallbag')) && moves(a)),
        })
      }
      requestAnimationFrame(inspect)
    })
    await expect(product).toHaveAttribute('data-entrance',JSON.stringify({artwork:true,movesButton:false}))
  })
  test('day and night wildlife move across the viewport without blocking shopping', async ({ page }) => {
    await page.goto('/?theme=light')
    const layer = page.locator('.wildlife')
    await expect(layer).toHaveCSS('pointer-events', 'none')
    await expect(layer).toHaveAttribute('aria-hidden', 'true')
    await expect(layer.locator('.bird:visible')).toHaveCount(3)
    await expect(layer.locator('.butterfly:visible')).toHaveCount(3)
    await expect(layer.locator('.perch')).toBeHidden()
    for (const selector of ['.bird', '.butterfly', '.bat', '.owlFace']) {
      if (selector === '.bat') await choose(page, 'dark')
      const el = layer.locator(selector).first()
      await expect(el).toBeVisible()
      await expect
        .poll(() => el.evaluate((el) => el.getAnimations().some((anim) => anim.playState === 'running')), {
          message: selector,
        })
        .toBe(true)
    }
    await expect(layer.locator('.bird:visible')).toHaveCount(0)
    await page.locator('#products .smallbag:enabled').first().scrollIntoViewIfNeeded()
    await expect(page.locator('header')).toHaveClass(/pinned/)
    await expect(layer).toHaveCSS('position', 'fixed')
    await expect(layer.locator('.perch')).toBeInViewport()
    await page.locator('#products .smallbag:enabled').first().click()
    await expect(page.locator('#count')).toHaveText('1')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect.poll(() => layer.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0)
  })
})

async function expectPlayback(page: Page, period: 'day' | 'night') {
  const audio = page.locator('#gardenSounds')
  await expect(audio).toHaveAttribute('src', '/media/garden-' + period + '.mp3')
  await expect
    .poll(() =>
      audio.evaluate((node: HTMLAudioElement) => ({
        loop: node.loop,
        playing: !node.paused && node.currentTime > 0,
        error: node.error?.message || '',
      })),
    )
    .toEqual({ loop: true, playing: true, error: '' })
  await expect(page.locator('#rsound')).toHaveAttribute('aria-pressed', 'true')
}
test('real nature audio plays, switches with the theme, stays muted after reloading and resumes at the catalog', async ({
  page,
}) => {
  await page.goto('/?theme=light')
  const button = page.locator('#rsound')
  await expect(button).toBeVisible()
  await page.locator('header .shopTheme').click()
  await page.keyboard.press('Escape')
  await expectPlayback(page, 'day')
  await choose(page, 'dark')
  await expectPlayback(page, 'night')
  await button.click()
  await expect(button).toHaveAttribute('aria-pressed', 'false')
  await page.reload()
  await choose(page, 'light')
  await expect(page.locator('#gardenSounds')).toHaveJSProperty('paused', true)
  await page.locator('#catalog').scrollIntoViewIfNeeded()
  await page.locator('#quickMute').click()
  await expectPlayback(page, 'day')
  await page.locator('#quickMute').click()
  await expect(page.locator('#gardenSounds')).toHaveJSProperty('paused', true)
})

test('audio follows the device clock at sunset and resumes after a page restore', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-25T17:59:30+05:30') })
  await page.goto('/')
  await page.locator('header .shopTheme').click()
  await page.keyboard.press('Escape')
  await expectPlayback(page, 'day')
  await page.clock.fastForward(31_000)
  await expectPlayback(page, 'night')
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  await expect(page.locator('audio')).toHaveJSProperty('paused', true)
  await page.evaluate(() => window.dispatchEvent(new Event('pageshow')))
  await expectPlayback(page, 'night')
})

test.describe('visitors to the garden', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } })
  test('birds take turns, change distance and yield to the night insects', async ({ page }) => {
    await page.goto('/?theme=light')
    const garden = page.locator('.wildlife')
    const k = garden.locator('.kingfisher')
    await expect(k).toBeAttached()
    await expect(garden.locator('.parakeet')).toHaveCount(2)
    async function at(seconds: number) {
      await garden.locator('.visitors').evaluate(
        (el, seconds) =>
          el.getAnimations({ subtree: true }).forEach((a) => {
            a.pause()
            a.currentTime = seconds * 1000
          }),
        seconds,
      )
    }
    await at(2.72)
    await expect(k).toBeInViewport()
    await expect(k).toHaveCSS('opacity', '1')
    const close = await k.boundingBox()
    await at(6.12)
    await expect(k).toBeInViewport()
    const far = await k.boundingBox()
    expect(close!.width).toBeGreaterThan(far!.width * 1.9)
    await at(13)
    await expect(k).toHaveCSS('opacity', '0')
    for (const bird of await garden.locator('.parakeet').all()) {
      await expect(bird).toBeInViewport()
      await expect(bird).toHaveCSS('opacity', '1')
    }
    await at(25.5)
    for (const selector of ['.sunbird', '.nectar']) {
      await expect(garden.locator(selector)).toBeInViewport()
      await expect(garden.locator(selector)).toHaveCSS('opacity', '1')
    }
    await at(33.9)
    for (const bird of await garden.locator('.visitor').all()) await expect(bird).toHaveCSS('opacity', '0')
    await choose(page, 'dark')
    await expect(k).toHaveCount(0)
    await expect(garden.locator('.firefly i').first()).toBeVisible()
    await at(3)
    await expect(garden.locator('.moonMoth')).toBeInViewport()
    await expect(garden.locator('.moonMoth')).toHaveCSS('opacity', '1')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(garden.locator('.visitors')).toBeHidden()
    await choose(page, 'light')
    await expect(garden.locator('.visitors')).toBeHidden()
  })

  test('the owl calls in time with the night loop and rests on mute', async ({ page }) => {
    await page.goto('/?theme=dark')
    await page.locator('header .shopTheme').click()
    await page.keyboard.press('Escape')
    await expectPlayback(page, 'night')
    const audio = page.locator('#gardenSounds')
    const perch = page.locator('.perch')
    // Mobile WebKit may stream without seeking. Observe two real calls as
    // the media clock advances, including the quiet interval between them.
    async function waitForCall(start: number, end: number) {
      await page.waitForFunction(
        ([start, end]) => {
          const player = document.querySelector<HTMLAudioElement>('#gardenSounds')!
          return (
            player.currentTime >= start &&
            player.currentTime < end &&
            !player.paused &&
            !!document.querySelector('.perch.calling')
          )
        },
        [start, end],
        { timeout: 25_000 },
      )
    }
    await waitForCall(2.45, 3.24)
    await expect(perch).not.toHaveClass(/calling/)
    await waitForCall(18.81, 19.65)
    await page.locator('#rsound').click()
    await expect(audio).toHaveJSProperty('paused', true)
    await expect(perch).not.toHaveClass(/calling/)
    await choose(page, 'light')
    await expect(perch).toHaveCount(0)
  })
})
