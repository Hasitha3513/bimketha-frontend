import { ensure, integer, operator, perform, read, save, today, uid } from '../../shared/storage.ts'
import { allOrders, withdrawals } from '../orders/fulfillment.ts'
import { availableUnits } from '../inventory/stock.ts'
import { tickets } from '../engagement/service.ts'
import { purchases } from '../warehouse/supply.ts'
import { shifts, drawer } from '../pos/register.ts'
import { aging } from '../finance/operations.ts'
export const sources = [
  'Stock units',
  'Days to expiry',
  'Payment review LKR',
  'Return LKR',
  'Delivery failures',
  'Open tickets',
  'Cash variance LKR',
  'Payout LKR',
  'Days overdue',
] as const
export const actions = ['Create task', 'Request review', 'Open risk case'] as const
export type Rule = {
  id: string
  version: number
  name: string
  source: (typeof sources)[number]
  comparison: 'At most' | 'At least' | 'Equal'
  value: number
  owner: string
  action: (typeof actions)[number]
  start: string
  end: string
  by: string
  state: 'Pending' | 'Active' | 'Paused' | 'Retired' | 'Rejected'
  checked?: string
}
type Draft = Omit<Rule, 'id' | 'version' | 'by' | 'state'>
type Fact = { id: string; label: string; n: number; link: string }
type Job = Fact & {
  key: string
  version: number
  rule: string
  name: string
  owner: string
  action: Rule['action']
  when: number
  status: 'Open' | 'In progress' | 'Resolved'
  who?: string
  notes?: string
}
export const rules = () => read<Rule[]>('rules', [])
export const jobs = () => read<Job[]>('ruleTasks', [])
export function facts(source: Rule['source']): Fact[] {
  switch (source) {
    case 'Stock units':
      return availableUnits(window.BimContent).map((n, i) => ({
        id: 'SKU-' + (i + 1),
        label: window.BimContent.products[i].name[0],
        n,
        link: '#inventory?q=' + encodeURIComponent(window.BimContent.products[i].name[0]),
      }))
    case 'Days to expiry':
      return purchases()
        .filter((x) => x.status === 'Available' && x.left > 0)
        .map((x) => ({
          id: x.id,
          label: x.lot,
          n: (Date.parse(x.expiry) - Date.parse(today())) / 86400000,
          link: '#warehouse',
        }))
    case 'Cash variance LKR':
      return shifts()
        .filter((s) => s.end)
        .map((s) => ({
          id: s.id,
          label: s.outlet,
          n: Math.abs((s.counted || 0) - drawer(s)),
          link: '#pos',
        }))
    case 'Payout LKR':
      return withdrawals()
        .filter((x) => x.status === 'Pending')
        .map((x) => ({ id: x.id, label: x.owner, n: x.amount, link: '#rewards' }))
    case 'Days overdue':
      return aging()
        .filter((d) => d.open && d.state === 'Approved')
        .map((d) => ({ id: d.id, label: d.party, n: d.late, link: '#finance' }))
    case 'Open tickets':
      return [
        {
          id: today(),
          label: 'Customer services',
          n: tickets().filter((x) => x.status === 'Open').length,
          link: '#engagement',
        },
      ]
    default:
      return allOrders()
        .map((x) => x.order)
        .filter((o) =>
          source === 'Payment review LKR'
            ? o.stage === 0
            : source === 'Return LKR'
              ? o.claim?.state === 'Requested'
              : !!o.issue,
        )
        .map((o) => ({
          id: o.id,
          label: o.id,
          n: source === 'Delivery failures' ? 1 : o.amount,
          link: '#orders?q=' + encodeURIComponent(o.id),
        }))
  }
}
export const preview = (d: Draft) =>
  facts(d.source).filter((x) =>
    d.comparison === 'At least'
      ? x.n >= d.value
      : d.comparison === 'At most'
        ? x.n <= d.value
        : x.n === d.value,
  )
const valid = (date: string) =>
  Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date
export function propose(d: Draft, prior?: Rule) {
  const all = rules(),
    id = prior?.id || uid('RULE'),
    versions = all.filter((x) => x.id === id)
  ensure(!prior || versions.some((x) => x.version === prior.version), 'Select a valid revision.')
  ensure(!versions.some((x) => x.state === 'Pending'), 'Review the pending change first.')
  ensure(
    d.name.trim() &&
      d.owner.trim() &&
      sources.includes(d.source) &&
      actions.includes(d.action) &&
      ['At least', 'At most', 'Equal'].includes(d.comparison) &&
      integer(d.value, 0) &&
      valid(d.start) &&
      valid(d.end) &&
      d.start <= d.end,
    'Check name, thresholds, dates and owner.',
  )
  const r: Rule = {
    ...d,
    id,
    version: versions.length + 1,
    by: operator(),
    state: 'Pending',
    checked: undefined,
  }
  perform('Rule submitted', id, () => save('rules', [r, ...all]))
  return r
}
export function setRule(r: Rule, next: 'Active' | 'Paused' | 'Rejected') {
  const all = rules(),
    row = all.find((x) => x.id === r.id && x.version === r.version)
  ensure(row && row.state === r.state, 'Refresh this version.')
  if (row.state === 'Pending') {
    ensure(row.by !== operator() && next !== 'Paused', 'A different operator must review this version.')
    row.checked = operator()
    if (next === 'Active')
      for (const x of all)
        if (x.id === row.id && ['Active', 'Paused'].includes(x.state)) x.state = 'Retired'
  } else
    ensure(
      (row.state === 'Active' && next === 'Paused') || (row.state === 'Paused' && next === 'Active'),
      'Create a new revision.',
    )
  row.state = next
  perform('Rule ' + next, row.id, () => save('rules', all))
}
export function evaluate() {
  const active = rules().filter((x) => x.state === 'Active' && x.start <= today() && x.end >= today())
  if (!active.length) return 0
  const all = jobs(),
    seen = new Set(all.map((j) => j.key)),
    added: Job[] = []
  for (const r of active)
    for (const x of preview(r)) {
      const key = [r.id, r.version, x.id].join('/')
      if (!seen.has(key)) {
        added.push({
          ...x,
          key,
          version: r.version,
          rule: r.id,
          name: r.name,
          owner: r.owner,
          action: r.action,
          when: Date.now(),
          status: 'Open',
        })
        seen.add(key)
      }
    }
  if (added.length)
    perform(
      'Automation tasks',
      String(added.length),
      () => save('ruleTasks', [...added, ...all]),
      'Automation',
    )
  return added.length
}
export function resolve(key: string, notes: string) {
  const list = jobs(),
    j = list.find((x) => x.key === key)
  ensure(j && j.status !== 'Resolved' && notes.trim(), 'Select an open task and enter an update.')
  ensure(j.owner === operator(), 'Switch to the assigned operator.')
  j.status = j.status === 'Open' ? 'In progress' : 'Resolved'
  j.who = operator()
  j.notes = (j.notes ? j.notes + ' · ' : '') + notes.trim()
  perform(j.status, key, () => save('ruleTasks', list))
}
