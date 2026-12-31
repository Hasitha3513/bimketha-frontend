import test from 'node:test'
import assert from 'node:assert/strict'
import {referralCode} from '../src/features/pos/referral.ts'

test('INT-37 scan one agreement ID without following the QR link',()=>{
  const code='305d88b3-01f4-4270-b434-d6f231155314'
  assert.equal(referralCode(code.toUpperCase()),code)
  assert.equal(referralCode('https://example.invalid/catalog.html?outlet=test&ref='+code+'#tea'),code)
  assert.equal(referralCode('?ref='+code+'&ref='+code),null)
  assert.equal(referralCode('?ref=unknown'),null)
  assert.equal(referralCode(''),null)
})
