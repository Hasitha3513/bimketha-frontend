import { createRoot } from 'react-dom/client'
import { bootstrap } from './shared/runtime'

const root = createRoot(document.getElementById('root')!)
async function start() {
  const url = new URL(location.href)
  for (const key of ['layout', 'compare']) url.searchParams.delete(key)
  if (url.pathname === '/layouts.html') url.pathname = '/'
  if (url.href !== location.href) history.replaceState(null, '', url)
  const admin = ['/admin', '/admin/', '/admin.html'].includes(url.pathname)
  if (admin && url.pathname !== '/admin.html') {
    url.pathname = '/admin.html'
    location.replace(url)
    return
  }
  const editing = admin && url.searchParams.has('studio')
  document.body.className = admin ? (editing ? 'studio' : 'operations') : 'storefront'
  await bootstrap()
  if (editing) {
    const { default: Editor } = await import('./features/website-editor/Editor')
    root.render(<Editor />)
    return
  }
  if (admin) {
    await import('./features/admin/admin.css')
    const display = url.searchParams.get('display')
    if (display) {
      const { CustomerDisplay } = await import('./features/pos/CustomerDisplay')
      root.render(<CustomerDisplay id={display} />)
      return
    }
    const { default: Admin } = await import('./features/admin/Admin')
    root.render(<Admin />)
    return
  }
  const { default: Storefront } = await import('./features/storefront/Storefront')
  root.render(<Storefront />)
}
start().catch((error) => {
  console.error(error)
  root.render(<p role="alert">Cannot load BIM KETHA. Enable browser storage and reload.</p>)
})
