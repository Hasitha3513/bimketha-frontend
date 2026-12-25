import { ensure, integer, perform, read, save, today, uid } from '../../shared/storage.ts'
import { staff } from '../admin/assignments.ts'
import { validDate } from '../operations/authority.ts'
export const modes = {
  Bonus: ['Disabled', 'Fixed', 'Threshold', 'Progressive'],
  Royalty: ['Disabled', 'Fixed', 'Percent', 'Progressive'],
  Tax: ['Disabled', 'Inclusive', 'Exclusive', 'Exempt'],
}
export type Plan = {
  kind: keyof typeof modes
  mode: string
  start: string
  end: string
  value: number
  threshold: number
  upper: number
}
export type Revision = Plan & { id: string; status: 'Draft' | 'Pending approval' }
export const policies = () => read<Revision[]>('policyPreviews', [])
export function validatePlan(p: Plan) {
  ensure(
    Object.hasOwn(modes, p.kind) &&
      modes[p.kind].includes(p.mode) &&
      validDate(p.start) &&
      validDate(p.end) &&
      p.start <= p.end,
    'Check policy type, option and dates.',
  )
  ensure(
    integer(p.value, 0) && integer(p.upper, 0) && integer(p.threshold, 0),
    'Use whole nonnegative sample inputs.',
  )
  if (['Inclusive', 'Exclusive', 'Percent', 'Progressive'].includes(p.mode))
    ensure(p.value <= 100 && p.upper <= 100, 'Percentage out of range.')
  if (['Progressive', 'Threshold'].includes(p.mode)) ensure(p.threshold > 0, 'Provide the threshold.')
}
export function previewPlan(p: Plan, base: number, asOf = today()) {
  validatePlan(p)
  ensure(integer(base, 0) && validDate(asOf), 'Check sample basis.')
  const effective = p.start <= asOf && asOf <= p.end
  let amount = 0
  if (effective)
    switch (p.mode) {
      case 'Fixed':
        amount = p.value
        break
      case 'Threshold':
        amount = base >= p.threshold ? p.value : 0
        break
      case 'Progressive':
        amount = (Math.min(base, p.threshold) * p.value + Math.max(0, base - p.threshold) * p.upper) / 100
        break
      case 'Percent':
      case 'Exclusive':
        amount = (base * p.value) / 100
        break
      case 'Inclusive':
        amount = (base * p.value) / (100 + p.value)
        break
    }
  amount = Math.round(amount * 100) / 100
  return {
    effective,
    base,
    amount,
    net: p.mode === 'Inclusive' ? base - amount : base,
    total: p.mode === 'Exclusive' ? base + amount : base,
  }
}
export function draft(p: Plan, pending = false) {
  ensure(staff() === undefined, 'Head office only.')
  validatePlan(p)
  const id = uid('CFG')
  perform('Non-posting policy revision', id, () =>
    save('policyPreviews', [{ ...p, id, status: pending ? 'Pending approval' : 'Draft' }, ...policies()]),
  )
  return id
}

type Guidance = { id: string; delivery: string; refund: string; at: number }
export const guidance = () => read<Guidance[]>('guidanceDrafts', [])
export function reviseGuidance(previous: string, delivery: string, refund: string) {
  const list = guidance()
  ensure(staff() === undefined && previous === (list[0]?.id || ''), 'Refresh the draft as head office.')
  ensure(delivery.trim() && refund.trim(), 'Both draft instructions are required.')
  const id = uid('GUIDE')
  perform('Draft delivery and refund guidance', id, () =>
    save('guidanceDrafts', [
      { id, delivery: delivery.trim(), refund: refund.trim(), at: Date.now() },
      ...list,
    ]),
  )
}
