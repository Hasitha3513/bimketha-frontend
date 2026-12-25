import { test, expect } from '@playwright/test'
import { logo, packs, shopImage } from '../src/shared/brand'

test('official seal appears on the shop, offline catalog, admin and website editor', async ({ page }) => {
  await page.goto('/?theme=light')
  for (const selector of ['header .logo img', 'footer .logo img']) {
    const seal = page.locator(selector)
    await expect(seal).toBeVisible()
    await expect(seal).toHaveAttribute('src', logo)
    await expect(seal).toHaveJSProperty('naturalWidth', 400)
    await expect(seal).toHaveCSS('border-radius', '0px')
  }
  const home = page.locator('#header a.logo')
  await expect(home).toHaveAccessibleName('BIMKETHA')
  await expect(home).toHaveAttribute('href', '/')
  await expect(home).toHaveText('')
  const mark = home.locator('img')
  await expect(mark).toHaveCSS('border-top-width', '0px')
  const initial = await mark.boundingBox()
  expect(initial!.height).toBeGreaterThan((await page.locator('#header').boundingBox())!.height)
  const alpha = await mark.evaluate((el: HTMLImageElement) => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(el, 0, 0, 100, 100)
    return [ctx.getImageData(0, 0, 1, 1).data[3], ctx.getImageData(50, 50, 1, 1).data[3]]
  })
  expect(alpha).toEqual([0, 255])
  await expect(page.locator('#hero .rstill>img')).toHaveAttribute('src', shopImage('media/reserve.webp'))
  await expect(page.locator('#products .visual img').first()).toHaveAttribute(
    'src',
    /media\/bimketha-\d+\.svg/,
  )
  const panel = page.locator('#panel.fsBoard[open]')
  await page.addLocatorHandler(panel, async () => {
    await panel.locator('.dhead button').click()
  })
  await page.locator('#products .visual img').first().scrollIntoViewIfNeeded()
  await expect(page.locator('#header')).toHaveClass(/pinned/)
  await expect(mark).toBeVisible()
  expect((await mark.boundingBox())!.height).toBeLessThan(initial!.height)
  await page.goto('/offline.html')
  await expect(page.locator('h1 img')).toHaveAttribute('src', logo)
  await page.goto('/admin.html')
  await expect(page.locator('.brand img')).toHaveAttribute('src', logo)
  await page.goto('/admin.html?studio=site')
  await expect(page.locator('.cmsLogo img')).toHaveAttribute('src', logo)
  await expect(page.locator('.cImage img').first()).toHaveAttribute('src', logo)
})

test('the dark header keeps the seal clear of menu and shopping controls', async ({ page }) => {
  await page.goto('/?theme=dark')
  await expect(page.locator('html')).toHaveAttribute('data-shop', 'night')
  const header = page.locator('#header')
  await expect(header.locator('.storeSeal img')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  for (const width of [320, 390, 947, 1081, 1440]) {
    await page.setViewportSize({ width, height: 820 })
    const overlap = await header.evaluate((node) => {
      const seal = node.querySelector('.storeSeal img')!.getBoundingClientRect()
      return Array.from(node.querySelectorAll('.burger, nav, .tools')).some((control) => {
        const rect = control.getBoundingClientRect()
        return (
          rect.width > 0 && (rect.right > innerWidth || (rect.left < seal.right && rect.right > seal.left))
        )
      })
    })
    expect(overlap, 'header overlap at ' + width + 'px').toBe(false)
  }
})

test('the animated seal shrinks on scroll and returns to its opening size', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/?theme=light')
  const image = page.locator('#header .storeSeal img')
  await expect(image).toBeVisible()
  await expect(image).not.toHaveCSS('transition-duration', '0s')
  const size = () => image.evaluate((el) => el.getBoundingClientRect().width)
  const open = await size()
  await page.evaluate(() => window.scrollTo({ top: 160, behavior: 'instant' }))
  await expect.poll(size).toBeLessThan(open * 0.8)
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await expect.poll(size).toBeCloseTo(open, 0)
})

test('all built-in package layouts contain the official seal and decode in the browser', async ({
  page,
}) => {
  await page.goto('/offline.html')
  const paths = packs.map((name) => shopImage('media/' + name))
  const counts = await page.evaluate(
    async ({ paths, logo }) => {
      const mark = await (await fetch(logo)).blob()
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(mark)
      })
      return Promise.all(
        paths.map(async (path) => {
          const im = new Image()
          im.src = path
          await im.decode()
          const svg = await (await fetch(path)).text()
          if (!im.naturalWidth || !svg.includes(data)) throw new Error(path)
          return (svg.match(/<use xlink:href="#crest"/g) || []).length
        }),
      )
    },
    { paths, logo },
  )
  expect(counts.every((count) => count > 0)).toBe(true)
  expect(counts.reduce((a, b) => a + b, 0)).toBe(39)
})
