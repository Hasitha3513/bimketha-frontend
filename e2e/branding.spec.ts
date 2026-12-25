import { test, expect } from '@playwright/test'
import { logo, packs, shopImage } from '../src/shared/brand'

test('official seal appears on the shop, offline catalog, admin and website editor', async ({ page }) => {
  await page.goto('/?theme=light')
  for (const selector of ['header .logo img', 'footer .logo img']) {
    const seal = page.locator(selector)
    await expect(seal).toBeVisible()
    await expect(seal).toHaveAttribute('src', logo)
    await expect(seal).toHaveJSProperty('naturalWidth', 400)
  }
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
  await expect(page.locator('#header .logo img')).toBeVisible()
  await page.goto('/offline.html')
  await expect(page.locator('h1 img')).toHaveAttribute('src', logo)
  await page.goto('/admin.html')
  await expect(page.locator('.brand img')).toHaveAttribute('src', logo)
  await page.goto('/admin.html?studio=site')
  await expect(page.locator('.cmsLogo img')).toHaveAttribute('src', logo)
  await expect(page.locator('.cImage img').first()).toHaveAttribute('src', logo)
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
