import { policies, validatePlan, type Revision } from './policy.ts'
import { ensure, read, save, perform, operator } from '../../shared/storage.ts'
import { staff } from '../admin/assignments.ts'

function sanitized(r: Revision) {
  const { kind, mode, value, threshold, upper, start, end, id, status } = r
  const result = { kind, mode, value, threshold, upper, start, end, id, status }
  const optional = [
    'name',
    'description',
    'reference',
    'member',
    'outlet',
    'basis',
    'minimum',
    'cap',
    'fixed',
    'bands',
    'scope',
    'target',
    'period',
    'by',
    'reviewer',
    'reason',
    'parent',
    'version',
    'decided',
  ]
  for (const k of optional) if (Object.hasOwn(r, k)) Object.assign(result, { [k]: r[k as keyof Revision] })
  validatePlan(result)
  ensure(
    /^CFG-[A-F0-9]{8}$/.test(id) && ['Draft', 'Pending approval', 'Approved', 'Rejected'].includes(status),
    'Invalid preview record.',
  )
  return result
}
const digest = async (text: string) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))), (x) =>
    x.toString(16).padStart(2, '0'),
  ).join('')
export async function exportPlan() {
  ensure(staff() === undefined, 'Head office required.')
  const body = JSON.stringify({
    schema: 'BIMKETHA/preview/1',
    at: Date.now(),
    plans: policies().map(sanitized),
  })
  return JSON.stringify({ body, checksum: await digest(body) })
}
export async function inspectPlan(text: string) {
  ensure(text.length <= 1000000, 'Check file size.')
  const { body, checksum } = JSON.parse(text)
  ensure(typeof body === 'string' && (await digest(body)) === checksum, 'Invalid backup checksum.')
  const input = JSON.parse(body)
  ensure(
    input.schema === 'BIMKETHA/preview/1' &&
      Number.isSafeInteger(input.at) &&
      Array.isArray(input.plans) &&
      input.plans.length,
    'Unknown or empty preview backup.',
  )
  const plans: Revision[] = input.plans.map(sanitized)
  ensure(
    JSON.stringify({ schema: input.schema, at: input.at, plans }) === body &&
      new Set(plans.map((r) => r.id)).size === plans.length,
    'Unknown fields or duplicate IDs.',
  )
  const before = JSON.stringify(policies())
  return {
    plans,
    before,
    at: input.at,
    conflicts: plans.filter((r) => policies().some((p) => p.id === r.id)).length,
  }
}
export async function restore(text: string, expected: string) {
  const snapshot = await inspectPlan(text)
  ensure(
    staff() === undefined && expected === snapshot.before && !snapshot.conflicts,
    'Preview changed or conflicting IDs. Use an empty demo profile.',
  )
  const prior = policies()
  ensure(!prior.length, 'Restore only in an empty policy workspace.')
  const plans = snapshot.plans.map((p) => ({
    ...p,
    status: 'Draft',
    by: operator(),
    version: 1,
    reviewer: undefined,
    reason: undefined,
    decided: undefined,
  }))
  perform('Restore demonstration previews', String(plans.length), () => {
    save('previewRollback', { prior, expected: JSON.stringify(plans) })
    save('policyPreviews', plans)
  })
}
export function rollback() {
  const copy = read<{ prior: Revision[]; expected: string } | null>('previewRollback', null)
  ensure(
    staff() === undefined && copy && copy.expected === JSON.stringify(policies()),
    'No unchanged restoration to undo.',
  )
  perform('Undo preview restore', 'preview only', () => {
    save('policyPreviews', copy.prior)
    save('previewRollback', null)
  })
}
