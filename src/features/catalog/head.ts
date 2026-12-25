import { href, languages, metadata, type Route } from './discovery'

export function setHead(doc: Document, route: Route, info: ReturnType<typeof metadata>, origin: string, indexable: boolean) {
  doc.title = info.title
  doc.documentElement.lang = languages[route.lang]
  doc.head.querySelectorAll('meta[name=description],meta[name=robots],meta[property^="og:"],link[rel=canonical],link[hreflang]').forEach(el => el.remove())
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
  meta('og:image',new URL(info.image,origin).href)
  meta('og:image:alt',info.heading)
  for (const [i,code] of [...languages,'x-default',''].entries()) {
    const link = doc.createElement('link')
    link.rel = code ? 'alternate' : 'canonical'
    if (code) link.hreflang = code
    link.href = url(!code ? route.lang : i < languages.length ? i : 0)
    doc.head.append(link)
  }
}
