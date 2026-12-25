import { smallArt } from '../../shared/brand'
import { visit, remember } from '../catalog/navigation'
import { href, navigate } from '../catalog/discovery'
import { BookOpen } from 'lucide-react'
import { site, SiteModel } from '../storefront/core'
import { C, P, lang, show, dlg, t } from '../storefront/start'
import { detail } from '../catalog/details'
import { shop } from '../catalog/actions'
import { forShop, teaStyle, words } from './model'
import { lessons } from './lessons'
import { GuideReader, teaLabel } from './GuideReader'
import './guides.css'

const settings = () => forShop(C.length, site.guides, SiteModel.cat)
  .map((g, i) => SiteModel.categoryOn(i) ? g : { ...g, on: false })
const title = () => t('Buying guide', 'තෝරාගැනීමේ මඟපෙන්වීම', 'வாங்கும் வழிகாட்டி')
export function openGuide(category: number, from?: { product: number; quantity: number }, compare = false, landing?:URL) {
  const guides = settings()
  if (!guides[category]?.on) return
  visit('guide',category,!!landing,landing)
  if (compare) remember({guidePage:'grades'})
  show(title(), <GuideReader
    initial={category}
    photo={src => SiteModel.photo(src, '')}
    compare={compare}
    initialProduct={from?.product}
    guides={guides}
    categories={C}
    products={P}
    lang={lang}
    returnToItem={from && (() => detail(from.product, from.quantity))}
    viewProduct={i => detail(i, from?.product === i ? from.quantity : 1)}
    browse={shop}
  />, 'big bgPanel')
  dlg.setAttribute('aria-label', title())
  dlg.querySelector<HTMLButtonElement>('.dhead button')?.focus({ preventScroll: true })
}
export function openLinkedGuide(slug: string) {
  const category = settings().findIndex(g => g.on && g.topic === slug)
  if (category < 0) return
  const compare = new URLSearchParams(location.search).get('photos') === '1'
  const initial = new URL(location.href)
  shop(category,true)
  openGuide(category, undefined, compare, initial)
}

export function guideEntry(category: number) {
  const guides = settings()
  const all = category < 0
  const target = all ? guides.findIndex(g => g.on) : category
  if (!guides[target]?.on) return null
  const lesson = lessons[guides[target].topic]
  const local = words(lang)
  const image = SiteModel.photo(all ? 'media/valley.webp' : lesson.photo)
  const small = smallArt(image)
  const heading = all
    ? t('How to choose', 'හරි දේ තෝරමු', 'தேர்வு செய்வது எப்படி?')
    : local(lesson.title)
  return (
    <a href={href('guide',target,lang)} className="bgEntry" aria-haspopup="dialog" onClick={navigate(() => openGuide(target))}>
      <picture>
        {all && small && <source type="image/avif" srcSet={small.replace('.webp','.avif')} />}
        <img src={image} srcSet={small} decoding="async" alt="" loading="lazy" />
      </picture>
      <span className="bgEntryTitle">
        <span className="bgEyebrow"><BookOpen />{all ? t('Buying guides', 'මිලදී ගැනීමේ මඟපෙන්වීම්', 'வாங்கும் வழிகாட்டிகள்') : local(C[target])}</span>
        <span className="bgHeadline">{heading}</span>
        {!all && guides[target].topic === 'tea' && <span className="bgHint">{t(
          'What do BOPF, OP and OP1 mean?',
          'BOPF, OP, OP1 කියන්නේ මොනවාද?',
          'BOPF, OP, OP1 என்றால் என்ன?',
        )}</span>}
      </span>
      <span className="bgRead">{all ? t('Browse guides', 'මඟපෙන්වීම් බලන්න', 'வழிகாட்டிகளைப் பாருங்கள்') : t('Read guide', 'කියවන්න', 'படிக்க')}</span>
    </a>
  )
}
export function detailGuide(product: number, getQuantity: () => number) {
  const category = P[product].cat
  const guide = settings()[category]
  if (!guide?.on) return null
  return (
    <div className="bgItemGuide">
      {guide.topic === 'tea' && <span>{teaLabel(teaStyle(P[product]), lang)}</span>}
      <button type="button" onClick={() => openGuide(category, { product, quantity: getQuantity() })}>
        <BookOpen aria-hidden="true" />{words(lang)(lessons[guide.topic].title)}
      </button>
    </div>
  )
}
