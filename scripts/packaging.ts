import sharp from 'sharp'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'
import { packs, shopImage } from '../src/shared/brand.ts'

// Normalised layout for each photograph. The first two values are the reference
// viewport. Each seal is positioned by its centre, size and clockwise rotation.
type Seal = [x: number, y: number, width: number, height: number, rotation?: number]
type Layout = [width: number, height: number, ...seals: Seal[]]
const layouts: Record<string, Layout> = {
  '1': [900, 428, [548, 168, 190, 189]],
  '2': [300, 300, [154, 118, 87, 87]],
  '3': [300, 300, [149, 132, 80, 78]],
  '4': [300, 300, [176, 115, 68, 64, 20]],
  '5': [300, 300, [157, 113, 84, 84]],
  '6': [300, 300, [145, 99, 82, 83]],
  '7': [300, 300, [90, 162, 41, 40, 4], [153, 164, 41, 40, 3], [218, 166, 41, 40, 3]],
  '8': [300, 300, [150, 137, 82, 79]],
  '9': [300, 300, [156, 102, 91, 89]],
  '10': [300, 300, [155, 137, 79, 76]],
  '11': [300, 300, [155, 103, 85, 84]],
  '12': [300, 300, [160, 106, 81, 80]],
  '13': [300, 300, [147, 128, 76, 74]],
  family: [
    900,
    600,
    [192, 215, 77, 72],
    [281, 335, 69, 65],
    [436, 198, 130, 128],
    [641, 147, 91, 88],
    [772, 298, 76, 73],
  ],
  giftpack: [900, 600, [437, 310, 120, 110, 5]],
  hamper: [
    900,
    600,
    [184, 236, 73, 69, -3],
    [296, 142, 84, 87, -3],
    [457, 143, 110, 109],
    [616, 236, 80, 77],
    [747, 199, 57, 59, -9],
    [441, 474, 114, 107],
  ],
  reserve: [
    900,
    356,
    [163, 168, 73, 71],
    [299, 114, 82, 82],
    [462, 110, 105, 104],
    [630, 158, 71, 71],
    [756, 157, 53, 53, -13],
  ],
  pop0: [450, 450, [234, 143, 117, 111, 8]],
  pop1: [450, 450, [244, 161, 117, 119, 9]],
  pop2: [450, 450, [228, 192, 113, 108, 8]],
  pop3: [450, 450, [241, 147, 111, 107, 10]],
  scene0: [840, 323, [611, 122, 86, 86]],
  scene1: [840, 323, [612, 126, 75, 75]],
  scene2: [840, 323, [651, 116, 72, 66, 18]],
}

// A die-cut edge around the original crest lets the outer leaves sit on the
// package. The master and all photographs remain separate and unchanged.
const contour =
  'M499 231 A660 660 0 0 1 1094 177 Q1089 157 1119 173 L1126 192 Q1181 217 1217 246 Q1386 195 1419 456 L1411 449 A660 660 0 0 1 992 1441 Q956 1481 854 1455 Q786 1457 676 1435 L662 1423 Q505 1383 420 1286 Q359 1305 316 1306 Q324 1276 364 1236 Q323 1195 290 1133 Q216 1140 123 1099 Q165 1035 241 1028 L211 947 Q171 935 96 882 Q156 861 200 868 L198 821 Q150 808 141 775 L198 785 Q201 689 224 615 Q193 589 149 497 Q201 488 260 511 Q292 444 333 405 Q294 307 254 289 Q299 278 382 335 Q429 289 456 277 L432 169 Q466 171 499 231Z'
function render(file: string, logo: string) {
  const [w, h, ...seals] = layouts[file.split('.')[0]]
  const type = file.endsWith('.jpeg') ? 'jpeg' : 'webp'
  const image = readFileSync(resolve('public/media', file)).toString('base64')
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <clipPath id="cut"><path d="${contour}"/></clipPath>
    <g id="crest">
      <path d="${contour}" stroke="#d7b467" stroke-width="24" stroke-linejoin="round" fill="#173220"/>
      <image image-rendering="optimizeQuality" width="1600" height="1600" clip-path="url(#cut)" xlink:href="data:image/webp;base64,${logo}"/>
    </g>
  </defs>
  <image image-rendering="optimizeQuality" width="${w}" height="${h}" preserveAspectRatio="none" xlink:href="data:image/${type};base64,${image}"/>
  ${seals.map(([x, y, width, height, angle = 0]) => `<use xlink:href="#crest" transform="translate(${x} ${y}) rotate(${angle}) scale(${width / 1320} ${height / 1320}) translate(-851 -795)"/>`).join('\n')}
</svg>`
}

// Static SVG layouts for the same URLs in Vite dev, the production bundle and
// the saved catalog. No third-party media requests or client-side canvas work.
export function packaging(): Plugin {
  const paths = new Map(packs.map((file) => ['/' + shopImage('media/' + file), file]))
  const logo = () => readFileSync('public/media/bimketha-seal.webp', 'base64')
  return {
    name: 'bimketha-packaging',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const file = paths.get(req.url?.split('?')[0] || '')
        if (!file) return next()
        res.setHeader('Content-Type', 'image/svg+xml')
        res.end(render(file, logo()))
      })
    },
    writeBundle: {
      order: 'post',
      async handler(options) {
        const mark = logo()
        // librsvg cannot decode embedded WebP on every platform. Feed it PNG
        // layers for rasterization only, including the transparent official seal.
        const png = async (file:string) => 'data:image/png;base64,' +
          (await sharp(resolve('public/media', file)).png().toBuffer()).toString('base64')
        const seal = await png('bimketha-seal.webp')
        const dir = options.dir || 'dist'
        for (const [path, file] of paths) {
          const svg = render(file, mark)
          writeFileSync(resolve(dir, '.' + path), svg)
          // Keep the full, self-contained SVG for zoom and offline use.
          // Flatten the labelled layout once for small displays.
          const width = file === 'reserve.webp' ? 900 : 480
          const raster = svg.replace('data:image/webp;base64,' + mark, seal)
            .replace(/data:image\/webp;base64,[^"]+/, file.endsWith('.webp') ? await png(file) : '')
          await sharp(Buffer.from(raster), { limitInputPixels: 32_000_000 })
            .resize({ width, withoutEnlargement: true }).webp({ quality: 84 })
            .toFile(resolve(dir, '.' + path.replace('.svg', '-small.webp')))
        }
        for (const name of ['valley', 'moon', 'sprig', 'kitchen', 'bim-ai', 'cat0', 'cat1', 'cat2']) {
          await sharp('public/media/' + name + '.webp')
            .resize({ width: name === 'sprig' ? 300 : name === 'bim-ai' ? 256 : name.startsWith('cat') ? 600 : 1100, withoutEnlargement: true })
            .webp({ quality: 80 }).toFile(resolve(dir, 'media/' + name + '-small.webp'))
        }
        for (const name of ['valley','moon']) {
          await sharp('public/media/' + name + '.webp')
            .resize(1100).avif({quality:56, effort:4})
            .toFile(resolve(dir,'media/' + name + '-small.avif'))
        }
      },
    },
  }
}
