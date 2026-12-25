import { href, languages, metadata, type Route } from './discovery'

export function setHead(doc: Document, route: Route, info: ReturnType<typeof metadata>, origin: string, indexable: boolean) {
  doc.title = info.title
  doc.documentElement.lang = languages[route.lang]
  doc.head.querySelectorAll('meta[name=description],meta[name=robots],meta[property^="og:"],link[rel=canonical],link[hreflang],meta[name^="twitter:"],script[data-catalog]').forEach(el => el.remove())
  function meta(name:string, content:string) {
    const el = doc.createElement('meta')
    el.setAttribute(name.startsWith('og:') ? 'property' : 'name',name)
    el.content = content
    doc.head.append(el)
  }
  meta('description',info.description)
  meta('robots',indexable ? 'index,follow' : 'noindex,follow')
  if (!indexable) return
  const url = (lang:number) => origin + href(route.kind,route.id,lang)
  meta('og:title',info.title)
  meta('og:description',info.description)
  meta('og:url',url(route.lang))
  meta('og:type','website')
  const image = new URL(info.image,origin).href
  const locale = ['en_LK','si_LK','ta_LK']
  meta('og:locale',locale[route.lang])
  for (const other of locale) if (other !== locale[route.lang]) meta('og:locale:alternate',other)
  meta('og:image',image)
  meta('twitter:card','summary')
  meta('twitter:title',info.title)
  meta('twitter:description',info.description)
  meta('twitter:image',image)
  meta('twitter:image:alt',info.heading)
  const schema = doc.createElement('script')
  schema.type = 'application/ld+json'
  schema.dataset.catalog = ''
  // Serialize only the public page identity. Prices and availability are browser-local.
  schema.textContent = JSON.stringify({
    '@context':'https://schema.org',
    '@type':{home:'WebSite',category:'CollectionPage',product:'Product',guide:'WebPage'}[route.kind],
    name:route.kind === 'home' ? 'BIMKETHA' : info.heading,
    description:info.description, image, url:url(route.lang),
    ...(route.kind === 'product'
      ? {category:info.category,brand:{'@type':'Brand',name:'BIMKETHA'}}
      : {inLanguage:languages[route.lang]}),
  }).replaceAll('<','\\u003c')
  doc.head.append(schema)
  meta('og:image:alt',info.heading)
  for (const [i,code] of [...languages,'x-default',''].entries()) {
    const link = doc.createElement('link')
    link.rel = code ? 'alternate' : 'canonical'
    if (code) link.hreflang = code
    link.href = url(!code ? route.lang : i < languages.length ? i : 0)
    doc.head.append(link)
  }
}
