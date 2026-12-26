import { test } from 'node:test'
import assert from 'node:assert/strict'
import { href, parseRoute, metadata, languages } from '../src/features/catalog/discovery.ts'
import { items, categories } from '../src/features/catalog/defaults.ts'
import { directory } from '../src/features/records/directory.ts'
import { readFileSync } from 'node:fs'

test('all published locales and paths round-trip without slug collisions', () => {
  const paths = new Set()
  for (const lang of languages.keys()) {
    for (const [kind, ids] of [['home', [-1]], ['category', categories.keys()], ['guide', categories.keys()], ['product', items.keys()]]) {
      for (const id of ids) {
        const path = href(kind, id, lang)
        const route = parseRoute(new URL(path,'https://example.test'))
        assert.deepEqual(route,{kind,id,lang})
        assert.ok(metadata(route).description)
        assert.ok(!paths.has(path))
        paths.add(path)
      }
    }
  }
  assert.equal(paths.size,99)
  assert.equal(parseRoute(new URL('https://example.test/product/unpublished/')),null)
  assert.equal(href('product',12,1),'/si/?local=product-12')
})

test('customer metadata excludes hidden products without mutating the catalog', () => {
  const data = structuredClone(items)
  data[0].hidden = true
  const tea = metadata({kind:'category',lang:0,id:0},data)
  assert.ok(!tea.description.includes(data[0].name[0]))
  assert.ok(tea.description.includes(data[3].name[0]))
  assert.equal(items[0].hidden,undefined)
})

test('each workspace is documented exactly once', () => {
  const ids = [...readFileSync('docs/WORKSPACE-RULES.md','utf8').matchAll(/\[(UX-\d+-\d+)\]/g)].map(m=>m[1])
  assert.equal(new Set(ids).size,310)
  assert.deepEqual(ids.sort(),directory.map(x=>x.id).sort())
})
