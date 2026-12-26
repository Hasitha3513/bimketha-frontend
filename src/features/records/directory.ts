import { recheck } from './links.ts'
import { assess, type Outcome, type Input, validate, field } from './policies/checks.ts'
import { policies } from './policies/index.ts'
import modules from './modules.json' with { type: 'json' }
import { ensure, operator, perform, read, save, transaction, uid } from '../../shared/storage.ts'
export interface Module {
  title: string
  type: string
  fields: string[]
  tool: string
  task: string
  proof: string
}
export type Row = {
  assessment?: Outcome
  policyVersion?: number
  posting?: { ref: string; label: string; at: number; by: string }
  reference?: string
  id: string
  values: string[]
  status: string
  by?: string
  version?: number
  at?: number
  reviewer?: string
  archivedFrom?: string
  reason?: string
  owner?: string
  due?: string
  proof?: string
  history?: { by: string; at: number; status: string; note: string }[]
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
export const baseLabels = (m: Module) => [...new Set(m.fields.length ? m.fields : defaults[m.type] || [])]
export function inputs(s: Screen): Input[] {
  const policy = policies[s.id]
  ensure(policy, 'No decision rule for ' + s.id)
  const base = baseLabels(s)
  const names = [...new Set([...base, ...policy.inputs.map((i) => i.label)])]
  return names.map(
    (label) =>
      policy.inputs.find((i) => i.label === label) ||
      field(
        label,
        /date|birthday|^expiry$|^last purchase$/i.test(label)
          ? 'date'
          : /^(units|quantity|points|attempts|transactions|orders|visits|outlets|planned units|stock|members|pack requirement|available stock|active sensors|active sessions|queue depth|certificates|rejected units)$/i.test(
                label,
              )
            ? 'zero'
            : /^(amount|price|weight|cost|rate|grams per pack|waste|total|sales|revenue|current price|investment|eligible value|available commission|pending commission|unit price|stock value|purchase price|retail price|opening cash|inventory value|order amount|commission|outstanding balance|average basket|budget|incentive)$/i.test(
                  label,
                )
              ? 'money'
              : 'text',
      ),
  )
}
export const labels = (s: Screen) => inputs(s).map((f) => f.label)
export const required = (s: Screen, input: Input, i: number) =>
  i < 2 || policies[s.id].inputs.includes(input)
export function checkRecord(s: Screen, values: string[], reference?: string) {
  const spec = inputs(s)
  ensure(values.length === spec.length, 'Review the current fields before continuing.')
  spec.forEach((input, i) => {
    if (required(s, input, i) || values[i]) validate(input, values[i])
  })
  const names = spec.map((f) => f.label)
  const v = (name: string) => values[names.indexOf(name)]?.trim()
  const outcome = assess(policies[s.id], names, values)
  if (!outcome.allowed) return outcome
  if (s.id === 'UX-15-002' && !v('Response'))
    return { allowed: false, summary: 'Enter your response before resolving the ticket.' }
  if (reference && s.id === 'UX-09-007' && Number(v('Ordered kg')) !== Number(v('Received kg')))
    return { allowed: false, summary: 'This purchase requires a full receipt.' }
  return outcome
}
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
// Only the initial stage is an editable open entry. Preserve case, order,
// owner, source and deadline. Trim legacy input just as on a new save.
function openKey(row: Row) {
  return JSON.stringify([row.reference, row.owner, row.due || '', row.values.map(value => value.trim())])
}

function checkOpen(list: Row[], initial: string, row: Row) {
  if (row.status !== initial) return
  const key = openKey(row)
  const other = list.find(x => x.id !== row.id && x.status === initial && openKey(x) === key)
  if (other) throw Error('An identical open entry exists. Edit or archive ' + other.id + ' before retrying.')
}

// Report pre-existing conflicts without rewriting the archive or picking a winner.
export function conflictingIds(list: Row[], initial: string) {
  const first = new Map<string, string>()
  const conflicts = new Set<string>()
  for (const row of list) {
    if (row.status !== initial) continue
    const key = openKey(row)
    const prior = first.get(key)
    if (prior) conflicts.add(prior).add(row.id)
    else first.set(key, row.id)
  }
  return conflicts
}

export function upsert(
  s: Screen,
  input: string[],
  prior?: Row,
  owner = operator(),
  due = '',
  reference?: string,
) {
  return transaction(() => {
    const values = input.map((x) => x.trim()),
      list = rows(s),
      existing = prior && list.find((x) => x.id === prior.id)
    ensure(
      values[0] && values.every((x) => x.length <= 240) && values.length === labels(s).length,
      'Check all fields.',
    )
    recheck(s, reference, labels(s), values)
    const assessment = checkRecord(s, values, reference)
    if (due) validate(field('Due date', 'date'), due)
    if (prior)
      ensure(
        existing &&
          (existing.version || 0) === (prior.version || 0) &&
          [flow(s)[0], 'Rejected', 'Open'].includes(existing.status),
        'The record is locked or has changed.',
      )
    ensure(
      ['Reviewer', 'Manager', 'Accounts'].includes(owner) && (!due || /^\d{4}-\d{2}-\d{2}$/.test(due)),
      'Check owner and due date.',
    )
    const row: Row = {
      reference,
      policyVersion: 1,
      assessment,
      owner,
      due,
      history: [
        ...(existing?.history || []),
        { at: Date.now(), by: operator(), status: flow(s)[0], note: existing ? 'Revised' : 'Created' },
      ],
      id: prior?.id || uid('R'),
      by: operator(),
      at: Date.now(),
      status: flow(s)[0],
      values,
      version: (existing?.version || 0) + 1,
    }
    checkOpen(list, flow(s)[0], row)
    perform('Save · ' + s.title, row.id, () =>
      save('register.' + s.key, [row, ...list.filter((x) => x.id !== row.id)]),
    )
    return row.id
  })
}
export function transition(
  s: Screen,
  row: Row,
  action: 'next' | 'reject' | 'archive' | 'restore' | 'revise',
  reason = '',
) {
  return transaction(() => {
    const list = rows(s),
      r = list.find((x) => x.id === row.id),
      steps = flow(s)
    ensure(r && r.version === row.version, 'Refresh the record.')
    const i = steps.indexOf(r.status),
      review = r.status === 'In review'
    if (action === 'revise') {
      ensure(
        !r.posting && i > 0 && i < steps.length - 1 && operator() === r.by,
        'Only the maker can withdraw an unfinished review.',
      )
      r.status = steps[0]
      delete r.reviewer
      delete r.proof
      reason = 'Returned for correction'
    } else if (action === 'archive') {
      ensure(
        !review && r.status !== 'Archived' && !['Posted', 'Settled'].includes(r.status),
        'This record cannot be archived.',
      )
      r.archivedFrom = r.status
      r.status = 'Archived'
    } else if (action === 'restore') {
      ensure(r.status === 'Archived', 'This record is active.')
      // Older archives stored the originating stage in the reason field.
      r.status = r.archivedFrom || r.reason || steps[0]
      if (!r.archivedFrom) delete r.reason
      delete r.archivedFrom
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
        recheck(s, r.reference, labels(s), r.values)
        const result = checkRecord(s, r.values, r.reference)
        ensure(result.allowed, result.summary)
        r.policyVersion = 1
        r.assessment = result
        if (i === steps.length - 2) {
          ensure(reason.trim() && reason.length <= 180, 'Complete the final check · ' + s.proof)
          r.proof = reason.trim()
        }
        r.status = steps[i + 1]
      }
      if (review) r.reviewer = operator()
    }
    checkOpen(list, steps[0], r)
    r.at = Date.now()
    r.history = [...(r.history || []), { by: operator(), at: r.at, status: r.status, note: reason.trim() }]
    r.version = (r.version || 0) + 1
    perform(s.title + ' · ' + r.status, r.id + ' ' + reason, () => save('register.' + s.key, list))
  })
}
export function route(s: Screen) {
  return ['site', 'catalog', 'offers', 'insights', 'features'].includes(s.tool)
    ? '?studio=' + s.tool
    : '#' + s.tool
}
