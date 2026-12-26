import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
const files = [
  'admin.html',
  'offline.html',
  ...['assets', 'media'].flatMap((d) =>
    readdirSync('dist/' + d, { recursive: true, withFileTypes: true })
      .filter((x) => x.isFile())
      .map((x) => x.parentPath.slice(5) + '/' + x.name),
  ),
].sort()
const hash = createHash('sha256')
for (const name of files) hash.update(name).update(readFileSync('dist/' + name))
const catalog = [
  '/offline.html',
  '/media/bimketha-seal.webp',
  '/media/bimketha-icon.png',
  ...Array.from(
    readFileSync('dist/offline.html', 'utf8').matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g),
    (match) => match[1],
  ),
]
const identities = Object.fromEntries(files
  .filter(file => file.startsWith('media/') || catalog.includes('/'+file))
  .map(file => ['/'+file,createHash('sha256').update(readFileSync('dist/'+file)).digest('hex').slice(0,24)]))
const build = {
  identities,
  catalog,
  version: 'bk-terminal-' + hash.digest('hex').slice(0, 18),
  paths: files.map((x) => '/' + x),
}
writeFileSync(
  'dist/bk-sw.js',
  'self.terminal = ' + JSON.stringify(build) + '\n' + readFileSync('public/bk-sw.js', 'utf8'),
)
