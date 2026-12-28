import test from 'node:test'
import assert from 'node:assert/strict'
import {mediaErrors} from '../src/features/records/importMedia.ts'

const rows = (...paths) => paths.map((path, i) => ({line:i+2, draft:{media:[path]}}))

test('catalog preparation checks each local image once and identifies all affected lines', async () => {
  const seen = []
  const errors = await mediaErrors(rows('/media/2.jpeg','/media/a/b.png','/media/2.jpeg'), async path => {
    seen.push(path)
    return path.endsWith('.png')
  })
  assert.equal(seen.length,2)
  assert.deepEqual(errors.map(e=>e.split(':')[0]), ['Line 2','Line 4'])
})

test('invalid image paths never trigger a request and decoding errors block submission', async () => {
  const seen = []
  const errors = await mediaErrors(rows('https://example.invalid/x.png','/media/../x.png','/media/a.avif'), async path => {
    seen.push(path)
    throw Error('decode failed')
  })
  assert.deepEqual(seen,['/media/a.avif'])
  assert.equal(errors.length,3)
})

import {localCounts} from '../src/features/records/deviceInventory.ts'

test('device inventory counts known key families without reading stored values', () => {
  const keys = ['bimketha.pos.v1.hq.device.member.sale','bimketha.web.1.operations',
    'bimketha.browser.member.orders','unrelated','bimketha.pos.v10.other']
  assert.deepEqual(localCounts({length: keys.length, key:i=>keys[i]}), {tickets:1,records:2})
})
