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
  const server = await preview({configFile:false,preview:{host:'127.0.0.1',port:0}})
  return {
    origin:'http://127.0.0.1:'+server.httpServer.address().port,
    close:async () => {
      server.httpServer.closeAllConnections()
      await server.close()
    }
  }
}
