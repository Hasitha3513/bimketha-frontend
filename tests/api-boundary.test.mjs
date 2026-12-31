import assert from 'node:assert/strict'
import test from 'node:test'
import {apiBoundary, checkApiModules} from '../scripts/api-boundary.ts'

test('API build rejects demo bootstrap, catalog and inventory even in lazy chunks', () => {
  const guard = apiBoundary()
  assert.equal(guard.apply({}, {command:'build', mode:'api'}), true)
  assert.equal(guard.apply({}, {command:'build', mode:'production'}), false)
  for (const id of ['/app/src/main.tsx','src/features/catalog/storeData.ts',
    '/app/src/features/catalog/defaults.ts?x', String.raw`C:\app\src\features\inventory\stock.ts`]) {
    assert.throws(() => guard.generateBundle({}, {
      main:{type:'chunk',modules:{'src/api-entry.ts':{}}},
      lazy:{type:'chunk',modules:{[id]:{}}},
    }), /Demo data module/)
  }
  checkApiModules(['src/api-entry.ts','src/features/catalog/published.ts'])
})
