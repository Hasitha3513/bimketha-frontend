// Only immutable shipped catalog data enters the public build.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs'
import { JSDOM } from 'jsdom'
import { items, categories } from '../src/features/catalog/defaults.ts'
import { defaultOrigin, href, languages, metadata } from '../src/features/catalog/discovery.ts'
import { setHead } from '../src/features/catalog/head.ts'
import { words } from '../src/features/buying-guides/model.ts'

const origin = process.env.BIMKETHA_ORIGIN || defaultOrigin
const site = new URL(origin)
if (site.protocol !== 'https:' || site.origin !== origin) throw Error('BIMKETHA_ORIGIN must be a bare HTTPS origin')
const template = readFileSync('dist/index.html','utf8')
const urls = new Set()
const titles = new Set()
const descriptions = new Set()
const links = new Set()
const early = readFileSync('scripts/landing.js','utf8')
const boot = '/assets/landing-' + createHash('sha256').update(early).digest('hex').slice(0,16) + '.js'
writeFileSync('dist'+boot,early)
const storefront = readdirSync('dist/assets').filter(name => /^(Storefront|start|site-model|sections)-.*\.(js|css)$/.test(name))
function prepareLanding(doc,route,info,path) {
  const {lang,kind,id} = route
  const home = kind === 'home'
  doc.body.className = 'storefront'
  const image = kind === 'product' ? '/' + info.image :
    !home && id >= 0 && id <= 2 ? '/media/cat' + id + '-small.webp' : ''
  if (image) {
    const art = doc.createElement('link')
    art.rel = 'preload'
    art.setAttribute('as','image')
    art.setAttribute('fetchpriority','high')
    art.href = image
    doc.head.append(art)
  }
  // Keep the shared critical sheet on the first response. Feature styles
  // are fetched separately and applied before any controls are mounted.
  for (const sheet of doc.querySelectorAll('link[rel=stylesheet]')) {
    const style = doc.createElement('style')
    style.textContent = readFileSync('dist'+sheet.getAttribute('href'),'utf8')
    sheet.replaceWith(style)
  }
  // The word on the second line uses the italic face on narrow screens.
  // Wide navigation also needs DM Sans before the header takes its final size.
  const fonts = ['DMSans_400Regular']
  if (home && !lang) fonts.push('CormorantGaramond_400Regular_Italic')
  if (lang) fonts.unshift(lang === 1 ? 'NotoSerifSinhala-Regular' : 'NotoSerifTamil-Regular')
  for (const font of fonts) {
    const preload = doc.createElement('link')
    preload.rel = 'preload'
    preload.setAttribute('as','font')
    if (home && !lang) preload.media = font.startsWith('DM') ? '(width > 740px)' : '(max-width: 740px)'
    preload.type = 'font/woff'
    preload.crossOrigin = 'anonymous'
    preload.href = '/media/'+font+'.woff'
    doc.head.insertBefore(preload,doc.querySelector('link[as="font"],script[type="module"]'))
  }
  // Retry a failed import with a fresh module URL, without preloading it.
  for (const name of ['SignIn','Kitchen','RefillItems','Checkout','Engagement','Network','MemberTools','Help']) {
    const file = readdirSync('dist/assets').find(asset => asset.startsWith(name+'-') && asset.endsWith('.js'))
    if (!file) throw Error('Missing deferred chunk '+name)
    const tag = doc.createElement('meta')
    tag.name = 'bk-'+name
    tag.content = '/assets/'+file
    doc.head.append(tag)
  }
  // Let the public document, its text and lead artwork take precedence
  // over parallel feature fetches. Keep the app entry at normal priority.
  for (const asset of storefront) {
    // On the English landing page, let the regular and italic heading faces
    // load before sections compete for bandwidth. main.tsx still imports the sheet.
    if (home && !lang && asset.startsWith('sections-')) continue
    const link = doc.createElement('link')
    // Vite applies feature CSS when its owning module is requested.
    // Fetch it early without blocking the first paint of the shared hero.
    link.rel = asset.endsWith('.css') ? 'preload' : 'modulepreload'
    if (asset.endsWith('.css')) {
      link.setAttribute('as','style')
      link.crossOrigin = 'anonymous'
    }
    link.setAttribute('fetchpriority','low')
    link.href = '/assets/' + asset
    doc.head.append(link)
  }
  for (const name of ['valley','moon','kitchen']) {
    const art = name === 'kitchen' ? 'url(/media/kitchen-small.webp)' :
      'image-set(url(/media/'+name+'-small.avif) type("image/avif"),url(/media/'+name+'-small.webp) type("image/webp"))'
    doc.documentElement.style.setProperty('--'+name+'-art',art)
  }
  const preload = doc.createElement('link')
  preload.rel = 'preload'
  preload.setAttribute('as','script')
  preload.href = boot
  doc.head.insertBefore(preload,doc.querySelector('link[as=font]'))
  const shell = doc.createElement('div')
  shell.id = 'firstPaint'
  // Wide product pages open over the home scene. Establish its wordmark
  // alongside the public product copy before the interactive dialog takes over.
  if (home || kind === 'product') {
    const prefix = ['Flavours of','ලක්දිව','இலங்கையின்'][lang]
    shell.innerHTML = '<div class="rtitle"><div class="rkicker">&nbsp;</div><span class="landingHeading"></span></div>'
    const title = shell.querySelector('.landingHeading')
    const headline = home ? info.heading : metadata({kind:'home',id:-1,lang}).heading
    if (!home) {
      title.className = 'brandLine'
      title.parentElement.setAttribute('aria-hidden','true')
    }
    title.textContent = prefix+' '
    const accent = doc.createElement('em')
    accent.textContent = headline.slice(prefix.length+1)
    title.append(accent)
  }
  if (!home) {
    // These fields also supply the public, no-script description. Stock and
    // commercial terms are resolved only by the live catalog.
    shell.className = 'routeIntro'
    const heading = doc.createElement('span')
    heading.className = 'landingHeading'
    heading.textContent = info.heading
    const summary = doc.createElement('p')
    summary.textContent = info.description
    shell.append(heading,summary)
    if (image) {
      const photo = doc.createElement('img')
      photo.alt = kind === 'product' ? info.heading + ' · ' + items[id].size : words(lang)(categories[id])
      photo.src = image
      shell.append(photo)
    }
  }
  const frame = doc.createElement('template')
  frame.dataset.landing = path
  frame.content.append(shell)
  const script = doc.createElement('script')
  script.src = boot
  doc.body.prepend(frame,script)
}
for (const lang of languages.keys()) {
  const say = words(lang)
  function emit(kind,id) {
    const route = {kind,id,lang}
    const path = href(kind,id,lang)
    if (urls.has(path)) throw Error('Duplicate path ' + path)
    urls.add(path)
    const dom = new JSDOM(template)
    const doc = dom.window.document
    const info = metadata(route)
    if (titles.has(info.title) || !info.description || descriptions.has(info.description))
      throw Error('Duplicate or missing metadata at '+path)
    titles.add(info.title)
    descriptions.add(info.description)
    if (!existsSync('dist/'+info.image)) throw Error('Missing sharing image at '+path)
    doc.documentElement.dataset.origin = origin
    setHead(doc, route, info, origin, true)
    const main = doc.createElement('main')
    const add = (tag,text) => {
      const el = doc.createElement(tag)
      el.textContent = text
      main.append(el)
      return el
    }
    prepareLanding(doc,route,info,path)
    add('h1',info.heading)
    add('p',info.description)
    const img = add('img','')
    img.src = '/' + info.image
    img.alt = info.heading
    img.width = 280
    img.loading = 'lazy'
    const cat = kind === 'product' ? items[id].cat : id
    for (const [i,c] of categories.entries()) {
      if (cat !== -1 && i !== cat) continue
      add('h2',say(c))
      const link = (k,n) => {
        const title = metadata({kind:k,id:n,lang}).heading
        const destination = href(k,n,lang)
        links.add(destination)
        add('a',title).href = destination
        main.append(doc.createElement('br'))
      }
      if (kind !== 'category') link('category',i)
      if (kind !== 'guide') link('guide',i)
      items.forEach((p,j) => {
        if (p.cat === i && !(kind === 'product' && id === j)) link('product',j)
      })
    }
    // No stale product content flashes before the browser's local release loads.
    doc.querySelector('#root').innerHTML = '<noscript>' + main.outerHTML + '</noscript>'
    mkdirSync('dist'+path,{recursive:true})
    writeFileSync('dist'+path+'index.html',dom.serialize())
    dom.window.close()
  }
  emit('home',-1)
  categories.forEach((_,i) => { emit('category',i); emit('guide',i) })
  items.forEach((p,i) => { if (!p.hidden) emit('product',i) })
}
for (const path of links) if (!urls.has(path)) throw Error('Broken catalog link '+path)
for (const asset of ['bim-ai-small.webp','kitchen-small.webp','moon-small.avif','valley-small.avif'])
  if (!existsSync('dist/media/'+asset)) throw Error('Missing responsive artwork '+asset)
writeFileSync('dist/robots.txt','User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n')
writeFileSync('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
  Array.from(urls,path=>'<url><loc>'+origin+path+'</loc></url>').join('\n')+'\n</urlset>\n')
writeFileSync('dist/404.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Page unavailable · BIMKETHA</title><h1>Page unavailable</h1><a href="/">BIMKETHA · බිම්කෙත · கடை</a></html>')
mkdirSync('dist/admin',{recursive:true})
writeFileSync('dist/admin/index.html',readFileSync('dist/admin.html'))
