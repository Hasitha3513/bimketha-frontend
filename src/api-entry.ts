import { isAdminPath } from './shared/routes'

// API and demo are separate entry graphs. Never load the demo bootstrap on failure.
async function start() {
  const query = new URLSearchParams(location.search)
  if (!isAdminPath(location.pathname)) {
    const match=location.pathname.match(/^\/(?:(en|si|ta)\/)?(?:(product|category)\/([a-z0-9-]+)|(shop|offers))?\/?$/)
    if(match&&location.pathname!=='/'){
      if(match[1])query.set('locale',match[1])
      query.delete('product');query.delete('category')
      if(match[2])query.set(match[2],match[3])
      if(match[4])query.set(match[4],'1')
      history.replaceState(history.state,'','/?'+query+location.hash)
    }
    if(!navigator.onLine&&'caches' in window){
      const outlet=query.get('outlet')||'hq'
      if(await caches.match('/saved-prices/'+encodeURIComponent(outlet),{cacheName:'bk-api-shelf'})){
        location.replace('/offline.html?'+new URLSearchParams({outlet,locale:query.get('locale')||'en'}))
        return
      }
    }
    return import('./features/catalog/PublishedCatalog')
  }
  if (query.has('display') || query.has('pos') || location.hash==='#pos') return import('./features/pos/ApiRegister')
  if (query.has('catalog')) return import('./features/catalog/Editor')
  if (query.has('access')) return import('./features/identity/Staff')
  if (query.has('studio')) return import('./features/engagement/Club')
  return import('./features/records/Operations')
}
start().catch(() => {
  const root = document.getElementById('root')!
  root.setAttribute('role', 'alert')
  root.textContent = 'This view is unavailable. Check your connection or return to the shop.'
})
