import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { feature } from '../scripts/features.mjs'
test('all shipped feature modules are TypeScript modules without script includes', () => {
  const files = readdirSync('src/features', { recursive: true })
  assert.deepEqual(
    files.filter((f) => /\.jsx?$/.test(f)),
    [],
  )
  const typed = files.filter((f) => /\.tsx?$/.test(f))
  assert.ok(typed.length >= 70)
  for (const f of typed)
    assert.doesNotMatch(
      readFileSync('src/features/' + f, 'utf8'),
      /\/\/ @feature |@ts-nocheck|\son(?:click|change|submit|input|pointermove|dragstart|drop)=/,
    )
  assert.throws(() => feature('../account/profiles.ts'), /Invalid feature/)
})

import { createQR } from '../src/features/passport/qr.ts'
test('the QR library produces a usable batch matrix for labels and passports', () => {
  const qr = createQR()
  qr.addData('https://example.test/?discover=passport&batch=BK-SAMPLE-001')
  qr.make()
  assert(qr.getModuleCount() >= 21)
  assert(qr.isDark(0, 0))
  assert(qr.isDark(6, 6))
})

test('local image and font paths used in the storefront exist', () => {
  const root = 'src/features/'
  const paths = new Set()
  for (const file of readdirSync(root, { recursive: true }).filter((f) => /\.(css|tsx|ts|js)$/.test(f))) {
    const text = readFileSync(root + file, 'utf8')
    for (const m of text.matchAll(/\bmedia\/[\w.-]+\.(?:woff2?|webp|png|jpe?g)\b/g)) paths.add(m[0])
  }
  assert(paths.size > 20)
  assert.deepEqual(
    [...paths].filter((path) => !existsSync('public/' + path)),
    [],
  )
})
