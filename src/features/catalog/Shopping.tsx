import { smallArt } from '../../shared/brand'
import { useRef, useState } from 'react'
import { Heart, Minus, Plus, ShoppingBag, X, Tag, ZoomIn } from 'lucide-react'
import type { Product } from './types'
export type ShopView = {
  lang: number
  products: Product[]
  price: (i: number) => number
  money: (n: number) => string
  detail: (i: number) => void
}
type Entry = ShopView & { i: number }
const local =
  (lang: number) =>
  (...values: string[]) =>
    values[lang] || values[0]
function Price({
  i,
  products,
  money,
  price,
  full,
  original,
}: Entry & { full?: boolean; original?: boolean }) {
  const base = products[i].price,
    current = price(i)
  return original || base === current ? (
    <>{money(base)}</>
  ) : (
    <>
      <span className="fsPrice">
        <del>{money(base)}</del> <b>{money(current)}</b>
      </span>
      {full && <> · {money(base - current)} ↓</>}
    </>
  )
}
function ProductRow(p: Entry & { original?: boolean }) {
  const item = p.products[p.i]
  return (
    <button className="mini" onClick={() => p.detail(p.i)}>
      <img src={item.img} srcSet={smallArt(item.img)} decoding="async" alt="" />
      <div>
        {local(p.lang)(...item.name)}
        <br />
        <small>
          {item.size} · <Price {...p} />
        </small>
      </div>
    </button>
  )
}
export type SearchView = ShopView & { categories: string[][]; query: string
  stock?: number[]
  sort?: string
  inStock?: boolean
  preferences?: (sort: string, inStock: boolean) => void
}
export function Search(p: SearchView) {
  const [query, set] = useState(p.query)
  const composing = useRef(false)
  const [sort, order] = useState(p.sort || '')
  const [inStock, filter] = useState(!!p.inStock)
  function change(value: string, available: boolean) {
    order(value)
    filter(available)
    p.preferences?.(value, available)
  }
  const t = local(p.lang),
    term = query.trim().toLowerCase()
  const matches = p.products.flatMap((item, i) =>
    !item.hidden && (!inStock || (p.stock?.[i] || 0) > 0) && [...item.name, item.size, ...(p.categories[item.cat] || [])].join(' ').toLowerCase().includes(term)
      ? [i]
      : [],
  )
  if (sort === 'low' || sort === 'high')
    matches.sort((a, b) => (p.price(a) - p.price(b)) * (sort === 'low' ? 1 : -1))
  const prompt = t(
    'Search products or categories',
    'නිෂ්පාදන හෝ කාණ්ඩ සොයන්න',
    'பொருள் அல்லது வகையைத் தேடுங்கள்',
  )
  return (
    <>
      <input
        type="search"
        autoFocus
        autoComplete="off"
        id="q"
        onCompositionStart={() => { composing.current = true }}
        onCompositionEnd={() => { composing.current = false }}
        onKeyDown={event => {
          if (event.key !== 'Escape') return
          // A composing Escape must not also invoke the dialog's native cancel.
          event.preventDefault()
          if (!composing.current && !event.nativeEvent.isComposing)
            event.currentTarget.closest('dialog')?.close()
        }}
        value={query}
        placeholder={prompt}
        aria-label={prompt}
        onChange={(e) => set(e.target.value)}
      />
      <div className="ccRow">
        <select aria-label={t('Sort results','ප්‍රතිඵල පෙළගස්වන්න','முடிவுகளை வரிசைப்படுத்து')}
          value={sort} onChange={e => change(e.target.value, inStock)}>
          <option value="">{t('Catalog order','නාමාවලිය අනුව','பட்டியல் வரிசை')}</option>
          <option value="low">{t('Lowest price','අඩුම මිල','குறைந்த விலை')}</option>
          <option value="high">{t('Highest price','වැඩිම මිල','அதிக விலை')}</option>
        </select>
        {p.stock && <label className="ccRow"><input type="checkbox" checked={inStock}
          onChange={e => change(sort, e.target.checked)} />
          {t('In stock','තොග ඇති','கையிருப்பில்')}</label>}
      </div>
      <div id="hits" aria-live="polite">
        {matches.length
          ? matches.map((i) => <ProductRow key={i} i={i} {...p} />)
          : t('No matches', 'ගැළපෙන දේ හමු නොවීය', 'பொருத்தம் இல்லை')}
      </div>
    </>
  )
}
function Counter({
  n,
  change,
  lang,
  max = 99,
}: {
  n: number
  change: (delta: number) => void
  lang: number
  max?: number
}) {
  const t = local(lang)
  return (
    <div className="quantity">
      <button aria-label={t('Decrease', 'අඩු කරන්න', 'குறைக்க')} onClick={() => change(-1)}>
        <Minus />
      </button>
      <span>{n}</span>
      <button
        disabled={n >= max}
        aria-label={t('Increase', 'වැඩි කරන්න', 'கூட்டுக')}
        onClick={() => change(1)}
      >
        <Plus />
      </button>
    </div>
  )
}
export type DetailView = Entry & {
  guide?: import('react').ReactNode
  initial: number
  setUnits: (n: number) => void
  buy: (n: number, now: boolean) => void
  wish: string
  liked: boolean
  like: () => boolean
  watch?: () => void
  watching: boolean
  addLabel: string
}
export function ProductDetail(p: DetailView) {
  const zoom = useRef<HTMLDialogElement>(null)
  const [photo, setPhoto] = useState<'closed'|'loading'|'ready'|'failed'>('closed')
  const [attempt, retry] = useState(0)
  const [n, set] = useState(p.initial),
    [liked, star] = useState(p.liked)
  const item = p.products[p.i],
    t = local(p.lang)
  return (
    <div className="detail" data-item={p.i}>
      <button className="productPhoto" aria-haspopup="dialog"
        aria-label={t('Enlarge photo','ඡායාරූපය විශාල කරන්න','படத்தைப் பெரிதாக்கு') + ' · ' + t(...item.name)}
        onClick={() => { setPhoto('loading'); zoom.current?.showModal() }}>
        <img fetchPriority="high" src={item.img} srcSet={smallArt(item.img)} alt={t(...item.name)} />
        <ZoomIn aria-hidden="true" />
      </button>
      <dialog className="productZoom"
        style={photo === 'loading' && smallArt(item.img) ? {
          backgroundImage:'url("'+smallArt(item.img)+'")', backgroundSize:'contain',
          backgroundPosition:'center', backgroundRepeat:'no-repeat',
        } : undefined}
        ref={zoom} onClose={() => setPhoto('closed')} aria-label={t(...item.name)}
        onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close() }}>
        <button className="round" onClick={() => zoom.current?.close()} aria-label={t('Close photo','ඡායාරූපය වසන්න','படத்தை மூடு')}><X /></button>
        {photo === 'loading' && <p role="status">{t('Loading photo…','ඡායාරූපය පූරණය වෙමින්…','படம் ஏற்றப்படுகிறது…')}</p>}
        {photo === 'failed' && <div className="stack">
          <p role="alert">{t('Photo unavailable','ඡායාරූපය ලබා ගත නොහැක','படம் கிடைக்கவில்லை')}</p>
          <button type="button" className="filter" onClick={() => {
            retry(n => n + 1)
            setPhoto('loading')
            zoom.current?.querySelector('button')?.focus()
          }}>{t('Try again','නැවත උත්සාහ කරන්න','மீண்டும் முயல்க')}</button>
        </div>}
        {photo !== 'closed' && photo !== 'failed' && <img key={attempt}
          src={item.img + (attempt && item.img.startsWith('media/') ? '?zoom='+attempt : '')}
          style={{visibility:photo === 'ready' ? 'visible' : 'hidden'}}
          onLoad={async event => {
            const image = event.currentTarget
            try {
              await image.decode()
              if (!image.naturalWidth || !image.naturalHeight || image.currentSrc !== image.src) throw Error()
              if (image.isConnected) setPhoto('ready')
            } catch { if (image.isConnected) setPhoto('failed') }
          }}
          onError={() => setPhoto('failed')} alt={t(...item.name)} />}
      </dialog>
      <div className="stack">
        <h2>{t(...item.name)}</h2>
        <strong className="detailPrice">
          <Price {...p} full /> · {item.size}
        </strong>
        <div className="row">
          <div id="units">
            <Counter
              n={n}
              lang={p.lang}
              change={(d) => {
                const value = Math.max(1, Math.min(99, n + d))
                set(value)
                p.setUnits(value)
              }}
            />
          </div>
          <button
            aria-label={p.wish}
            aria-pressed={liked}
            className={'round heart' + p.i + (liked ? ' liked' : '')}
            onClick={() => star(p.like())}
          >
            <Heart />
          </button>
        </div>
        <button className="primary" onClick={() => p.buy(n, false)}>
          <ShoppingBag />
          {p.addLabel} <span id="line">{p.money(p.price(p.i) * n)}</span>
        </button>
        <button className="filter" onClick={() => p.buy(n, true)}>
          {t('Buy now', 'දැන් මිලදී ගන්න', 'இப்போது வாங்கவும்')}
        </button>
        <div className="detailInfo">
          <p>{t(...item.desc)}</p>
          {p.guide}
        </div>
        {p.watch && (
          <button className="filter" onClick={p.watch}>
            {p.watching
              ? t('Remove alert', 'දැනුම්දීම ඉවත් කරන්න', 'அறிவிப்பை நீக்கு')
              : t('Watch price and stock', 'මිල සහ තොග ගැන දැනගන්න', 'விலை மற்றும் இருப்பைக் கவனி')}
          </button>
        )}
        <div id="detailExtras" style={{ display: 'contents' }} />
      </div>
    </div>
  )
}
type Deal = import('../storefront/model').Deal
export type BagView = ShopView & {
  bag: Record<number, number>
  deal?: Deal
  subtotal: number
  adjust: (sku: number, delta: number) => void
  checkout: () => void
  buyLabel: string
}
export function Bag(p: BagView) {
  const t = local(p.lang),
    d = p.deal,
    lines = Object.entries(p.bag),
    money = p.money
  if (!lines.length) return <>{t('Nothing here yet', 'තවම කිසිවක් නැහැ', 'இன்னும் எதுவும் இல்லை')}</>
  return (
    <>
      {lines.map(([sku, n]) => {
        const i = Number(sku)
        return (
          <div className="cartrow" key={sku}>
            <ProductRow {...p} i={i} original={d?.better} />
            <div className="row">
              <Counter lang={p.lang} n={n} max={Infinity} change={(k) => p.adjust(i, k)} />
              <b>{money((d?.key === 'flash' ? p.price(i) : p.products[i].price) * n)}</b>
              <button aria-label={t('Remove', 'ඉවත් කරන්න', 'நீக்கு')} onClick={() => p.adjust(i, -n)}>
                <X />
              </button>
            </div>
          </div>
        )
      })}
      {!!d?.discount && (
        <div className="fsSubtotal">
          <span>{t('Original subtotal', 'මුල් එකතුව', 'அசல் மொத்தம்')}</span>
          <b>{money(p.subtotal)}</b>
        </div>
      )}
      {d?.better && (
        <small>
          {t(
            'The larger order discount replaces flash savings.',
            'වැඩි වාසියක් ලැබෙන ඇණවුම් වට්ටම තෝරා ඇත.',
            'அதிக சேமிப்புள்ள ஆர்டர் சலுகை தேர்வானது.',
          )}
        </small>
      )}
      {d?.key === 'flash' && (
        <div className="fsSummary">
          <strong>{t('Savings by product', 'භාණ්ඩ අනුව ඉතිරිය', 'பொருள் வாரியான சேமிப்பு')}</strong>
          {d.lines?.map((l) => (
            <div key={l.i}>
              <span>
                {t(...p.products[l.i].name)} × {l.qty}
              </span>
              <b>−{money(l.discount)}</b>
            </div>
          ))}
        </div>
      )}
      {d && (
        <div className="dealRow">
          <span>
            <Tag /> {d.name}
          </span>
          <strong>
            {d.discount
              ? '−' + money(d.discount)
              : t('Minimum', 'අවම මුදල', 'குறைந்தபட்சம்') + ' ' + money(d.min || 0)}
          </strong>
        </div>
      )}
      <div className="row total">
        <b>{t('Total', 'මුළු මුදල', 'மொத்தம்')}</b>
        <b>{money(p.subtotal - (d?.discount || 0))}</b>
      </div>
      <div id="deliveryGoal" />
      <button onClick={p.checkout} className="primary wide">
        {p.buyLabel}
      </button>
    </>
  )
}
