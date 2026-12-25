// Keep the asset saved in the editor independent of its presentation on the shop.
export const brandName = 'BIMKETHA'
export const logo = 'media/bimketha-seal.webp'
export const favicon = 'media/bimketha-icon.png'
const legacyLogo = /^\/?media\/(?:0\.jpeg|bimketha-mark\.webp)$/
export function displayName(value?: string) {
  return value && value !== 'BIM KETHA' ? value : brandName
}
export function currentLogo(value?: string) {
  return value && !legacyLogo.test(value) ? value : logo
}

// Only the built-in photo layouts are eligible. Uploaded images are always left alone.
export const packs = [
  ...Array.from({ length: 13 }, (_, i) => i + 1 + '.jpeg'),
  ...[
    'family',
    'giftpack',
    'hamper',
    'reserve',
    'pop0',
    'pop1',
    'pop2',
    'pop3',
    'scene0',
    'scene1',
    'scene2',
  ].map((name) => name + '.webp'),
]
const labelled = new Map(
  packs.map((file) => ['media/' + file, 'media/bimketha-' + file.split('.')[0] + '.svg']),
)
export function shopImage(src: string) {
  if (legacyLogo.test(src)) return logo
  return labelled.get(src) || src
}

export function smallArt(src: string) {
  if (!import.meta.env?.PROD || !/^media\/(bimketha-\w+\.svg|(valley|moon|sprig|bim-ai|cat[0-2])\.webp)$/.test(src)) return
  return src.replace(/\.\w+$/, '-small.webp')
}
