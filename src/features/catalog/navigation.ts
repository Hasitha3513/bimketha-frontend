import {defaultOrigin, href, metadata, parseRoute, type Kind, type Route} from './discovery'
import {setHead} from './head'
import {categories,items} from './defaults'
import {site,SiteModel,defaultDescription,defaultPageTitle} from '../storefront/site-model'
import {P,C,lang,category,dlg,shut} from '../storefront/start'
import {renderShop} from './actions'
import {detail} from './details'
import {openGuide} from '../buying-guides/store'
import {forShop} from '../buying-guides/model'

let restoring = false
const current = () => parseRoute(new URL(location.href),history.state?.lang ?? lang)
const origin = () => document.documentElement.dataset.origin || defaultOrigin
const shopRoute = ():Route => ({kind:category < 0 ? 'home' : 'category',id:category,lang})
function updateHead(route:Route, valid = true) {
  const local = route.kind === 'product' ? route.id >= items.length : route.id >= categories.length
  const info = metadata(route,P,C)
  // Never advertise browser-only uploads as public sharing images.
  if (!info.image.startsWith('media/')) info.image = 'media/bimketha-seal.webp'
  const skip = document.getElementById('skipCatalog')
  if (skip) skip.setAttribute('href',location.pathname + location.search + '#catalog')
  if (route.kind === 'home' && !lang) {
    if (site.pageTitle !== defaultPageTitle) info.title = site.pageTitle
    if (site.description !== defaultDescription) info.description = site.description
  }
  const clean = !location.hash && [...new URLSearchParams(location.search).keys()].every(k => ['photos','theme'].includes(k))
  setHead(document, route, info, origin(), valid && clean && !local && !SiteModel.preview)
}
export function remember(data: Record<string,unknown>) {
  if (!SiteModel.preview) history.replaceState({...history.state,...data},'')
}
export function visit(kind:Kind,id:number,replace=false) {
  if (SiteModel.preview || restoring) return
  if (id < 0) kind = 'home'
  const path = href(kind,id,lang)
  const same = path === location.pathname + location.search
  if (!same && !replace) remember({scroll:scrollY,lang})
  const state = {filter:category,scroll:scrollY,lang}
  if (!same) {
    if (replace) history.replaceState(state,'',path)
    else history.pushState(state,'',path)
  }
  updateHead({kind,id,lang})
}
export function closeRoute() {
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
    else if (kind !== 'home' || previousFilter !== category) renderShop()
    if (!valid) {
      history.replaceState({},'',href('home',-1,lang))
      updateHead(shopRoute(),false)
      return
    }
    updateHead(route)
    if (kind === 'product') detail(id,state.quantity || 1)
    if (kind === 'guide') openGuide(id,undefined,new URLSearchParams(location.search).get('photos') === '1')
    if (typeof state.scroll === 'number') window.scrollTo({top:state.scroll,behavior:'instant'})
    else if (kind !== 'home') document.getElementById('catalog')?.scrollIntoView({behavior:'instant'})
  } finally { restoring = false }
}
