import { isAdminPath } from './shared/routes'
import { createRoot } from 'react-dom/client'
import { bootstrap } from './shared/runtime'

const root = createRoot(document.getElementById('root')!)
async function start() {
  const url = new URL(location.href)
  const admin = isAdminPath(url.pathname)
  if (admin) {
    document.getElementById('firstPaint')?.remove()
    // Some static hosts serve the shop shell for extensionless paths.
    // Keep relative assets and fragment links on the same document.
    if (url.pathname === '/admin/') url.pathname = '/admin'
    const robots = document.querySelector<HTMLMetaElement>('meta[name=robots]') ?? document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex,nofollow'
    document.head.append(robots)
    document.querySelectorAll('link[rel=canonical], link[hreflang], meta[property^="og:"], meta[name^="twitter:"], script[data-catalog], base').forEach(el => el.remove())
    document.documentElement.lang = 'en'
    await Promise.all([import('./features/website-editor/studio.css'), import('./features/website-editor/manager.css')])
  } else {
    for (const key of ['layout', 'compare']) url.searchParams.delete(key)
    if (url.pathname === '/layouts.html') url.pathname = '/'
  }
  if (url.href !== location.href) history.replaceState(history.state, '', url)
  const editing = admin && url.searchParams.has('studio')
  document.body.className = admin ? (editing ? 'studio' : 'operations') : 'storefront'
  if (admin) await bootstrap()
  else await Promise.all([bootstrap(), import('./features/storefront/sections.css')])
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
  document.getElementById('firstPaint')?.remove()
  console.error('Storefront initialization failed',error instanceof Error ? error.name : 'Error')
  root.render(<p role="alert">Cannot load BIMKETHA. Enable browser storage and reload.</p>)
})
