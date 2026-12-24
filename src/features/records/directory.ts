import modules from './modules.json' with { type: 'json' }
import { ensure, operator, perform, read, save, uid } from '../../shared/storage.ts'
export interface Module {
  title: string
  type: string
  fields: string[]
}
type Row = {
  id: string
  values: string[]
  status: string
  by?: string
  version?: number
  at?: number
  reviewer?: string
  reason?: string
}
const sections: Record<string, Module[]> = modules
export const groups = Object.keys(sections)
export const directory = groups.flatMap((group, i) =>
  sections[group].map((m, n) => ({
    ...m,
    group,
    key: group + ' / ' + m.title,
    id: 'UX-' + String(i + 5).padStart(2, '0') + '-' + String(n + 1).padStart(3, '0'),
  })),
)
export type Screen = (typeof directory)[number]
const defaults: Record<string, string[]> = {
  dashboard: ['Metric', 'Target', 'Review date'],
  rewards: ['Member', 'Programme', 'Points'],
  shop: ['Product', 'Price', 'Valid from'],
  calc: ['Scenario', 'Amount', 'Quantity'],
  cart: ['Reference', 'Product', 'Units'],
  kanban: ['Lead', 'Contact alias', 'Follow up date'],
  calendar: ['Event', 'Date', 'Owner'],
  ledger: ['Reference', 'Amount', 'Date', 'Notes'],
  media: ['Asset title', 'Campaign', 'Usage rights'],
  map: ['Region', 'District', 'Town', 'Responsible team'],
  academy: ['Course', 'Participant', 'Due date'],
  ai: ['Question', 'Decision', 'Follow up date'],
  inventory: ['SKU', 'Units', 'Location', 'Reason'],
  pos: ['Outlet', 'Terminal', 'Operator'],
  timeline: ['Event', 'Date', 'Details'],
  story: ['Title', 'Message'],
  login: ['Terminal', 'Operator alias'],
  register: ['Member alias', 'Reference'],
  checkout: ['Bill', 'Amount', 'Payment type'],
  payment: ['Receipt', 'Amount', 'Payment method'],
  receipt: ['Reference', 'Amount', 'Issued date'],
  success: ['Reference', 'Result'],
  failure: ['Reference', 'Reason', 'Retry date'],
  batch: ['Batch', 'Supplier', 'Weight', 'Expiry date'],
  bom: ['Product', 'Grams per pack', 'Units', 'Material'],
  pack: ['Batch', 'Units', 'Waste'],
  quality: ['Batch', 'Inspection', 'Inspector', 'Findings'],
  recall: ['Lot', 'Reason', 'Owner', 'Due date'],
  label: ['Batch', 'Product', 'Pack size', 'Expiry date'],
  approval: ['Reference', 'Requested change', 'Reason'],
  customer: ['Member', 'Reference', 'Details'],
  rules: ['Policy', 'Condition', 'Result', 'Effective date'],
  cms: ['Title', 'Content', 'Publish date'],
  faq: ['Question', 'Answer', 'Category'],
}
export const labels = (m: Module) => [...new Set(m.fields.length ? m.fields : defaults[m.type] || [])]
export const rows = (s: Screen) => read<Row[]>('register.' + s.key, [])
const chains: Record<string, string[]> = {
  kanban: ['New', 'Contacted', 'Qualified', 'Won'],
  calendar: ['Scheduled', 'In progress', 'Completed'],
  approval: ['Draft', 'In review', 'Approved'],
  quality: ['Pending', 'Inspected', 'Released'],
  recall: ['Reported', 'Quarantined', 'Investigating', 'Closed'],
  rules: ['Draft', 'In review', 'Active'],
  media: ['Draft', 'In review', 'Published'],
  cms: ['Draft', 'In review', 'Published'],
  ledger: ['Draft', 'In review', 'Posted'],
  payment: ['Pending', 'In review', 'Settled'],
  failure: ['Reported', 'Retrying', 'Resolved'],
  batch: ['Received', 'Inspected', 'Released'],
  pack: ['Planned', 'Reserved', 'Packed', 'Released'],
  academy: ['Enrolled', 'Studying', 'Completed'],
  inventory: ['Requested', 'In review', 'Posted'],
  timeline: ['Open', 'In progress', 'Resolved'],
  faq: ['Draft', 'Published'],
}
export function flow(s: Module) {
  if (/ticket|privacy request|case review|support inbox/i.test(s.title))
    return ['Open', 'Assigned', 'In progress', 'Resolved']
  if (/agreement|verification|withdrawal|purchase order|approval/i.test(s.title)) return chains.approval
  return chains[s.type] || ['Open', 'In progress', 'Complete']
}
export function upsert(s: Screen, input: string[], prior?: Row) {
  const values = input.map((x) => x.trim()),
    list = rows(s),
    existing = prior && list.find((x) => x.id === prior.id)
  ensure(
    values[0] && values.every((x) => x.length <= 240) && values.length === labels(s).length,
    'Check all fields.',
  )
  if (prior)
    ensure(
      existing &&
        (existing.version || 0) === (prior.version || 0) &&
        [flow(s)[0], 'Rejected', 'Open'].includes(existing.status),
      'The record is locked or has changed.',
    )
  const row: Row = {
    id: prior?.id || uid('R'),
    by: operator(),
    at: Date.now(),
    status: flow(s)[0],
    values,
    version: (existing?.version || 0) + 1,
  }
  perform('Save · ' + s.title, row.id, () =>
    save('register.' + s.key, [row, ...list.filter((x) => x.id !== row.id)]),
  )
  return row.id
}
export function transition(
  s: Screen,
  row: Row,
  action: 'next' | 'reject' | 'archive' | 'restore',
  reason = '',
) {
  const list = rows(s),
    r = list.find((x) => x.id === row.id),
    steps = flow(s)
  ensure(r && r.version === row.version, 'Refresh the record.')
  const i = steps.indexOf(r.status),
    review = r.status === 'In review'
  if (action === 'archive') {
    ensure(
      !review && r.status !== 'Archived' && !['Posted', 'Settled'].includes(r.status),
      'This record cannot be archived.',
    )
    r.reason = r.status
    r.status = 'Archived'
  } else if (action === 'restore') {
    ensure(r.status === 'Archived', 'This record is active.')
    r.status = r.reason || steps[0]
    delete r.reason
  } else {
    ensure(!review || operator() !== r.by, 'Use a different reviewer.')
    if (action === 'reject') {
      ensure(review && reason.trim(), 'A review reason is required.')
      r.reason = reason
      r.status = 'Rejected'
    } else {
      ensure(
        i !== steps.length - 1 && r.status !== 'Archived' && r.status !== 'Rejected',
        'This workflow is already closed.',
      )
      r.status = steps[i + 1]
    }
    if (review) r.reviewer = operator()
  }
  r.at = Date.now()
  r.version = (r.version || 0) + 1
  perform(s.title + ' · ' + r.status, r.id + ' ' + reason, () => save('register.' + s.key, list))
}
export function route(s: Screen) {
  const x = s.title.toLowerCase()
  if (s.type === 'ai' || /forecast|digital twin|simulator|reorder suggestions|planner|analytics/.test(x))
    return '#analytics'
  if (/automation|risk case|fraud|approval policies/.test(x)) return '#automation'
  if (/payroll|attendance|employment|employee/.test(x)) return '#people'
  if (/website|cms|seo/.test(x)) return '?studio=site'
  if (/offer|promotion|campaign|coupon/.test(x)) return '?studio=offers'
  if (/catalog|variants|price list|pricing/.test(x)) return '?studio=catalog'
  if (/audit|approval center|backup|health|continuity|security|configuration|feature flags/.test(x))
    return '#governance'
  if (/subscription|ticket|support|training|course|quiz|academy|certificate|messaging|privacy/.test(x))
    return '#engagement'
  if (s.group === 'Outlet POS' || /\bpos\b|cashier|terminal|shift/.test(x)) return '#pos'
  if (/withdraw|commission|referral|payout|loyalty|membership tiers|attribution/.test(x)) return '#rewards'
  if (
    s.group === 'Finance & settlement' ||
    /expenses|receivable|payable|profit|invoice|royalt|liability|settlement|financial/.test(x)
  )
    return '#finance'
  if (/customer 360|identity/.test(x)) return '#customers'
  if (
    s.group === 'Delivery & fulfillment' ||
    /refund|return|order routing|orders command|payment|fulfillment/.test(x)
  )
    return '#orders'
  if (/supplier|procurement|receiving|requisition|quality receiving/.test(x)) return '#warehouse'
  if (s.group === 'Bulk & packaging') return '#packaging'
  if (s.group === 'Warehouse & procurement' || /inventory|stock availability/.test(x)) return '#inventory'
  if (/report|analytics|performance|forecast|executive|target|simulator/.test(x)) return '#reports'
  if (
    /agent|outlet|franchise/.test(x) ||
    ['Marketing agent', 'Franchise member', 'Wholesale & distribution'].includes(s.group)
  )
    return '#applications'
  return '#overview'
}
