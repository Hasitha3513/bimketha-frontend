import {defaultOrigin, href, metadata, publicLanding, parseRoute, type Kind, type Route} from './discovery'
import {setHead} from './head'
import {categories,items} from './defaults'
import {site,SiteModel,defaultDescription,defaultPageTitle} from '../storefront/site-model'
import {P,C,lang,category,dlg,shut} from '../storefront/start'
import {renderShop} from './actions'
import {detail, searchBox} from './details'
import {cart} from '../cart/checkout'
import {openGuide} from '../buying-guides/store'
import {forShop} from '../buying-guides/model'

let restoring = false
const current = () => parseRoute(new URL(location.href),history.state?.lang ?? lang)
const origin = () => document.documentElement.dataset.origin || defaultOrigin
const shopRoute = ():Route => ({kind:category < 0 ? 'home' : 'category',id:category,lang})
function updateHead(route:Route, valid = true) {
  const local = route.kind === 'product' ? route.id >= items.length : route.id >= categories.length
  const guide = route.kind === 'guide' ? forShop(C.length,site.guides,SiteModel.cat)[route.id] : undefined
  const info = metadata(route,P,C,guide)
  // Never advertise browser-only uploads as public sharing images.
  if (!info.image.startsWith('media/')) info.image = 'media/bimketha-seal.webp'
  if (route.kind === 'home' && !lang) {
    if (site.pageTitle !== defaultPageTitle) info.title = site.pageTitle
    if (site.description !== defaultDescription) info.description = site.description
  }
  const clean = publicLanding(new URL(location.href))
  const published = !local && !guide?.photos.length && !guide?.checks.some(Boolean) &&
    JSON.stringify(info) === JSON.stringify(metadata(route))
  if (valid && !SiteModel.preview && route.kind === 'home' && route.lang && location.pathname === '/') {
    history.replaceState(history.state,'',href('home',-1,route.lang)+location.search+location.hash)
  }
  document.getElementById('skipCatalog')?.setAttribute('href',location.pathname + location.search + '#catalog')
  setHead(document, route, info, origin(), valid && clean && published && !SiteModel.preview)
}
export function remember(data: Record<string,unknown>) {
  if (!SiteModel.preview) history.replaceState({...history.state,...data},'')
}
// Private views belong to this tab's history entry. Never encode a query
// or mutating action in a link, and never snapshot prices or bag contents.
export function overlay(panel: 'bag' | 'search') {
  if (restoring || SiteModel.preview || history.state?.panel === panel) return
  remember({scroll:scrollY,lang})
  history.pushState({panel,filter:category,scroll:scrollY,lang},'')
}
export function visit(kind:Kind,id:number,replace=false,landing?:URL) {
  if (SiteModel.preview || restoring) return
  if (id < 0) kind = 'home'
  const destination = new URL(href(kind,id,lang),location.origin)
  // Resolving a legacy deep link must not drop campaign or privacy flags.
  if (landing?.searchParams.has('guide')) {
    landing.searchParams.delete('guide')
    for (const [key,value] of landing.searchParams) destination.searchParams.append(key,value)
    destination.hash = landing.hash
  }
  const path = destination.pathname + destination.search + destination.hash
  const same = path === location.pathname + location.search + location.hash
  const push = !same || !!history.state?.panel
  if (push && !replace) remember({scroll:scrollY,lang})
  const state = {filter:category,scroll:scrollY,lang}
  if (push) {
    if (replace) history.replaceState(state,'',path)
    else history.pushState(state,'',path)
  }
  updateHead({kind,id,lang})
}
export function switchRouteLanguage(next:number) {
  const route = current()
  if (!route || SiteModel.preview) return
  const url = new URL(location.href)
  url.pathname = href(route.kind,route.id,next).split('?')[0]
  history.replaceState({...history.state,lang:next,filter:category},'',url)
}
export function closeRoute() {
  if (dlg.open) return
  if (!document.getElementById('filters')?.childElementCount) renderShop()
  if (history.state?.panel) remember({panel:null,query:undefined,panelScroll:0})
  const kind = current()?.kind
  if (!dlg.open && (kind === 'product' || kind === 'guide')) visit('category',category,true)
}
export function restore(setFilter:(n:number)=>void, changeLanguage:(n:number)=>void) {
  if (SiteModel.preview) return updateHead(shopRoute(),false)
  const route = current()
  if (!route || location.pathname === '/offline.html') return updateHead(shopRoute(),false)
  restoring = true
  try {
    const {id,kind} = route
    const previousFilter = category
    const state = history.state || {}
    if (dlg.open) shut()
    const valid = kind === 'home' || (kind === 'product' ? P[id] && !P[id].hidden :
      C[id] && SiteModel.categoryOn(id) && (kind !== 'guide' || forShop(C.length,site.guides,SiteModel.cat)[id]?.on))
    const filter = kind === 'category' ? id : state.filter ?? (kind === 'guide' ? id : -1)
    setFilter(valid && C[filter] && SiteModel.categoryOn(filter) ? filter : -1)
    if (route.lang !== lang) changeLanguage(route.lang)
    else if (!valid || kind === 'category' || previousFilter !== category || !document.getElementById('filters')?.childElementCount) {
      // A linked guide can select its own category before the next frame.
      // An early click that already rendered the catalog must not render twice.
      if (!valid || kind === 'category' || state.scroll !== undefined ||
          (kind === 'home' && previousFilter !== category)) renderShop()
      else {
        const fill = () => {
          if (!document.getElementById('filters')?.childElementCount) renderShop()
        }
        // Do not combine the below-fold card grid with the hero layout task.
        requestAnimationFrame(() => {
          if (kind === 'home') setTimeout(fill, 0)
          else fill()
        })
      }
    }
    if (!valid) {
      history.replaceState({},'',href('home',-1,lang))
      updateHead(shopRoute(),false)
      return
    }
    updateHead(route)
    if (state.panel === 'bag') cart()
    else if (state.panel === 'search') searchBox(state.query || '',state.panelScroll || 0)
    else if (kind === 'product') detail(id,state.quantity || 1)
    else if (kind === 'guide') openGuide(id,undefined,new URLSearchParams(location.search).get('photos') === '1')
    if (typeof state.scroll === 'number') window.scrollTo({top:state.scroll,behavior:'instant'})
    else if (kind === 'category') document.getElementById('catalog')?.scrollIntoView({behavior:'instant'})
    // Match paintReserve before the first frame so the dock and assistant
    // start in their final position instead of moving in from the hero.
    if (kind === 'category') document.getElementById('header')?.classList.toggle('pinned',scrollY > 42)
  } finally { restoring = false }
}
