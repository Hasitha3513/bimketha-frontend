/** Browser-only persistence. Units of work are synchronous and commit with one storage write. */
export const prefix = 'bimketha.web.1.'
type Data = Record<string, unknown>
const stateKey = prefix + 'operations'
let draft: Data | undefined
let prior: string | undefined,
  parsed: Data = {}
function records(raw:string):Data {
  const value:unknown = JSON.parse(raw)
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw Error('Invalid local records. Preserve the stored copy for recovery.')
  return value as Data
}
function snapshot(): Data {
  const raw = localStorage.getItem(stateKey) ?? '{}'
  if (prior !== raw) {
    parsed = records(raw)
    prior = raw
  }
  return parsed
}
const managed = (key: string) => !['releases', 'session', 'contrast', 'stats'].includes(key)
export function read<T>(key: string, fallback: T): T {
  if (managed(key)) {
    const data = draft ?? snapshot()
    if (Object.hasOwn(data, key)) return structuredClone(data[key]) as T
  }
  // Existing v1 records remain readable until each one has been updated.
  const value = localStorage.getItem(prefix + key)
  return value === null ? fallback : JSON.parse(value)
}
const notify = () => window.dispatchEvent(new Event('bim-change'))
export function transaction<T>(operation: () => T): T {
  if (draft) return operation()
  const before = localStorage.getItem(stateKey)
  draft = records(before ?? '{}')
  let result: T
  try {
    result = operation()
    if (result instanceof Promise) throw Error('Use synchronous storage transactions.')
    if (localStorage.getItem(stateKey) !== before) throw Error('Records changed. Refresh and retry.')
    localStorage.setItem(stateKey, JSON.stringify(draft))
  } finally {
    draft = undefined
  }
  notify()
  return result
}
export function save<T>(key: string, value: T) {
  if (!managed(key)) {
    if (draft) throw Error('Separate session or content changes from business transactions.')
    localStorage.setItem(prefix + key, JSON.stringify(value))
    notify()
    return
  }
  transaction(() => {
    draft![key] = structuredClone(value)
  })
}
export function subscribe(update: () => void) {
  window.addEventListener('storage', update)
  window.addEventListener('bim-change', update)
  return () => {
    window.removeEventListener('storage', update)
    window.removeEventListener('bim-change', update)
  }
}
export const uid = (tag: string) => tag + '-' + crypto.randomUUID().slice(0, 8).toUpperCase()
export const today = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10)
export function ensure(value: unknown, reason: string): asserts value {
  if (!value) throw Error(reason)
}
export const integer = (n: number, min = 1) => Number.isSafeInteger(n) && n >= min && n <= 1_000_000_000
export const operator = () => read('operator', 'Manager')
export type Audit = { id: string; at: number; by: string; topic: string; detail: string }
export const activity = () => read<Audit[]>('audit', [])
export function logAction(topic: string, detail: string, by = operator()) {
  save('audit', [{ id: uid('EV'), at: Date.now(), by, topic, detail }, ...activity()])
}
export function perform<T>(topic: string, detail: string, fn: () => T, by?: string) {
  return transaction(() => {
    const result = fn()
    logAction(topic, detail, by)
    return result
  })
}
