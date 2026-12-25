import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { logo } from '../src/shared/brand.ts'
import { credits } from '../src/features/buying-guides/credits.ts'
import { examplesFor, references } from '../src/features/buying-guides/photos.ts'
import { guideSettings, topics } from '../src/features/buying-guides/model.ts'
import { grades } from '../src/features/buying-guides/tea.ts'

test('each built-in comparison has real files, linked credits and three languages of guidance', () => {
  const files = Object.values(references).flat().map(ref => ref.file)
  assert.equal(new Set(files).size, 24)
  assert.deepEqual(files.sort(), readdirSync('public/media/compare').sort())
  assert.deepEqual(files, credits.map(item => item.file).sort())
  for (const { file, author, license, url, licenseUrl } of credits) {
    const image = readFileSync('public/media/compare/' + file)
    assert.equal(image.toString('ascii', 8, 12), 'WEBP')
    assert.ok(author && license)
    assert.equal(new URL(url).protocol, 'https:')
    assert.equal(new URL(licenseUrl).protocol, 'https:')
  }
  for (const topic of topics.filter(topic => topic !== 'general')) {
    assert.ok(references[topic].length >= 2)
    for (const { name, desc } of references[topic]) {
      assert.equal(name.length, 3)
      assert.ok(name.every(s => s.trim()))
      assert.match(desc[0], /[a-z]/i)
      assert.match(desc[1], /[අ-ෆ]/)
      assert.match(desc[2], /[அ-ஹ]/)
    }
  }
  assert.deepEqual(references.tea.map(item => item.name[0]), [...grades.map(g => g.code), 'Green tea'])
})

test('general comparison uses distinct, visible category photos and ignores missing uploads', () => {
  const custom = { img: '/bk-image/1', name: ['Loose', 'වෙන් වෙන්ව', 'தனி'], desc: ['Check size'] }
  const guide = guideSettings(11, { photos: [custom, null, { ...custom, img: '/bk-image/missing' }] })
  const product = { cat: 11, name: ['Box'], desc: ['Count'], size: '6', img: 'box.png' }
  const products = [product, product, { ...product, img: 'blob:1' }, { ...product, img: logo },
    { ...product, img: 'other.png', cat: 10 }, { ...product, img: 'secret.png', hidden: true }]
  const list = examplesFor(guide, products, 11, 1, src => src === custom.img ? 'blob:1' : '')
  assert.deepEqual(list.map(item => item.src), ['blob:1', 'box.png'])
  assert.equal(list[0].label, custom.name[1])
  assert.equal(list[0].tip, custom.desc[0])
  assert.equal(list[1].subtitle, '6')
  assert.deepEqual(guideSettings(0).photos, [])
})
