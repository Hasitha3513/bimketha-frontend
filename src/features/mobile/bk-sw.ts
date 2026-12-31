type TerminalBuild = { api?:boolean; version: string; paths: string[]; catalog: string[]; identities: Record<string,string> }
type CatalogMessage = {
  mode: 'save' | 'clear'
  outlet?: string
  lang: number
  brand: string
  items: { img: string; title: string[]; size: string; price: number }[]
}
const worker = self as unknown as ServiceWorkerGlobalScope & { terminal?: TerminalBuild }
const shelf = 'bk-offline-v1'
const marker = '/offline-assets'
const record = '/offline-bag'
let queue = Promise.resolve()

async function saveCatalog(data?: CatalogMessage) {
  if (data?.mode === 'clear') return void await caches.delete(shelf)
  const build = worker.terminal
  if (data?.outlet) {
    const api = await caches.open('bk-api-shelf')
    // Only public data. Leave demo snapshots and browser sessions alone.
    const paths = new Set(build?.catalog || ['/offline.html'])
    for (const item of data.items) {
      const image=new URL(item.img,location.origin)
      if(image.origin===location.origin&&/^\/api\/v1\/assets\/[a-zA-Z0-9_-]+\/[a-f0-9]{32}$/.test(image.pathname)&&image.pathname.split('/')[4]===data.outlet)paths.add(image.pathname)
      if (item.img.startsWith('/media/') && build?.identities[item.img]) paths.add(item.img)
    }
    await api.addAll([...paths].map(path=>new Request(path,{cache:'reload'})))
    await api.put('/saved-prices/'+encodeURIComponent(data.outlet),Response.json(data))
    return
  }
  if (!data && !await caches.match(record,{cacheName:shelf})) return
  const cache = await caches.open(shelf)
  const previous: Record<string,string> = await (await cache.match(marker))?.json().catch(() => ({})) || {}
  const keys = (await cache.keys()).map(key => new URL(key.url).pathname)
  const paths = new Set(build?.catalog || ['/offline.html'])
  const images = data ? data.items.map(item => new URL(item.img,worker.location.origin).pathname) : keys
  for (const path of images) {
    if (path.startsWith('/media/') && (!build || build.identities[path])) paths.add(path)
  }
  const identities: Record<string,string> = {}
  const missing: Request[] = []
  for (const path of paths) {
    const id = build?.identities[path] || 'dev'
    identities[path] = id
    if (previous[path] !== id || !keys.includes(path) || (!data && path === '/offline.html'))
      missing.push(new Request(path,{cache:'reload'}))
  }
  // addAll commits the batch atomically. Publish the record only after every
  // new file is available. Interrupted writes can be retried on the next visit.
  if (missing.length) await cache.addAll(missing)
  if (data) {
    const {mode,brand,lang,items} = data
    await cache.put(record,Response.json({mode,brand,lang,
      items:items.map(({title,price,size,img}) => ({title,price,size,img}))}))
  }
  await cache.put(marker,Response.json(identities))
  for (const path of keys)
    if (!paths.has(path) && path !== record && path !== marker) await cache.delete(path)
}
worker.addEventListener('install', (e) => {
  e.waitUntil(saveCatalog().then(() => worker.skipWaiting()))
})
worker.addEventListener('activate', (e) => e.waitUntil(worker.clients.claim()))
worker.addEventListener('message', (e) => {
  const data = e.data as CatalogMessage
  if (data.mode !== 'save' && data.mode !== 'clear') return
  queue = queue.then(() => saveCatalog(data)).then(
    () => e.ports[0]?.postMessage(true),
    () => e.ports[0]?.postMessage(false),
  )
  e.waitUntil(queue)
})
worker.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return
  const url = new URL(e.request.url)
  if (url.origin !== location.origin) return
  if (url.pathname === '/offline-bag') {
    e.respondWith(caches.match('/offline-bag',{cacheName:shelf}).then((r) => r || Response.json({})))
    return
  }
  if (url.pathname === '/offline.html' || worker.terminal?.catalog.includes(url.pathname)) {
    e.respondWith(
      caches
        .match(url.pathname, { cacheName: shelf })
        .then(
          async (found) =>
            found || (await caches.match(url.pathname,{cacheName:'bk-api-shelf'})) ||
            (worker.terminal &&
              (await caches.match(url.pathname, { cacheName: worker.terminal.version }))) ||
            fetch(e.request),
        ),
    )
    return
  }
  const shopPage = /^\/(?:si\/|ta\/)?(?:(?:product|category|guide)\/[a-z0-9-]+\/?)?$/
  if (e.request.mode === 'navigate' && (url.pathname === '/catalog.html' || url.pathname === '/index.html' || shopPage.test(url.pathname))) {
    e.respondWith(
      (worker.terminal?.api&&!navigator.onLine ? Promise.reject() : fetch(e.request)).catch(
        async () => (await caches.match('/offline.html',{cacheName:worker.terminal?.api||url.pathname==='/catalog.html'?'bk-api-shelf':shelf})) || new Response('Offline', { status: 503 }),
      ),
    )
    return
  }
  if (e.request.destination === 'image' && /^\/(media|bk-image|api\/v1\/assets)\//.test(url.pathname))
    e.respondWith(fetch(e.request).catch(async () => (await caches.match(e.request,{cacheName:shelf})) || (await caches.match(e.request,{cacheName:'bk-api-shelf'})) || Response.error()))
})

// The POS cache is installed on request. It contains only immutable release files and the admin shell.
worker.addEventListener('message', (event) => {
  if (event.data?.mode !== 'terminal') return
  const port = event.ports[0]
  event.waitUntil(
    (async () => {
      const build = worker.terminal
      if (!build) {
        port.postMessage('Use the production build for offline access.')
        return
      }
      try {
        if (event.data.install) {
          const cache = await caches.open(build.version)
          await cache.addAll(build.paths.map((path) => new Request(path, { cache: 'reload' })))
          for (const k of await caches.keys())
            if (k.startsWith('bk-terminal-') && k !== build.version) await caches.delete(k)
        }
        const ready = await caches.match('/admin.html', { cacheName: build.version })
        port.postMessage(ready ? 'Ready for offline use' : 'Offline files not installed')
      } catch {
        port.postMessage('Installation failed. Check the connection and free storage.')
      }
    })(),
  )
})
worker.addEventListener('fetch', (event) => {
  const u = new URL(event.request.url)
  const build = worker.terminal
  const path = ['/admin', '/admin/'].includes(u.pathname) ? '/admin.html' : u.pathname
  if (
    !build ||
    event.request.method !== 'GET' ||
    u.origin !== location.origin ||
    !build.paths.includes(path) ||
    event.request.destination === 'image' ||
    build.catalog.includes(u.pathname)
  )
    return
  event.respondWith(
    fetch(event.request).catch(
      async () => (await caches.match(path, { cacheName: build.version })) || Response.error(),
    ),
  )
})
