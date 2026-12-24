import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseMode, resolveLight } from '../src/features/ambience/clock.ts'

test('device time uses 06:00 inclusive and 18:00 exclusive, with an all-day manual override', () => {
  for (let minutes = 0; minutes < 1440; minutes++) {
    const localTime = new Date(2026, 11, 25, 0, minutes, 0)
    assert.equal(resolveLight('auto', localTime), minutes >= 360 && minutes < 1080 ? 'light' : 'dark')
    for (const mode of ['light', 'dark']) assert.equal(resolveLight(mode, localTime), mode)
  }
  for (const invalid of [null, 42, {}, 'invalid', undefined]) assert.equal(parseMode(invalid), 'auto')
})
