import * as defaults from './defaults'
import { isAdminPath } from '../../shared/routes'
import type { Product } from './types'
import type { Account, Device } from '../account/profiles'
import type { Order } from '../orders/fulfillment'
export type MemberSession = {
  until: number
  scope?: string
  admin?: boolean
  legacy?: boolean
  displayName?: string
  known?: boolean
  storeRevision?: number
  storeTime?: number
  method?: string
}
type Published = {
  member: MemberSession
  preview: boolean
  data: Account['data']
  queue?: Record<string, unknown[]>
  providers: Record<string, boolean>
}
interface CustomerData {
  applications: import('../orders/fulfillment').Application[]
  dailyPrize: import('../storefront/model').Prize | null
  myDesign: Partial<import('../storefront/model').GiftDraft> | null
  giftDraft: Partial<import('../storefront/model').GiftDraft> | null
  bag: Record<string, number>
  orders: Order[]
  likes: number[]
  categories: string[][]
  items: Product[]
  addresses: string[]
  cookbook: number[]
}
type Fields = Record<string, unknown>
function syncFailure(reason: unknown) {
  const e = reason as { status?: number; reason?: string; message?: string }
  window.dispatchEvent(new CustomEvent('store-failure', { detail: e }))
  return e
}
export const BK = (() => {
  const published: Published = JSON.parse(document.getElementById('published')?.textContent || '{}')
  const member = published.member || { until: 0 }
  // A studio frame must never borrow the active shop's identity or local records.
  let isolated = false
  if (published.preview && window.top !== window)
    try {
      isolated = isAdminPath(window.parent.location.pathname) && window.frameElement?.id === 'custView'
    } catch {}
  const memory = new Map<string, string>(),
    store: Pick<Storage, 'getItem' | 'setItem'> = isolated
      ? { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) }
      : { getItem: (k) => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) }
  const personal = new Set([
    'likes',
    'giftDraft',
    'myDesign',
    'orders',
    'applications',
    'addresses',
    'cookbook',
    'dailyPrize',
    'appliedCampaign',
  ])
  function storageKey(key: string) {
    if (!personal.has(key) || isolated) return 'bimketha.browser.' + key
    return member.scope && (member.admin || member.until > Date.now())
      ? 'bimketha.browser.' + member.scope + '.' + key
      : null
  }
  function applyMember(fresh: MemberSession) {
    Object.assign(member, fresh)
    if (isolated) return
    // Only the existing site editor can adopt this browser's earlier owner-only demo data.
    try {
      localStorage.removeItem('bimketha.browser.user')
      if (member.legacy && member.scope)
        for (const k of personal) {
          const old = 'bimketha.browser.' + k,
            dest = storageKey(k),
            v = localStorage.getItem(old)
          if (dest && v != null && localStorage.getItem(dest) == null) {
            localStorage.setItem(dest, v)
            if (localStorage.getItem(dest) === v) localStorage.removeItem(old)
          }
        }
    } catch {}
  }
  applyMember(member)
  let remote = published.data || {},
    admin = published.queue || {},
    writing = Promise.resolve(true),
    pending = 0
  const syncing = () => !isolated && !!member.scope && member.until > Date.now()
  const keys = new Set([...personal, 'bag'])
  function get<K extends keyof CustomerData>(key: K, fallback: CustomerData[K]): CustomerData[K]
  function get<T>(key: string, fallback: T): T
  function get(key: string, fallback: unknown): unknown {
    try {
      if (!isolated && member.admin && ['orders', 'applications', 'people'].includes(key))
        return structuredClone(admin[key] || [])
      if (syncing() && keys.has(key)) return structuredClone(remote[key]?.value ?? fallback)
      if (!isolated && personal.has(key)) return fallback
      const name = storageKey(key)
      const value = name ? JSON.parse(store.getItem(name) ?? 'null') : null
      if (Array.isArray(fallback) && !Array.isArray(value)) return fallback
      if (key === 'lang' && ![0,1,2].includes(value)) return fallback
      return value ?? fallback
    } catch {
      return fallback
    }
  }
  function api(path: 'data'): Promise<Account['data']>
  function api(path: 'data', data: Fields): Promise<{ revision: number }>
  function api(path: 'profile'): Promise<Account & { left: number; devices: Device[] }>
  function api(path: 'setup', data: Fields): Promise<{ manual: string; uri: string }>
  function api(path: string, data?: Fields): Promise<{ codes?: string[] }>
  async function api(path: string, data?: Fields): Promise<unknown> {
    return window.BimLocal.shop(path, data, member.scope)
  }
  function write(key: string, v: unknown, importEarlier = false, consumeBag = false) {
    if (!syncing() || !keys.has(key)) return Promise.resolve(false)
    const owner = member.scope
    const entry = (remote[key] ??= { revision: 0, value: null })
    const data = structuredClone(v)
    entry.value = data
    pending++
    writing = writing.then(async () => {
      try {
        if (owner !== member.scope || !syncing()) return false
        const bagRevision = consumeBag ? remote.bag?.revision ?? 0 : undefined
        const r = await api('data', { kind: key, value: data, revision: entry.revision, importEarlier, bagRevision })
        if (owner !== member.scope) return false
        if (bagRevision !== undefined) remote.bag = { revision: bagRevision + 1, value: {} }
        entry.revision = r.revision
        if (key === 'orders') entry.value = data
        try {
          localStorage.setItem('bimketha.browser.records', crypto.randomUUID())
        } catch {}
        return true
      } catch (e) {
        if (owner !== member.scope || syncFailure(e)?.status === 401) return false
        try {
          remote[key] = (await api('data'))[key]
        } catch {
          delete remote[key]
        }
        return false
      } finally {
        pending--
      }
    })
    return writing
  }
  function set(key: string, v: unknown) {
    if (syncing() && keys.has(key)) {
      write(key, v)
      return true
    }
    if (!isolated && personal.has(key)) return false
    try {
      const name = storageKey(key)
      if (!name) return false
      store.setItem(name, JSON.stringify(v))
      return true
    } catch {
      return false
    }
  }
  function legacyKeys() {
    if (!syncing() || !member.legacy) return []
    try {
      return [...personal].filter(
        (k) =>
          !remote[k] &&
          localStorage.getItem(storageKey(k)!) != null &&
          localStorage.getItem(storageKey(k)!) !== 'null',
      )
    } catch {
      return []
    }
  }
  async function importOld() {
    for (const k of legacyKeys()) {
      const v = localStorage.getItem(storageKey(k)!)
      if (!(await write(k, JSON.parse(v!), true))) return false
      if (localStorage.getItem(storageKey(k)!) === v) localStorage.removeItem(storageKey(k)!)
    }
    return true
  }
  async function hydrate(fresh: MemberSession) {
    const db = await api('data')
    const guest = member.scope ? {} : get('bag', {})
    remote = db
    applyMember(fresh)
    if (Object.keys(guest).length) {
      const merged = { ...get('bag', {}) }
      for (const [k, q] of Object.entries(guest)) merged[k] = (merged[k] || 0) + q
      if (await write('bag', merged))
        try {
          localStorage.removeItem('bimketha.browser.bag')
        } catch {}
    }
  }
  async function refresh() {
    if (syncing() && !pending) {
      const fresh = await api('data')
      if (!pending && syncing())
        for (const k of Object.keys(fresh)) {
          if (!remote[k] || fresh[k].revision > remote[k].revision) remote[k] = fresh[k]
        }
    }
  }
  const categories = structuredClone(defaults.categories).concat(get('categories', []))
  const items = structuredClone(defaults.items).concat(get('items', []))
  return {
    get,
    set,
    write,
    api,
    hydrate,
    refresh,
    importOld,
    legacyKeys,
    wait: () => writing,
    providers: published.providers || {},
    member,
    useMember: applyMember,
    isolated,
    storageKey,
    items,
    categories,
    escape: (v: unknown) =>
      String(v).replace(
        /[&<>"']/g,
        (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x]!,
      ),
  }
})()
