import { lookupBatch } from '../features/packaging/labels'
import { balance, customerAction } from '../features/orders/fulfillment.ts'
import { storefrontRequest as shop } from '../features/cart/submit.ts'
import { availableUnits } from '../features/inventory/stock.ts'
import { access, activeUser, addDevice } from '../features/account/profiles.ts'
import { latest, publish, releases } from '../features/website-editor/releases.ts'
import { community, readyCount } from '../features/community/community.ts'
import { media, prepareFiles, upload } from './media.ts'
import type { Content } from '../features/catalog/types.ts'

async function editor(path: string, body?: { content: Content; revision: number } | File) {
  if (path === 'upload' && body instanceof File) return upload(body)
  if (path === 'publish' && body && !(body instanceof File)) return publish(body.content, body.revision)
  if (path === 'history') return releases().map(({ revision, saved }) => ({ revision, saved }))
  if (path.startsWith('release/')) {
    const record = releases().find((r) => r.revision === Number(path.slice(8)))
    if (record) return record.content
  }
  throw Error('Version unavailable')
}
import { remember, alerts, toggleAlert, viewed } from '../features/account/services.ts'
const client = {
  lookupBatch,
  addDevice,
  remember,
  alerts,
  toggleAlert,
  viewed,
  balance,
  customerAction,
  shop,
  community,
  readyCount,
  media,
  upload,
  editor,
  stock: () => availableUnits(window.BimContent),
}
export type FrontendServices = typeof client
export const createServices = (overrides: Partial<FrontendServices> = {}): FrontendServices => ({
  ...client,
  ...overrides,
})
declare global {
  interface Window {
    BimLocal: typeof client
    BimContent: Content
  }
}
export async function bootstrap(overrides: Partial<FrontendServices> = {}) {
  await prepareFiles().catch(() => console.warn('Device media storage unavailable'))
  window.BimLocal = createServices(overrides)
  const preview = window.top !== window && new URLSearchParams(location.search).has('preview')
  if (!preview && document.body.classList.contains('storefront')) {
    const check = () => {
      if (!document.hidden) window.BimLocal.readyCount()
    }
    check()
    document.addEventListener('visibilitychange', check)
  }
  const metadata = document.createElement('script')
  metadata.type = 'application/json'
  metadata.id = 'published'
  // Parsing the release history can involve fifteen complete catalog snapshots.
  // Resolve one release and member after refill preparation, then reuse both.
  const release = latest()
  const user = preview ? undefined : activeUser()
  metadata.textContent = JSON.stringify({
    ...release,
    serverTime: Date.now(),
    member: preview ? { known: true, until: 0 } : access(release.revision, user || null),
    data: user?.data || {},
    preview,
    providers: { factor: true },
  })
  document.head.append(metadata)
  await import('../features/storefront/site-model')
}
