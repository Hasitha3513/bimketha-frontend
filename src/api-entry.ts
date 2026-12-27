import { isAdminPath } from './shared/routes'

// API and demo are separate entry graphs. Never load the demo bootstrap on failure.
async function start() {
  const query = new URLSearchParams(location.search)
  if (!isAdminPath(location.pathname)) return import('./features/catalog/PublishedCatalog')
  if (query.has('display')) throw new Error('Display requires an enabled terminal.')
  if (query.has('access')) return import('./features/identity/Staff')
  if (query.has('studio')) return import('./features/engagement/Club')
  return import('./features/records/Operations')
}
start().catch(() => {
  const root = document.getElementById('root')!
  root.setAttribute('role', 'alert')
  root.textContent = 'This view is unavailable. Check your connection or return to the shop.'
})
