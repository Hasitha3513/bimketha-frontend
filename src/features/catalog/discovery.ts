import { items, categories } from './defaults'
import type { Product } from './types'
import { topics, words, type GuideSettings } from '../buying-guides/model'
import { lessons } from '../buying-guides/lessons'
import { shopImage } from '../../shared/brand'

export const languages = ['en', 'si', 'ta']
export type Kind = 'product' | 'category' | 'guide' | 'home'
export type Route = {kind:Kind; id:number; lang:number}
export const productSlugs = items.map(p => p.name[0].toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/, ''))
export function href(kind: Kind, id: number, lang: number) {
  const root = lang ? '/' + languages[lang] + '/' : '/'
  if (kind === 'home' || id < 0) return root
  const slug = kind === 'product' ? productSlugs[id] : id < categories.length && topics[id]
  return root + (slug ? kind + '/' + slug + '/' : '?local=' + kind + '-' + id)
}
export function parseRoute(url: URL, fallback = 0): Route | null {
  const parts = url.pathname.split('/').filter(Boolean)
  let lang = languages.indexOf(parts[0])
  if (lang > 0) parts.shift()
  else lang = url.pathname === '/' ? ([0,1,2].includes(fallback) ? fallback : 0) : 0
  const local = url.searchParams.get('local')?.match(/^(category|product|guide)-(\d+)$/)
  if (!parts.length && local) return {kind:local[1] as Kind,id:Number(local[2]),lang}
  if (!parts.length || url.pathname === '/index.html') return {kind:'home',id:-1,lang}
  const [kind, slug] = parts
  if (parts.length !== 2 || !(kind === 'product' || kind === 'category' || kind === 'guide')) return null
  const id = (kind === 'product' ? productSlugs : topics.slice(0,categories.length) as string[]).indexOf(slug)
  return id < 0 ? null : {kind,id,lang}
}
export const defaultOrigin = 'https://bimketha-day-night.black-grass-2345.chatgpt.site'
export function metadata({kind,id,lang}:Route, products:Product[]=items, names=categories, guide?:GuideSettings) {
  const say = words(lang)
  const home = say(['Flavours of Ceylon','ලක්දිව රස අසිරිය','இலங்கையின் சுவைகள்'])
  const product = kind === 'product' ? products[id] : undefined
  const lesson = kind === 'guide' ? lessons[guide?.topic ?? topics[id] ?? 'general'] : undefined
  const heading = product ? say(product.name) : lesson ? say(lesson.title) : kind === 'category' ? say(names[id]) : home
  const description = product ? say(product.desc) + ' · ' + product.size : lesson ? (guide && say(guide.intro)) || say(lesson.choices[0].tip) :
    products.filter(p => !p.hidden && (kind === 'home' || p.cat === id)).map(p => say(p.name)).join(', ') || heading
  const image = product ? shopImage(product.img) : lesson?.photo ?? 'media/bimketha-seal.webp'
  return {heading,category:product && say(names[product.cat]),title:heading + ' · BIMKETHA',description,image:image.replace(/^media\/(bimketha-\w+)\.svg$/, 'media/$1-small.webp')}
}

const publicParams = new Set([
  'utm_source','utm_medium','utm_campaign','utm_term','utm_content',
  'gclid','fbclid','msclkid','photos','theme',
])
export function publicLanding(url:URL) {
  return [...url.searchParams.keys()].every(key => publicParams.has(key)) &&
    (!url.hash || /^#[a-z][\w-]*$/i.test(url.hash) &&
      !/^#(?:admin|account|checkout|preview|local|private|login|cart|draft)/i.test(url.hash))
}

export function navigate(open:()=>void) {
  return (event:import('react').MouseEvent) => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    open()
  }
}
