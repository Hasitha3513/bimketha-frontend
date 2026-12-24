// Test fixtures run in an isolated VM with fictional sessions, clocks and inventory.
// Production bundles use native module imports and never evaluate source strings.
import ts from 'typescript'
import { readFileSync } from 'node:fs'
const aliases = {
  'storefront/app': 'storefront/start',
  'storefront/storefront': 'storefront/sections',
  'gifting/gifting': 'gifting/hamper',
}
function source(key) {
  const text = readFileSync(new URL('../src/features/' + key + '.ts', import.meta.url), 'utf8')
  return ts
    .transpileModule(text, {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
    })
    .outputText.replace(/^import .*$/gm, '')
    .replace(/^export \{.*$/gm, '')
    .replace(/^export /gm, '')
}
export function feature(path) {
  if (!/^[a-z-]+\/[a-z0-9-]+\.js$/.test(path)) throw Error('Invalid feature')
  const key = path.slice(0, -3)
  const code = source(aliases[key] || key)
  if (key !== 'explore/club') return code
  const nested = [
    'seasons/effects',
    'assistant/advisor',
    'recipes/reader',
    'passport/lookup',
    'gifting/designer',
    'rewards/rewards',
    'subscriptions/refills',
    'delivery/guide',
    'community/feed',
    'mobile/install',
  ]
    .map(source)
    .join('\n')
  return code.replace('const Club =', () => nested + '\nconst Club =')
}
