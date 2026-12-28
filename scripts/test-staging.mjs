// Only the ephemeral local integration fixture may invoke this smoke test.
import { execFileSync } from 'node:child_process'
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
  page.setDefaultTimeout(12000)
  const directory = '/api/v1/outlets/hq/workspaces'
  const status = path => page.evaluate(async url => (await fetch(url)).status, path)
  for (const entry of ['controls', 'engagement', 'offline', 'operations', 'partners', 'pos']) {
    const response = await page.goto(origin + '/' + entry + '.html?outlet=hq')
    assert.equal(response.status(), 200, entry)
    await expect(page.locator(entry === 'offline' ? '#offline' : '#root')).toHaveText(/\S/)
  }
  await page.goto(origin + '/admin.html?outlet=hq')
  await expect(page.getByText('Store & sign-in')).toBeVisible()
  assert.equal(await status(directory), 401)
  await expect(page.getByText('New record')).toHaveCount(0)
  await page.goto(origin + '/?outlet=hq')
  await expect(page).toHaveURL(origin + '/?outlet=hq')
  await expect(page.getByText('No products found')).toBeVisible()
  await page.getByRole('link', { name: 'සිංහල' }).click()
  await expect(page.getByText('නිෂ්පාදන නැත')).toBeVisible()
  await page.getByRole('link', { name: 'தமிழ்' }).click()
  await expect(page.getByText('தயாரிப்புகள் இல்லை')).toBeVisible()
  await page.goto(origin + '/index.html?outlet=hq')
  await page.getByPlaceholder('Email', { exact: true }).fill(
    readFileSync(process.env.STAGE_HOME + '/fixture-email', 'utf8'))
  const challenge = page.waitForResponse(r => r.url() === origin + '/api/v1/auth/challenge')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  assert.equal((await challenge).status(), 202)
  const input = page.getByPlaceholder('Email code')
  await input.waitFor()
  const code = execFileSync('python3', ['deploy/staging_probe.py', '--browser-code'], { encoding: 'utf8' }).trim()
  await input.fill(code)
  await page.getByRole('button', { name: 'Verify', exact: true }).click()
  await expect(page.getByText('Sign out', { exact: true })).toBeVisible()
  assert.equal(await status('/api/v1/outlets/other/workspaces'), 403)
  const response = page.waitForResponse(r => r.url() === origin + directory)
  await page.goto(origin + '/admin/?outlet=hq#records?module=UX-06-018')
  assert.equal((await (await response).json()).length, 310)
  await expect(page.getByText('New record')).toBeVisible()
  await expect(page.getByText('Check worksheet', { exact: true })).toBeVisible()
  await page.locator('#support input[name=subject]').fill('Package verification')
  await page.locator('#support input[name=message]').fill('Local test of outlet records')
  await page.getByRole('button', { name: 'Create ticket' }).click()
  const ticket = page.locator('#support p').filter({ hasText: 'Package verification' })
  await expect(ticket).toHaveCount(1)
  await page.reload()
  await expect(ticket).toHaveCount(1)
  await page.goto(origin + '/')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByPlaceholder('Email', { exact: true })).toBeVisible()
  assert.equal(await status(directory), 401)
  console.log('Guest denial, manager login, outlet scope, directory, ticket reload and logout passed')
  await page.route('**/api/v1/products?*', route => route.abort())
  await page.goto(origin + '/catalog.html')
  await expect(page.getByRole('alert').filter({ hasText: 'Catalog unavailable' })).toBeVisible()
  await expect(page.locator('article')).toHaveCount(0)
  assert.deepEqual(errors, [])
  console.log('Chromium passed HTTPS routing, three locales and API outage')
} finally {
  await browser.close()
}
