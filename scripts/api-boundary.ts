import type { Plugin } from 'vite'

// Shared display helpers are allowed. Demo bootstrap and data providers are not.
const demoOnly = [
  'src/main.tsx',
  'src/features/catalog/defaults.ts',
  'src/features/catalog/storeData.ts',
  'src/features/inventory/stock.ts',
]

export function checkApiModules(ids: Iterable<string>) {
  for (const id of ids) {
    const path = id.split('?')[0].replaceAll('\\', '/')
    const source = demoOnly.find(name => path === name || path.endsWith('/' + name))
    if (source) throw new Error('Demo data module in API build: ' + source)
  }
}

export function apiBoundary(): Plugin {
  return {
    name: 'api-data-boundary',
    apply: (_, env) => env.command === 'build' && env.mode === 'api',
    generateBundle(_, bundle) {
      for (const file of Object.values(bundle)) {
        if (file.type === 'chunk') checkApiModules(Object.keys(file.modules))
      }
    },
  }
}
