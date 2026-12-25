import { prefix, read, ensure, operator, uid, activity } from '../../shared/storage.ts'
import { staff } from '../admin/assignments.ts'

// Never expose this local checkpoint as a file. Only eligible settings are portable.
type Checkpoint = { at: number; body: string; version?: number; checksum?: string }
const key = prefix + 'operations'
export const checkpoint = () => read<Checkpoint | null>('checkpoint', null)
const checksum = async (body: string) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body))), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
function parse(raw: string) {
  const data = JSON.parse(raw)
  ensure(
    data && typeof data === 'object' && !Array.isArray(data) && !Object.hasOwn(data, '__proto__'),
    'Invalid checkpoint structure.',
  )
  for (const k of ['accounts', 'journal', 'shifts', 'audit', 'transfers', 'purchases', 'batches'])
    if (Object.hasOwn(data, k)) ensure(Array.isArray(data[k]), 'Invalid collection ' + k)
  delete data.checkpoint
  return data
}
export async function changeCheckpoint(action: 'Save' | 'Restore', expected: string) {
  ensure(staff() === undefined, 'Head office required.')
  const current = localStorage.getItem(key) ?? '{}'
  ensure(current === expected, 'Data changed. Review the current profile before retrying.')
  const live = parse(current),
    prior = checkpoint()
  const body = JSON.stringify(live)
  const next: Checkpoint = { at: Date.now(), body, version: 1, checksum: await checksum(body) }
  let target = live
  if (action === 'Restore') {
    ensure(prior && typeof prior.body === 'string', 'Missing checkpoint.')
    if (prior.version !== undefined || prior.checksum !== undefined)
      ensure(
        prior.version === 1 && (await checksum(prior.body)) === prior.checksum,
        'Unsupported or damaged checkpoint.',
      )
    target = parse(prior.body)
    const members = target.accounts || []
    ensure(
      new Set(members.map((u: { ref: string }) => u.ref)).size === members.length,
      'Duplicate member references.',
    )
  }
  target.checkpoint = next
  target.audit = [
    {
      id: uid('EV'),
      at: Date.now(),
      by: operator(),
      topic: action + ' checkpoint',
      detail: 'Browser-local operations',
    },
    ...activity(),
  ]
  ensure((localStorage.getItem(key) ?? '{}') === current, 'Changed in another tab. Recheck before restoring.')
  // One atomic write includes the undo snapshot, records and audit event.
  if (action === 'Restore') localStorage.removeItem(prefix + 'session')
  localStorage.setItem(key, JSON.stringify(target))
  window.dispatchEvent(new Event('bim-change'))
}
export const currentProfile = () => localStorage.getItem(key) ?? '{}'
