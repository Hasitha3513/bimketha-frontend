import { read, save } from '../../shared/storage.ts'
import { latest } from '../website-editor/releases.ts'

type Cell = { revision: number; value: unknown }
type Profile = {
  name: string
  ref: string
  email: string
  phone: string
  joined: number
  factor: boolean
  codes: string[]
}
export type Account = Profile & { data: Record<string, Cell> }
type Session = { scope: string; until: number; method: string; device?: string }
export type Device = { ref: string; method: string; seen: number; until: number; label: string }
const devices = (ref: string) => read<Device[]>('devices.' + ref, []).filter((x) => x.until > Date.now())
export function addDevice(label: string) {
  const u = activeUser()
  if (!u || !label.trim() || devices(u.ref).length >= 8)
    throw Error('Check the demo device label or remove a previous device.')
  save('devices.' + u.ref, [
    ...devices(u.ref),
    {
      ref: crypto.randomUUID(),
      label: label.trim().slice(0, 36),
      method: 'Demo',
      seen: Date.now(),
      until: Date.now() + 43200000,
    },
  ])
}
export const customers = () => read<Account[]>('accounts', [])
export function changeAccount(ref: string, change: (person: Account) => void) {
  const people = customers(),
    person = people.find((c) => c.ref === ref)
  if (!person) throw Error('Unknown profile')
  change(person)
  save('accounts', people)
  return person
}
export function session() {
  const value = read<Session | null>('session', null)
  return value && value.until > Date.now() ? value : null
}
export const inactive = (ref: string) => read('disabled.' + ref, false)
export const activeUser = () => {
  const value = session()
  if (!value || inactive(value.scope)) return undefined
  return customers().find((c) => c.ref === value.scope)
}
export const visits = (ref: string) => read<{ at: number; method: string }[]>('logins.' + ref, [])
export function access(revision = latest().revision, user: Account | null = activeUser() || null) {
  const data = session()
  return {
    known: true,
    until: 0,
    ...(data && user ? data : {}),
    displayName: user?.name ?? '',
    storeRevision: revision,
    storeTime: Date.now(),
  }
}
export const demoCode = '246810'
export function enter(email: string, name: string, method: string, code = '') {
  const address = email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || address.length > 128)
    throw Error('Check the demo email.')
  const people = customers()
  let user = people.find((c) => c.email === address)
  if (method === 'Recovery' && (!user?.factor || code === demoCode || !user.codes.includes(code.replaceAll('-', ''))))
    return false
  if (!user) {
    user = {
      email: address,
      name: (name.trim() || address.split('@')[0]).slice(0, 80),
      joined: Date.now(),
      ref: 'BK-' + crypto.randomUUID().slice(0, 10),
      phone: '',
      factor: false,
      codes: [],
      data: {},
    }
    people.push(user)
    save('accounts', people)
  }
  if (inactive(user.ref)) throw Error('This demo account is closed.')
  if (user.factor && code !== demoCode) {
    const key = code.replaceAll('-', '')
    if (!user.codes.includes(key)) return false
    user.codes = user.codes.filter((k) => k !== key)
    save('accounts', people)
  }
  const device = crypto.randomUUID(),
    until = Date.now() + 43200000
  save('logins.' + user.ref, [{ method, at: Date.now() }, ...visits(user.ref)].slice(0, 12))
  save('session', { scope: user.ref, method, until, device })
  return true
}
export function shop(path: string, body?: Record<string, unknown>, expected?: string) {
  if (path === 'access') return access()
  const user = activeUser()
  if (!user || (expected && expected !== user.ref))
    throw Object.assign(Error('Sign in again'), { status: 401 })
  if (path === 'leave') {
    save('session', null)
    return {}
  }
  if (path === 'profile' && !body)
    return {
      ...user,
      left: user.codes.length,
      devices: [
        {
          current: true,
          ref: session()?.device || user.ref,
          label: 'Local browser',
          method: session()?.method,
          seen: Date.now(),
          until: session()?.until,
        },
        ...devices(user.ref),
      ],
    }
  if (path === 'revoke' && body) {
    const others = devices(user.ref)
    if (!body.others && !others.some((x) => x.ref === body.ref)) throw Error('Unknown device.')
    save('devices.' + user.ref, body.others ? [] : others.filter((x) => x.ref !== body.ref))
    return {}
  }
  if (path === 'data' && !body) return user.data
  if (path === 'setup') return { manual: demoCode, uri: 'BIMKETHA simulation ' + demoCode }
  if (!body) throw Error('Missing form')
  if (path === 'profile') {
    const name = String(body.name || '').trim()
    if (!name || name.length > 80) throw Error('Enter a valid name')
    changeAccount(user.ref, (c) => {
      c.name = name
      c.phone = String(body.phone || '').slice(0, 23)
    })
    return {}
  }
  if (path === 'data') {
    const key = String(body.kind)
    if (
      ![
        'bag',
        'orders',
        'likes',
        'addresses',
        'applications',
        'myDesign',
        'giftDraft',
        'cookbook',
        'dailyPrize',
        'appliedCampaign',
      ].includes(key)
    )
      throw Error('Unknown record')
    const revision = user.data[key]?.revision ?? 0
    if (body.revision !== revision) throw Error('Newer record exists')
    if (key === 'applications' && Array.isArray(body.value)) {
      const prior = user.data.applications?.value
      const next = body.value
      if ((Array.isArray(prior) && prior.some((item,i) => JSON.stringify(item) !== JSON.stringify(next[i]))) ||
          next.some(a => !a || ![0,1,2].includes(a.role) || ![0,1,2].includes(a.city)) ||
          new Set(next.map(a => a.role)).size !== next.length)
        throw Error('Existing applications must keep their original role and position.')
    }
    if (key === 'applications' && Array.isArray(user.data.applications?.value) && !Array.isArray(body.value))
      throw Error('Missing applications.')
    changeAccount(user.ref, (c) => {
      c.data[key] = { value: body.value, revision: revision + 1 }
    })
    return { revision: revision + 1 }
  }
  if (['enable', 'disable', 'codes'].includes(path)) {
    if (body.code !== demoCode && !user.codes.includes(String(body.code).replaceAll('-', '')))
      throw Error('Check the simulation code')
    const codes =
      path === 'disable'
        ? []
        : Array.from({ length: 6 }, () => crypto.randomUUID().replaceAll('-', '').slice(0, 10))
    changeAccount(user.ref, (c) => {
      c.factor = path !== 'disable'
      c.codes = codes
    })
    return { codes }
  }
  throw Error('Unknown account action')
}
