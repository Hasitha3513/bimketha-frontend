import { createServer } from 'node:http'
import { once } from 'node:events'

// WebKit cannot fulfill a 307 with page.route. Send an actual HTTP response.
export async function redirectFixture(target) {
  const server = createServer((request,response) => {
    const path = new URL(request.url,target)
    response.writeHead(307,{Location:new URL('/admin'+path.search,target).href})
    response.end()
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  return { origin:'http://127.0.0.1:'+server.address().port, close:()=>server.close() }
}

// Playwright's offline emulation can still allow the service worker to
// fetch localhost. Close a dedicated static preview to test real network loss.
export async function offlineFixture() {
  const {preview} = await import('vite')
  let upgraded = false
  let unavailable = false
  const packs = {worker:0,page:0}
  const {readFileSync} = await import('node:fs')
  const server = await preview({
    configFile:false,
    preview:{host:'127.0.0.1',port:0},
    plugins:[{
      name:'simulate-static-update',
      configurePreviewServer(instance) {
        instance.middlewares.use((req,res,next) => {
          if (/^\/media\/bimketha-\d+\.svg$/.test(req.url)) {
            packs[req.headers['sec-fetch-dest'] === 'image' ? 'page' : 'worker']++
            if (unavailable) { res.writeHead(503); res.end(); return }
            if (upgraded && req.url === '/media/bimketha-2.svg') {
              res.setHeader('Content-Type','image/svg+xml')
              res.end(readFileSync('dist'+req.url,'utf8')+'<!-- release two -->')
              return
            }
          }
          if (!upgraded || !['/bk-sw.js','/offline.html'].includes(req.url)) return next()
          const js = req.url === '/bk-sw.js'
          res.setHeader('Content-Type',js ? 'application/javascript' : 'text/html')
          res.end(readFileSync('dist'+req.url,'utf8')+(js ? '\nself.terminal.identities["/media/bimketha-2.svg"]="two"' : '<!-- release two -->'))
        })
      }
    }]
  })
  return {
    origin:'http://127.0.0.1:'+server.httpServer.address().port,
    packs,
    interrupt:value => { unavailable = value },
    upgrade:() => { upgraded = true },
    close:async () => {
      server.httpServer.closeAllConnections()
      await server.close()
    }
  }
}
