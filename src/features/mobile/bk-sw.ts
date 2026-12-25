type TerminalBuild = { version: string; paths: string[]; catalog: string[] }
const worker = self as unknown as ServiceWorkerGlobalScope & { terminal?: TerminalBuild }
const shelf = 'bk-offline-v1'
const reload = (path:string) => new Request(path,{cache:'reload'})
worker.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const build = worker.terminal
    // Refresh an existing opt-in shelf atomically. A failed update leaves the
    // previous worker and offline shell usable, including their hashed chunks.
    if (build && await caches.match('/offline-bag',{cacheName:shelf})) {
      const cache = await caches.open(shelf)
      const saved = (await cache.keys()).map(req => new URL(req.url).pathname)
      const art = saved.filter(path => path.startsWith('/media/') && build.paths.includes(path))
      await cache.addAll([...new Set([...build.catalog,...art])].map(reload))
    }
    await worker.skipWaiting()
  })())
})
worker.addEventListener('activate', (e) => e.waitUntil(worker.clients.claim()))
worker.addEventListener('message', (e) => {
  const d = e.data as { mode: string; items?: { img: string }[] }
  if (d.mode === 'clear') {
    e.waitUntil(caches.delete(shelf))
    return
  }
  if (d.mode !== 'save') return
  e.waitUntil(
    (async () => {
      const cache = await caches.open(shelf)
      const resources = worker.terminal?.catalog || ['/offline.html']
      await cache.addAll(resources.map(reload))
      const images = new Set(
        (d.items || [])
          .map((p) => new URL(p.img, worker.location.origin + '/').href)
          .filter(
            (h) =>
              h.startsWith(worker.location.origin + '/media/') ||
              h.startsWith(worker.location.origin + '/bk-image/'),
          ),
      )
      await Promise.allSettled(
        [...images].map(async (src) => {
          if (!resources.includes(new URL(src).pathname)) await cache.add(reload(src))
        }),
      )
      for (const key of await cache.keys())
        if (!images.has(key.url) && ![...resources, '/offline-bag'].includes(new URL(key.url).pathname))
          await cache.delete(key)
      await cache.put('/offline-bag', Response.json(d))
    })(),
  )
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
            found ||
            (worker.terminal &&
              (await caches.match(url.pathname, { cacheName: worker.terminal.version }))) ||
            fetch(e.request),
        ),
    )
    return
  }
  const shopPage = /^\/(?:si\/|ta\/)?(?:(?:product|category|guide)\/[a-z0-9-]+\/?)?$/
  if (e.request.mode === 'navigate' && (url.pathname === '/index.html' || shopPage.test(url.pathname))) {
    e.respondWith(
      fetch(e.request).catch(
        async () => (await caches.match('/offline.html',{cacheName:shelf})) || new Response('Offline', { status: 503 }),
      ),
    )
    return
  }
  if (e.request.destination === 'image' && /^\/(media|bk-image)\//.test(url.pathname))
    e.respondWith(fetch(e.request).catch(async () => (await caches.match(e.request,{cacheName:shelf})) || Response.error()))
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
