import type { Product } from '../catalog/types'

export const topics = ['tea', 'pepper', 'cinnamon', 'honey', 'fruit', 'coconut', 'nuts', 'coffee', 'spices', 'gifts', 'general'] as const
export type Topic = typeof topics[number]
export type Copy = [string, string, string]
export type GuidePhoto = { name: Copy; desc: Copy; img: string }
export type GuideSettings = {
  photos: GuidePhoto[]
  on: boolean
  topic: Topic
  intro: Copy
  checks: Copy
}
export const teaStyles = ['black', 'BOPF', 'BOP', 'OP', 'OP1', 'PEKOE', 'green'] as const
export type TeaStyle = typeof teaStyles[number]
export type Choice = { label: Copy; tip: Copy; styles?: TeaStyle[] }
export type Lesson = { title: Copy; photo: string; choices: Choice[]; checks: Copy[] }
export const words = (lang: number) => (copy: string[]) => copy[lang]?.trim() || copy[0] || ''

function copyOf(input?: string[]): Copy {
  const read = (i: number) => typeof input?.[i] === 'string' ? input[i] : ''
  return [read(0), read(1), read(2)]
}
export function guideSettings(i: number, input?: Partial<GuideSettings>): GuideSettings {
  return {
    on: input?.on !== false,
    photos: Array.isArray(input?.photos) ? input.photos.map(item => ({
      name: copyOf(item?.name),
      desc: copyOf(item?.desc),
      img: typeof item?.img === 'string' ? item.img : '',
    })) : [],
    topic: input?.topic && topics.includes(input.topic) ? input.topic : topics[i] ?? 'general',
    intro: copyOf(input?.intro),
    checks: copyOf(input?.checks),
  }
}

// Studio categories are mapped after the local inventory categories. Keep both ID spaces distinct.
export function forShop(count: number, settings: GuideSettings[], map: (i: number) => number) {
  const guides = Array.from({ length: count }, (_, i) => guideSettings(i))
  settings.forEach((guide, i) => { if (map(i) < count) guides[map(i)] = guide })
  return guides
}

export function teaStyle(product: Product): TeaStyle | undefined {
  if (product.teaStyle !== undefined) {
    return teaStyles.find(style => style === product.teaStyle)
  }
  // Older catalogs have two named teas. Neither specifies a black tea leaf grade.
  if (product.name[0] === 'Ceylon Black Tea') return 'black'
  if (product.name[0] === 'Ceylon Green Tea') return 'green'
}

export function relevantProducts(products: Product[], category: number, choice?: Choice) {
  return products.flatMap((item, i) => {
    if (item.hidden || item.cat !== category) return []
    if (!choice?.styles) return [i]
    const style = teaStyle(item)
    return style && choice.styles.includes(style) ? [i] : []
  })
}
