import { test, expect } from '@playwright/test'

for (const [kind, mode, basis, result] of [
  ['Tax', 'Exempt', '1000', 'Tax 0 · total 1000'],
  ['Bonus', 'Whole amount', '300000', 'Bonus 3000'],
  ['Royalty', 'Combined', '100000', 'Royalty 7000'],
]) {
  test(kind + ' preserves calculated terms, review, restore and reload', async ({ page }) => {
    page.on('dialog', (d) => d.accept())
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
    const field = (name: string) =>
      ['Policy', 'Mode', 'Next', 'Tax scope', 'Assignment'].includes(name)
        ? page.getByRole('combobox', { name, exact: true })
        : page.getByLabel(name, { exact: true })
    const desk = async () => {
      await click('Policies')
      await field('Policy').selectOption(kind)
    }
    await page.goto('/admin.html#operations')
    await desk()
    const marker = await page.evaluate(() => performance.timeOrigin)
    await field('Mode').selectOption(mode)
    await field('Configuration name').fill('Demo ' + kind)
    await field('From').fill('2025-01-01')
    await field('Through').fill('2099-12-31')
    if (kind === 'Tax') {
      await field('Tax scope').selectOption('Product')
      await field('Assignment').selectOption('0')
    }
    if (kind === 'Royalty') await field('Fixed fee LKR').fill('2000')
    await field('Value or percentage').fill('5')
    await field('Sample basis').fill(basis)
    await field('Sample refund').fill(String(+basis + 1))
    await click('Calculate')
    await expect(page.getByRole('alert')).toContainText('refund')
    await field('Sample refund').fill('0')
    for (let i = 0; i < 2; i++) {
      await click('Calculate')
      await expect(page.getByText(result, { exact: false }).first()).toBeVisible()
      await expect(field('Mode')).toHaveValue(mode)
      await expect(field('From')).toHaveValue('2025-01-01')
      await expect(field('Through')).toHaveValue('2099-12-31')
      await expect(field('Sample basis')).toHaveValue(basis)
      await expect(field('Value or percentage')).toHaveValue('5')
    }
    if (kind === 'Bonus') await expect(field('Tier 2 rate %')).toHaveValue('0.5')
    if (kind === 'Tax') await expect(field('Assignment')).toHaveValue('0')
    await field('Next').selectOption('Save draft')
    await click('Calculate')
    const draft = page.locator('summary').filter({ hasText: 'Draft · ' + mode })
    await expect(draft).toHaveCount(1)
    await click('Calculate')
    await expect(page.getByRole('alert')).toContainText('Identical')
    await expect(draft).toHaveCount(1)
    await draft.click()
    await click('Submit for review')
    await expect(page.getByRole('button', { name: 'Approve demo' })).toHaveCount(0)
    await page.getByLabel('Review as').selectOption('Reviewer')
    await field('Review reason').fill('Demo terms checked')
    await click('Approve demo')
    await expect(page.locator('summary').filter({ hasText: 'Approved · ' + mode })).toHaveCount(1)
    await click('Restore as draft')
    await expect(draft).toHaveCount(1)
    expect(await page.evaluate(() => performance.timeOrigin)).toBe(marker)
    await page.reload()
    await desk()
    await draft.click()
    await click('Edit copy')
    await expect(field('Mode')).toHaveValue(mode)
    await expect(field('Configuration name')).toHaveValue('Demo ' + kind)
    if (kind === 'Royalty') await expect(field('Fixed fee LKR')).toHaveValue('2000')
    if (kind === 'Bonus') await expect(field('Tier 3 start LKR')).toHaveValue('250000')
    if (kind === 'Tax') {
      await expect(field('Assignment')).toHaveValue('0')
      await field('Demo invoice').fill('INV-DEMO')
      await field('Invoice basis').fill('1000')
      await click('Save snapshot · Invoice INV-DEMO')
      await expect(page.locator('summary').filter({ hasText: 'INV-DEMO' })).toHaveCount(1)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
  })
}
