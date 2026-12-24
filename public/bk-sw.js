const shelf='bk-offline-v1'
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('message',e=>{
 const d=e.data
 if(d.mode==='clear'){e.waitUntil(caches.delete(shelf));return}
 if(d.mode!=='save')return
 e.waitUntil((async()=>{
  const cache=await caches.open(shelf)
  await cache.add('/offline.html')
  const images=new Set((d.items||[]).map(p=>new URL(p.img,self.location.origin+'/').href).filter(h=>h.startsWith(self.location.origin+'/media/')||h.startsWith(self.location.origin+'/bk-image/')))
  await Promise.allSettled([...images].map(async src=>{if(!await cache.match(src))await cache.add(src)}))
  for(const key of await cache.keys())if(!images.has(key.url)&&!['/offline.html','/offline-bag'].includes(new URL(key.url).pathname))await cache.delete(key)
  await cache.put('/offline-bag',Response.json(d))
 })())
})
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return
 const url=new URL(e.request.url)
 if(url.origin!==location.origin)return
 if(url.pathname==='/offline-bag'){e.respondWith(caches.match('/offline-bag').then(r=>r||Response.json({})));return}
 if(e.request.mode==='navigate'&&['/','/index.html','/offline.html'].includes(url.pathname)){
  e.respondWith(fetch(e.request).catch(async()=>await caches.match('/offline.html')||new Response('Offline',{status:503})));return
 }
 if(e.request.destination==='image'&&/^\/(media|bk-image)\//.test(url.pathname))e.respondWith(fetch(e.request).catch(async()=>await caches.match(e.request)||Response.error()))
})

// The POS cache is installed on request. It contains only immutable release files and the admin shell.
self.addEventListener('message', event=>{
 if(event.data?.mode!=='terminal')return
 const port=event.ports[0]
 event.waitUntil((async()=>{
  const build=self.terminal
  if(!build){port.postMessage('Use the production build for offline access.');return}
  try {
   if(event.data.install){
    const cache=await caches.open(build.version)
    await cache.addAll(build.paths.map(path=>new Request(path,{cache:'reload'})))
    for(const k of await caches.keys())if(k.startsWith('bk-terminal-')&&k!==build.version)await caches.delete(k)
   }
   const ready=await caches.match('/admin.html',{cacheName:build.version})
   port.postMessage(ready?'Ready for offline use':'Offline files not installed')
  }catch{port.postMessage('Installation failed. Check the connection and free storage.')}
 })())
})
self.addEventListener('fetch',event=>{
 const u=new URL(event.request.url)
 const build=self.terminal
 if(!build||event.request.method!=='GET'||u.origin!==location.origin||!build.paths.includes(u.pathname)||event.request.destination==='image')return
 event.respondWith(fetch(event.request).catch(async()=>await caches.match(u.pathname,{cacheName:build.version})||Response.error()))
})
