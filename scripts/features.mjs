import ts from 'typescript'
import { readFileSync, mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { Script } from 'node:vm'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// These classic scripts keep the storefront's existing handlers in a shared scope.
// Resolve the includes at build time, never by evaluating text inside the browser.
const base = fileURLToPath(new URL('../src/features/', import.meta.url))
const output = fileURLToPath(new URL('../public/runtime/', import.meta.url))
const entries = {
  shared: [
    'catalog/catalog',
    'seasons/season-calendar',
    'recipes/recipe-book',
    'explore/club-data',
    'promotions/sales',
    'storefront/site-model',
    'passport/qr',
  ],
  customer: [
    'gifting/trio',
    'home/reserve',
    'gifting/gifting',
    'promotions/flash',
    'storefront/storefront',
    'account/membership',
    'seasons/season-art',
    'explore/club',
    'account/account',
    'account/customer',
    'storefront/app',
  ],
  editor: ['website-editor/studio'],
}

export function feature(path, seen = new Set()) {
  if (!/^[a-z-]+\/[a-z0-9-]+\.js$/.test(path)) throw Error('Invalid feature ' + path)
  const typed = path.replace(/\.js$/, '.shared.ts')
  if (existsSync(resolve(base, typed))) path = typed
  if (seen.has(path)) throw Error('Repeated or circular feature ' + path)
  seen.add(path)
  const code = readFileSync(resolve(base, path), 'utf8')
  if (path.endsWith('.shared.ts')) {
    return ts.transpileModule(code, {
      fileName: path,
      compilerOptions: {
        module: ts.ModuleKind.None,
        target: ts.ScriptTarget.ES2022,
        moduleDetection: ts.ModuleDetectionKind.Legacy,
      },
    }).outputText
  }
  return code.replace(/^\/\/ @feature ([\w/.-]+)$/gm, (_, name) => feature(name, seen))
}

export function assemble() {
  const seen = new Set()
  const sources = {}
  for (const [key, parts] of Object.entries(entries)) {
    const source = parts.map((part) => feature(part + '.js', seen)).join('\n;\n')
    new Script(source, { filename: key + '.js' })
    sources[key] = source
  }
  return { sources, included: [...seen] }
}

export function prepare() {
  const { sources } = assemble()
  mkdirSync(output, { recursive: true })
  for (const [key, source] of Object.entries(sources)) {
    const dest = resolve(output, key + '.js')
    if (!existsSync(dest) || readFileSync(dest, 'utf8') !== source) writeFileSync(dest, source)
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) prepare()
