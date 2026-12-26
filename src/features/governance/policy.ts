import {
  ensure,
  integer,
  perform,
  read,
  save,
  today,
  uid,
  operator,
  transaction,
} from '../../shared/storage.ts'
import { staff } from '../admin/assignments.ts'
import { validDate } from '../operations/authority.ts'

export const modes = {
  Bonus: ['Disabled', 'Fixed', 'Percent', 'Threshold', 'Monthly target', 'Whole amount', 'Progressive'],
  Royalty: ['Disabled', 'Royalty-free', 'Fixed', 'Percent', 'Progressive', 'Combined'],
  Tax: ['Disabled', 'Inclusive', 'Exclusive', 'Exempt', 'Zero rate'],
}
export const sampleBands = () =>
  [0, 100000, 250000, 500000, 1000000].map((from, i) => ({ from, rate: i / 2 }))
export type Plan = {
  kind: keyof typeof modes
  mode: string
  start: string
  end: string
  value: number
  threshold: number
  upper: number
  name?: string
  description?: string
  reference?: string
  member?: string
  outlet?: string
  basis?: 'Eligible' | 'Order total'
  minimum?: number
  cap?: number
  fixed?: number
  bands?: { from: number; rate: number }[]
  scope?: 'All' | 'Category' | 'Product' | 'Invoice'
  target?: string
  period?: 'Monthly' | 'Agreement'
}
export type Revision = Plan & {
  id: string
  status: 'Draft' | 'Pending approval' | 'Approved' | 'Rejected'
  by?: string
  reviewer?: string
  reason?: string
  parent?: string
  version?: number
  decided?: number
}
export const policies = () => read<Revision[]>('policyPreviews', [])
export function terms(r: Revision): Plan {
  const { id, status, by, reviewer, reason, parent, version, decided, ...p } = r
  return p
}
const rate = (n: number) => Number.isFinite(n) && n >= 0 && n <= 100 && Number(n.toFixed(2)) === n
export function validatePlan(p: Plan) {
  ensure(
    Object.hasOwn(modes, p.kind) &&
      modes[p.kind].includes(p.mode) &&
      validDate(p.start) &&
      validDate(p.end) &&
      p.start <= p.end,
    'Check policy type, option and dates.',
  )
  for (const v of [p.name, p.description, p.reference, p.member, p.outlet, p.target])
    ensure(v === undefined || (typeof v === 'string' && v.length <= 240), 'Check the text fields.')
  ensure(!p.period || ['Monthly', 'Agreement'].includes(p.period), 'Check settlement period.')
  ensure(!p.basis || ['Eligible', 'Order total'].includes(p.basis), 'Check sales selection.')
  ensure(
    integer(p.threshold, 0) &&
      integer(p.minimum ?? 0, 0) &&
      integer(p.fixed ?? 0, 0) &&
      integer(p.cap ?? 0, 0) &&
      integer(p.upper, 0),
    'Use whole nonnegative sample inputs.',
  )
  if (['Inclusive', 'Exclusive', 'Percent', 'Progressive', 'Combined', 'Whole amount'].includes(p.mode))
    ensure(rate(p.value) && p.upper <= 100, 'Percentage out of range.')
  else ensure(integer(p.value, 0), 'Use whole nonnegative sample inputs.')
  if (p.kind === 'Royalty' && p.cap) ensure(p.cap >= (p.minimum || 0), 'Maximum is below minimum.')
  if (['Threshold', 'Monthly target'].includes(p.mode) || (p.mode === 'Progressive' && !p.bands))
    ensure(p.threshold > 0, 'Provide the threshold.')
  if (p.mode === 'Whole amount' || p.bands !== undefined) {
    const bands = p.bands
    ensure(
      Array.isArray(bands) && bands.length >= 2 && bands[0]?.from === 0,
      'Start tiers at zero and include another tier.',
    )
    bands.forEach((b, i) =>
      ensure(
        b && integer(b.from, 0) && rate(b.rate) && (!i || b.from > bands[i - 1].from),
        'Use distinct increasing tier starts and rates from 0 to 100.',
      ),
    )
  }
  if (p.kind === 'Tax') {
    ensure(rate(p.value), 'Percentage out of range.')
    ensure(['All', 'Category', 'Product', 'Invoice'].includes(p.scope || 'All'), 'Check tax scope.')
    if (p.scope && p.scope !== 'All') {
      ensure(
        p.target?.trim() && p.target === p.target.trim(),
        'Select the tax assignment without extra spaces.',
      )
      if (p.scope !== 'Invoice') ensure(/^(0|[1-9]\d*)$/.test(p.target), 'Use a catalog assignment.')
    }
  }
}
export const cents = (n: number) => Math.round(n * 100) / 100
export function previewPlan(p: Plan, base: number, asOf = today()) {
  validatePlan(p)
  ensure(integer(base, 0) && validDate(asOf), 'Check sample basis.')
  const effective = p.start <= asOf && asOf <= p.end
  let amount = 0
  if (effective && (p.kind !== 'Bonus' || (base > 0 && base >= (p.minimum || 0)))) {
    switch (p.mode) {
      case 'Fixed':
        amount = p.value
        break
      case 'Monthly target':
      case 'Threshold':
        amount = base >= p.threshold ? p.value : 0
        break
      case 'Whole amount':
      case 'Progressive':
        amount = parts(p, base).reduce((n, b) => n + b.amount, 0)
        break
      case 'Combined':
        amount = (p.fixed || 0) + (base * p.value) / 100
        break
      case 'Percent':
      case 'Exclusive':
        amount = (base * p.value) / 100
        break
      case 'Inclusive':
        amount = (base * p.value) / (100 + p.value)
        break
    }
    if (p.kind === 'Royalty' && !['Disabled', 'Royalty-free'].includes(p.mode))
      amount = Math.max(p.minimum || 0, amount)
    if (p.kind !== 'Tax' && p.cap) amount = Math.min(amount, p.cap)
  }
  amount = cents(amount)
  return {
    effective,
    base,
    amount,
    net: p.mode === 'Inclusive' ? cents(base - amount) : base,
    total: p.mode === 'Exclusive' ? cents(base + amount) : base,
  }
}
export function parts(p: Plan, base: number) {
  const bands = p.bands || [
    { from: 0, rate: p.value },
    { from: p.threshold, rate: p.upper },
  ]
  return bands
    .map(({ from, rate }, i) => {
      const end = bands[i + 1]?.from ?? Infinity
      const units =
        p.mode === 'Whole amount'
          ? base >= from && base < end
            ? base
            : 0
          : Math.max(0, Math.min(base, end) - from)
      return { from, units, rate, amount: (units * rate) / 100 }
    })
    .filter((b) => b.units > 0)
}
export function headOffice() {
  ensure(staff() === undefined, 'Head office only.')
  return operator()
}
export const revisionKey = () => JSON.stringify(policies().map((r) => [r.id, r.version]))
const planKey = (p: Plan) =>
  JSON.stringify(
    Object.entries(p)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b)),
  )
