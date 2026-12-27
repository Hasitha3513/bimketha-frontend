// Only the ephemeral local integration fixture may invoke this smoke test.
import assert from 'node:assert/strict'
import { X509Certificate, createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { chromium, expect } from '@playwright/test'

const origin = process.env.STAGE_ORIGIN
assert.match(origin, /^https:\/\/localhost:\d+$/)
assert.match(process.env.STAGE_PROJECT, /^bimketha_fixture_[a-f0-9]{12}$/)
const cert = new X509Certificate(readFileSync(process.env.STAGE_HOME + '/cert.pem'))
const key = cert.publicKey.export({ type: 'spki', format: 'der' })
const fingerprint = createHash('sha256').update(key).digest('base64')
const browser = await chromium.launch({
  args: ['--ignore-certificate-errors-spki-list=' + fingerprint],
})
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(origin + '/?outlet=hq')
  await expect(page).toHaveURL(origin + '/catalog.html?outlet=hq')
  await expect(page.getByText('No products found')).toBeVisible()
  await page.getByRole('link', { name: 'සිංහල' }).click()
  await expect(page.getByText('නිෂ්පාදන නැත')).toBeVisible()
  await page.getByRole('link', { name: 'தமிழ்' }).click()
  await expect(page.getByText('தயாரிப்புகள் இல்லை')).toBeVisible()
  await page.route('**/api/v1/products?*', route => route.abort())
  await page.goto(origin + '/catalog.html')
  await expect(page.getByRole('alert').filter({ hasText: 'Catalog unavailable' })).toBeVisible()
  await expect(page.locator('article')).toHaveCount(0)
  assert.deepEqual(errors, [])
  console.log('Chromium passed HTTPS routing, three locales and API outage')
} finally {
  await browser.close()
}
