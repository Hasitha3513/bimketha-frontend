import { media, prepareFiles } from '../../shared/media'
import { displayName, logo, shopImage } from '../../shared/brand'
import { useState, useEffect } from 'react'

type Catalog = {
  brand: string
  lang: number
  items: { title: string[]; img: string; size: string; price: number }[]
}

export function OfflineCatalog({ back }: { back?: () => void }) {
  const [catalog, set] = useState<Catalog>(),
    [query, search] = useState('')
  useEffect(() => {
    const query=new URLSearchParams(location.search)
    const api=location.pathname==='/catalog.html'||(location.pathname==='/offline.html' && query.has('outlet'))
    const outlet=query.get('outlet')||'hq'
    caches
      .open(api?'bk-api-shelf':'bk-offline-v1')
      .then((c) => c.match(api?'/saved-prices/'+encodeURIComponent(outlet):'/offline-bag'))
      .then(async (response) => {
        if (!response) return
        const data: Catalog = await response.json()
        if (!Array.isArray(data.items)) return
        const code = api ? query.get('locale') || 'en' : back ? document.documentElement.lang : location.pathname.split('/')[1]
        if (code === 'si' || code === 'ta' || code === 'en') data.lang = ['en','si','ta'].indexOf(code)
        document.documentElement.lang = ['en', 'si', 'ta'][data.lang] || 'en'
        if (data.items.some(item => item.img.startsWith('/bk-image/'))) {
          await prepareFiles().catch(() => {})
          for (const item of data.items)
            if (item.img.startsWith('/bk-image/')) item.img = media(item.img.slice(10)) || logo
        }
        set(data)
      })
      .catch(() => set(undefined))
  }, [])
  const lang = catalog?.lang || 0
  const products = catalog?.items.filter((p) =>
    p.title.join(' ').toLowerCase().includes(query.trim().toLowerCase()),
  )
  return (
    <>
      <h1 style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <img alt="" src={logo} style={{ width: 54, height: 54 }} />
        {displayName(catalog?.brand)}
      </h1>
      {back ? (
        <button type="button" onClick={back}>
          Open shop · වෙළඳසැල · கடை
        </button>
      ) : (
        <a href="/">Open shop · වෙළඳසැල · கடை</a>
      )}
      <p>
        {catalog
          ? [
              'Offline catalog · Last saved prices',
              'සුරැකි නාමාවලිය · අවසන් මිල ගණන්',
              'சேமித்த பட்டியல் · கடைசி விலைகள்',
            ][lang]
          : 'Open the online store first to save products.'}
      </p>
      {catalog && (
        <input
          type="search"
          aria-label="Search · සොයන්න · தேடுக"
          placeholder="Search · සොයන්න · தேடுக"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      )}
      {!products?.length && catalog && (
        <p role="status">
          {['No matching products', 'ගැළපෙන නිෂ්පාදන නැහැ', 'பொருட்கள் கிடைக்கவில்லை'][lang]}
        </p>
      )}
      <section id="savedItems">
        {products?.map((item, i) => (
          <article key={i}>
            <img src={shopImage(item.img)} alt="" />
            <b>{item.title[lang] || item.title[0]}</b>
            <span>
              {item.size} · Rs. {item.price.toLocaleString('en-US')}
            </span>
          </article>
        ))}
      </section>
    </>
  )
}

// Offline navigation cannot depend on the browser opening another document.
export function CatalogRoute() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const sync = () => setOpen(location.pathname === '/offline.html')
    function follow(e: MouseEvent) {
      if (
        navigator.onLine ||
        !(e.target instanceof Element) ||
        !e.target.closest('a[href="/offline.html"]')
      )
        return
      e.preventDefault()
      document.querySelector<HTMLDialogElement>('#panel')?.close()
      history.pushState(null, '', '/offline.html')
      sync()
    }
    window.addEventListener('popstate', sync)
    document.addEventListener('click', follow)
    return () => {
      window.removeEventListener('popstate', sync)
      document.removeEventListener('click', follow)
    }
  }, [])
  if (!open) return null
  return (
    <dialog
      className="savedCatalog"
      ref={(el) => {
        if (el && !el.open) el.showModal()
      }}
      aria-label="Offline catalog"
      onCancel={(e) => {
        e.preventDefault()
        history.back()
      }}
    >
      <OfflineCatalog back={() => history.back()} />
    </dialog>
  )
}
