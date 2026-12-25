import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { brandName, currentLogo, displayName, logo, packs, shopImage } from '../src/shared/brand.ts'

test('previous defaults resolve to the supplied mark without replacing editor uploads', () => {
  assert.equal(displayName('BIM KETHA'), 'BIMKETHA')
  assert.equal(displayName('Team shop'), 'Team shop')
  assert.equal(currentLogo('media/0.jpeg'), logo)
  assert.equal(currentLogo('/media/0.jpeg'), logo)
  assert.equal(currentLogo('media/bimketha-mark.webp'), logo)
  assert.equal(shopImage('/media/bimketha-mark.webp'), logo)
  assert.equal(currentLogo('/bk-image/company'), '/bk-image/company')
  assert.equal(shopImage('media/0.jpeg'), logo)
  assert.equal(shopImage('media/valley.webp'), 'media/valley.webp')
  assert.equal(shopImage('blob:custom'), 'blob:custom')
  assert.equal(packs.length, 24)
  const paths = packs.map((name) => shopImage('media/' + name))
  assert.equal(new Set(paths).size, packs.length)
  for (const path of paths) {
    assert.match(path, /^media\/bimketha-\w+\.svg$/)
    assert.equal(shopImage(path), path)
  }
})

test('customer, admin, offline and installed app use the new icon set at the advertised sizes', () => {
  const manifest = JSON.parse(readFileSync('public/app.webmanifest', 'utf8'))
  assert.equal(manifest.short_name, brandName)
  for (const file of ['index.html', 'admin.html', 'offline.html']) {
    const html = readFileSync(file, 'utf8')
    assert.match(html, /rel="icon"[^>]+bimketha-icon\.png/)
    assert.match(html, /rel="apple-touch-icon"[^>]+app192\.png/)
    assert.doesNotMatch(html, /media\/0\.jpeg|BIM KETHA/)
  }
  for (const icon of [...manifest.icons, { src: '/media/bimketha-icon.png', sizes: '64x64' }]) {
    const buffer = readFileSync('public' + icon.src.split('?')[0])
    assert.equal(buffer.toString('ascii', 1, 4), 'PNG')
    assert.equal(buffer[25], 6, 'PNG must have an alpha channel')
    assert.equal(buffer.readUInt32BE(16) + 'x' + buffer.readUInt32BE(20), icon.sizes)
  }
})
