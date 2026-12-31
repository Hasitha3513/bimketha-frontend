import { isAdminPath } from './shared/routes'

// API and demo are separate entry graphs. Never load the demo bootstrap on failure.
async function start() {
  const query = new URLSearchParams(location.search)
  if (!isAdminPath(location.pathname)) {
    const guide=location.pathname.match(/^\/(?:(en|si|ta)\/)?guide\/tea\/?$/)
    if(guide){
      if(guide[1])query.set('locale',guide[1])
      query.set('guide','tea')
      history.replaceState(history.state,'','/?'+query+location.hash)
    }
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
start().catch(error => {
  const root = document.getElementById('root')!
  root.setAttribute('role', 'alert')
  const locale=new URLSearchParams(location.search).get('locale')
  const lang=locale==='si'?1:locale==='ta'?2:0
  root.textContent=['This view is unavailable. ','මෙම පිටුව විවෘත කළ නොහැක. ','இந்தப் பக்கம் கிடைக்கவில்லை. '][lang]
  const retry=document.createElement('button')
  retry.textContent=['Retry','නැවත','மீண்டும்'][lang]
  // WebKit can retain a rejected module URL even after a reload. Only retry
  // Vite's own same-origin catalog chunk, never a URL from the query string.
  const file=Array.from(document.head.querySelectorAll<HTMLLinkElement>('link[rel="modulepreload"]'))
    .map(link=>new URL(link.href))
    .find(url=>url.origin===location.origin&&/^\/assets\/PublishedCatalog-[\w-]+\.js$/.test(url.pathname))
  retry.onclick=async()=>{
    if(!file||!(error instanceof TypeError)){
      location.reload()
      return
    }
    retry.disabled=true
    try{
      await import(/* @vite-ignore */ file.pathname+'?retry='+Date.now())
      root.removeAttribute('role')
    }catch{
      retry.disabled=false
    }
  }
  root.append(retry)
  const reload=document.createElement('button')
  reload.textContent=['Reload page','පිටුව යළි පූරණය කරන්න','பக்கத்தை மீளேற்றவும்'][lang]
  reload.onclick=()=>location.reload()
  root.append(reload)
})