export function draft(p: Plan, pending = false, expected = revisionKey(), parent?: string) {
  return transaction(() => {
    const by = headOffice(),
      list = policies()
    ensure(expected === revisionKey(), 'Revisions changed. Reload before saving.')
    validatePlan(p)
    if (parent)
      ensure(
        list.some((r) => r.id === parent && r.kind === p.kind),
        'Unknown source revision.',
      )
    const status = pending ? 'Pending approval' : 'Draft'
    ensure(
      !list.some(
        (r) =>
          r.status === status &&
          r.kind === p.kind &&
          (r.parent || '') === (parent || '') &&
          planKey(terms(r)) === planKey(p),
      ),
      'Identical revision exists. Open its history.',
    )
    const id = uid('CFG')
    perform('Non-posting policy revision', id, () =>
      save('policyPreviews', [{ ...p, id, status, by, parent, version: 1 }, ...list]),
    )
    return id
  })
}
export function reviewPlan(
  row: Revision,
  next: 'Pending approval' | 'Approved' | 'Rejected',
  reason: string,
) {
  transaction(() => {
    const actor = headOffice(),
      list = policies(),
      r = list.find((x) => x.id === row.id)
    ensure(
      r && r.status === row.status && r.version === row.version && r.by,
      'Stale or legacy revision. Reload or restore a new copy.',
    )
    validatePlan(r)
    if (next === 'Pending approval') {
      ensure(r.status === 'Draft' && actor === r.by, 'Only the original maker can submit a draft.')
      ensure(
        !list.some(
          (other) => other.status === 'Pending approval' && planKey(terms(other)) === planKey(terms(r)),
        ),
        'An identical request is already pending.',
      )
    } else {
      ensure(
        ['Approved', 'Rejected'].includes(next) &&
          r.status === 'Pending approval' &&
          actor !== r.by &&
          ['Reviewer', 'Accounts', 'Manager'].includes(actor),
        'Independent reviewer required.',
      )
      ensure(reason.trim(), 'Enter a review reason.')
      r.reason = reason.trim()
      r.reviewer = actor
      r.decided = Date.now()
    }
    r.status = next
    r.version = (r.version || 0) + 1
    perform('Demo policy ' + next, r.id, () =>
      save('policyPreviews', [r, ...list.filter((x) => x.id !== r.id)]),
    )
  })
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
