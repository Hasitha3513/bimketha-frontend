import { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
type Catalog = {
  brand: string
  lang: number
  items: { title: string[]; img: string; size: string; price: number }[]
}

function OfflineCatalog() {
  const [catalog, set] = useState<Catalog>(),
    [query, search] = useState('')
  useEffect(() => {
    caches
      .open('bk-offline-v1')
      .then((c) => c.match('/offline-bag'))
      .then(async (response) => {
        if (!response) return
        const data: Catalog = await response.json()
        if (!Array.isArray(data.items)) return
        document.documentElement.lang = ['en', 'si', 'ta'][data.lang] || 'en'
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
      <h1>{catalog?.brand || 'BIM KETHA'}</h1>
      <a href="/">Open shop · වෙළඳසැල · கடை</a>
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
      <main>
        {products?.map((item, i) => (
          <article key={i}>
            <img src={item.img} alt="" />
            <b>{item.title[lang] || item.title[0]}</b>
            <span>
              {item.size} · Rs. {item.price.toLocaleString('en-US')}
            </span>
          </article>
        ))}
      </main>
    </>
  )
}
createRoot(document.getElementById('offline')!).render(<OfflineCatalog />)
