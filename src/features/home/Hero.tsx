import { smallArt } from '../../shared/brand'
import { useSyncExternalStore } from 'react'
import { isNight, subscribeTheme } from '../ambience/appearance'
import { SoundToggle } from '../ambience/Sound'
import type { Product } from '../catalog/types.ts'

export interface HeroProps {
  lang: number
  products: Product[]
  site: {
    landscape: string
    moon: string
    art: string
    title: string[]
    accent: string[]
    eyebrow: string[]
    shopText: string[]
    showArt: boolean
    plants: boolean
    audio: boolean
  }
  journey: string
  price: (i: number) => string
  photo: (src: string) => string
  open: (i: number) => void
  shop: () => void
  tour: () => void
}
const spots = [
  [1, 10.5, 14, 21],
  [10, 24.5, 16, 5],
  [0, 41, 20, 1],
  [6, 61, 17, 15],
  [2, 78.5, 12, 22],
]
const line = (
  <svg viewBox="0 0 102 14" aria-hidden="true">
    <path d="M3 7H78L86 3L99 7L86 11L78 7" />
  </svg>
)
export function Hero({ lang, site, photo, price, products, open, shop, tour, journey }: HeroProps) {
  const night = useSyncExternalStore(subscribeTheme, isNight)
  const landscape = photo(night ? site.moon : site.landscape)
  const small = smallArt(landscape)
  const builtIn = small && /^media\/(valley|moon)\.webp$/.test(landscape)
  const art = photo(site.art)
  const text = (a: string[]) => a[lang] || a[0]
  // The original still shows five packs together. When one is paused, use individual packs.
  const alternate = site.art === 'media/reserve.webp' && spots.some(([i]) => products[i]?.hidden)
  const packIds = [7, 0, 6, 10]
  const available = alternate
    ? [...new Set([...packIds, ...products.map((_, i) => i)])].filter(i => products[i] && !products[i].hidden).slice(0, 3)
    : []
  return (
    <div id="landing">
      <div className="landscape" aria-hidden="true">
        <picture>
          {builtIn && <source media="(max-width: 1100px)" type="image/avif" srcSet={small.replace('.webp','.avif')} />}
          {builtIn && <source media="(max-width: 1100px)" srcSet={small} />}
          <img className={night ? 'moonfield' : undefined} fetchPriority="high" src={landscape}
            width={1774} height={887} alt="" />
        </picture>
        <i />
      </div>
      <div className="rdawn" />
      {site.plants && (
        <div className="rstars" aria-hidden="true">
          {Array.from({ length: 21 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((23 * i + 5) % 99) + '%',
                top: 35 + ((17 * i) % 61) + '%',
                animationDelay: -i * 0.77 + 's',
                animationDuration: 7 + (i % 6) + 's',
              }}
            />
          ))}
        </div>
      )}
      <div className="rtitle">
        <div className="rkicker">
          {line}
          <span>{text(site.eyebrow)}</span>
          {line}
        </div>
        <h1 id="shopHeading">
          {text(site.title)} <em>{text(site.accent)}</em>
        </h1>
        <button className="rcta" onClick={shop}>
          {text(site.shopText)}
        </button>
      </div>
      <div className="rstill" hidden={!site.showArt}>
        {alternate ? (
          <div className="reserveAvailable">
            {available.map(id => {
              const product = products[id]
              const pack = product.custom ? -1 : packIds.indexOf(id)
              return (
                <button key={id} onClick={() => open(id)} aria-label={text(product.name) + ' · ' + price(id)}>
                  <img src={pack < 0 ? product.img : photo('media/pop' + pack + '.webp')}
                    alt="" className={pack < 0 ? 'reservePhoto' : undefined} />
                </button>
              )
            })}
          </div>
        ) : <img src={art} srcSet={smallArt(art)} {...(site.art === 'media/reserve.webp' ? {width:900,height:356} : {})} fetchPriority="high" alt="" />}
        {!alternate && site.art === 'media/reserve.webp' &&
          spots.map(([id, x, w, y]) => {
            const product = products[id]
            if (!product || product.hidden) return null
            const name = text(product.name)
            return (
              <button
                key={id}
                className="rspot"
                aria-label={name + ' · ' + price(id)}
                style={{ left: x + '%', width: w + '%', top: y + '%' }}
                onClick={() => open(id)}
              >
                <span>
                  {name}
                  <strong data-unit={id}>{price(id)}</strong>
                </span>
              </button>
            )
          })}
      </div>
      {site.plants &&
        ['rleft', 'rright'].map((side) => (
          <div key={side} className={'rplant ' + side}>
            <img src={smallArt("media/sprig.webp") || "media/sprig.webp"} fetchPriority="low" decoding="async" width={300} height={303} alt="" />
          </div>
        ))}
      <div className="rbase" />
      <div className="rfoot">
        <button className="rexplore" onClick={tour}>
          <span>
            <svg viewBox="0 0 32 18" aria-hidden="true">
              <path d="M2 9H29M22 2L29 9L22 16" />
            </svg>
          </span>
          {journey}
        </button>
        {site.audio && <SoundToggle lang={lang} />}
      </div>
    </div>
  )
}
