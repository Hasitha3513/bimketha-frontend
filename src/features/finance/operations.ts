import { book, journals, raise, trial, type Entry, type AccountKey } from './books.ts'
import { read, save, perform, integer, ensure, today, operator } from '../../shared/storage.ts'
type Doc = {
  id: string
  type: 'Invoice' | 'Bill'
  ref: string
  party: string
  due: string
  amount: number
  tax: number
  centre: string
}
type Allocation = { id: string; doc: string; amount: number; kind: 'Payment' | 'Credit'; tax: number }
type Asset = {
  id: string
  name: string
  cost: number
  residual: number
  months: number
  start: string
  centre: string
}
type Dep = { id: string; asset: string; period: string; amount: number }
type Budget = { centre: string; month: string; limit: number }
const documents = () => read<Doc[]>('finance.documents', [])
const paid = () => read<Allocation[]>('finance.allocations', [])
const assets = () => read<Asset[]>('finance.assets', [])
const deps = () => read<Dep[]>('finance.depreciation', [])
const state = (id: string) => journals().find((x) => x.id === id)?.status
const sum = (list: { amount: number }[]) => list.reduce((a, b) => a + b.amount, 0)
const validDate = (x: string) =>
  /^\d{4}-\d\d-\d\d$/.test(x) &&
  Number.isFinite(Date.parse(x)) &&
  new Date(x).toISOString().slice(0, 10) === x
export function issue(d: Omit<Doc, 'id' | 'tax'>, rate: number) {
  ensure(
    d.ref.trim() &&
      d.party.trim() &&
      d.centre.trim() &&
      validDate(d.due) &&
      integer(d.amount) &&
      integer(rate, 0) &&
      rate <= 100,
    'Check the document, due date and sample tax percentage.',
  )
  ensure(
    !documents().some(
      (x) => state(x.id) !== 'Rejected' && x.ref.trim().toLowerCase() === d.ref.trim().toLowerCase(),
    ),
    'Document reference already exists.',
  )
  const tax = Math.round((d.amount * rate) / 100),
    ar = d.type === 'Invoice'
  ensure((ar || d.type === 'Bill') && integer(d.amount + tax), 'Check type and total.')
  return perform('New ' + d.type, d.ref, () => {
    const id = raise(
      [d.type, d.ref, d.party].join(' · '),
      ar ? 'Receivables' : 'Operating expense',
      ar ? 'Wholesale sales' : 'Supplier payable',
      d.amount + tax,
    )
    save('finance.documents', [{ ...d, id, tax }, ...documents()])
    return id
  })
}
export function aging() {
  return documents().map((d) => {
    const offsets = paid().filter((x) => x.doc === d.id && state(x.id) !== 'Rejected')
    const open = d.amount + d.tax - sum(offsets.filter((x) => state(x.id) === 'Approved'))
    return {
      ...d,
      state: state(d.id),
      open,
      available: d.amount + d.tax - sum(offsets),
      late: Math.max(0, (Date.parse(today()) - Date.parse(d.due)) / 86400000),
    }
  })
}
export function allocatePayment(doc: string, amount: number, kind: Allocation['kind']) {
  const d = aging().find((x) => x.id === doc)
  ensure(
    d?.state === 'Approved' &&
      integer(amount) &&
      amount <= d.available &&
      ['Payment', 'Credit'].includes(kind),
    'Check the unallocated amount, including pending requests.',
  )
  const ar = d.type === 'Invoice',
    cash = kind === 'Payment'
  const prev = paid().filter((x) => x.doc === doc && x.kind === 'Credit' && state(x.id) !== 'Rejected')
  ensure(cash || prev.every((x) => state(x.id) === 'Approved'), 'Resolve the pending credit note first.')
  const tax = cash
    ? 0
    : Math.round(((sum(prev) + amount) * d.tax) / (d.amount + d.tax)) - prev.reduce((n, x) => n + x.tax, 0)
  return perform('Allocation', d.ref, () => {
    const id = raise(
      kind + ' · ' + d.ref,
      ar ? (cash ? 'Bank' : 'Wholesale sales') : 'Supplier payable',
      ar ? 'Receivables' : cash ? 'Bank' : 'Operating expense',
      amount,
    )
    save('finance.allocations', [{ id, doc, amount, kind, tax }, ...paid()])
    return id
  })
}
export function buyAsset(a: Omit<Asset, 'id'>) {
  ensure(
    a.name.trim() &&
      a.centre.trim() &&
      integer(a.cost) &&
      integer(a.residual, 0) &&
      a.cost > a.residual &&
      integer(a.months) &&
      a.months <= a.cost - a.residual &&
      validDate(a.start + '-01') &&
      a.start <= today().slice(0, 7),
    'Check asset, useful life, residual value and first period.',
  )
  return perform('Capital acquisition', a.name, () => {
    const id = raise('Asset · ' + a.name, 'Equipment', 'Bank', a.cost)
    save('finance.assets', [{ ...a, id }, ...assets()])
    return id
  })
}
export function assetReport() {
  return assets().map((a) => {
    const posted = deps().filter((x) => x.asset === a.id && state(x.id) === 'Approved')
    const date = new Date(a.start + '-01T00:00:00Z')
    date.setUTCMonth(date.getUTCMonth() + posted.length)
    const period = date.toISOString().slice(0, 7)
    const value = a.cost - sum(posted)
    const next = Math.round(((a.cost - a.residual) * (posted.length + 1)) / a.months) - sum(posted)
    const due =
      state(a.id) === 'Approved' &&
      posted.length < a.months &&
      period <= today().slice(0, 7) &&
      !deps().some((x) => x.asset === a.id && state(x.id) === 'Pending')
    return { ...a, state: state(a.id), period, next, value, due }
  })
}
export function depreciate(asset: string) {
  const r = assetReport().find((x) => x.id === asset)
  ensure(r?.due && r.value - r.next >= r.residual, 'This period is unavailable or already pending.')
  return perform('Depreciation request', asset, () => {
    const id = raise(
      'Depreciation · ' + r.name + ' · ' + r.period,
      'Depreciation',
      'Accumulated depreciation',
      r.next,
    )
    save('finance.depreciation', [{ id, asset, amount: r.next, period: r.period }, ...deps()])
    return id
  })
}
export const budgets = () => read<Budget[]>('finance.budgets', [])
export function setBudget(centre: string, month: string, limit: number) {
  ensure(
    centre.trim() && validDate(month + '-01') && integer(limit),
    'Enter a centre, period and positive budget.',
  )
  perform('Budget', centre + ' ' + month, () =>
    save('finance.budgets', [
      { centre, month, limit },
      ...budgets().filter((x) => x.month !== month || x.centre !== centre),
    ]),
  )
}
export function periodReport(period: string, centre = '') {
  const list = book().filter(
    (x) =>
      x.at &&
      new Date(x.at + 19800000).toISOString().slice(0, 7) === period &&
      (!centre || centre === (x.centre || 'General')),
  )
  const t = trial(list)
  let received = 0,
    spent = 0
  for (const row of list) {
    const cash = (a: AccountKey) => a === 'Cash' || a === 'Bank'
    if (cash(row.debit) && !cash(row.credit)) received += row.amount
    if (!cash(row.debit) && cash(row.credit)) spent += row.amount
  }
  const plan = budgets()
    .filter((x) => x.month === period && (!centre || centre === x.centre))
    .reduce((n, x) => n + x.limit, 0)
  return { ...t, list, received, spent, plan, remaining: plan - t.expenses }
}
type Match = { ref: string; entry: string; amount: number; by: string }
export const bankLinks = () => read<Match[]>('statementLinks', [])
export function matchBank(text: string) {
  const list = read<string[]>('matches', []),
    links = bankLinks()
  const lines = text
    .trim()
    .split(/\r?\n/)
    .map((row) => row.split(',').map((x) => x.trim()))
  const ledger = book()
  for (const line of lines) {
    const [ref, entry, value] = line,
      amount = Number(value)
    const tx = ledger.find((x) => x.id === entry)
    ensure(
      line.length === 3 &&
        ref &&
        tx &&
        !list.includes(entry) &&
        !links.some((x) => x.ref === ref || x.entry === entry) &&
        integer(Math.abs(amount)) &&
        amount === (tx.debit === 'Bank' ? tx.amount : tx.credit === 'Bank' ? -tx.amount : 0),
      'Check statement reference, journal ID, signed amount and duplicates.',
    )
    links.push({ ref, entry, amount, by: operator() })
    list.push(entry)
  }
  perform('Statement matched', String(lines.length), () => {
    save('statementLinks', links)
    save('matches', list)
  })
}
export function unmatch(entry: string) {
  perform('Reopen statement match', entry, () => {
    save(
      'matches',
      read<string[]>('matches', []).filter((x) => x !== entry),
    )
    save(
      'statementLinks',
      bankLinks().filter((x) => x.entry !== entry),
    )
  })
}
export function splitJournal(row: Entry): Entry[] {
  const a = paid().find((x) => x.id === row.id)
  const doc = documents().find((x) => x.id === (a?.doc || row.id))
  const dep = deps().find((x) => x.id === row.id)
  const asset = assets().find((x) => x.id === (dep?.asset || row.id))
  const centre = doc?.centre || asset?.centre || 'General'
  const tax = a ? a.tax : doc?.tax || 0
  if (!tax) return [{ ...row, centre }]
  const base = { ...row, centre, amount: row.amount - tax }
  const vat = { ...row, centre, id: row.id + '-TAX', amount: tax, detail: 'Tax · ' + row.detail }
  const output = doc?.type === 'Invoice'
  if (output === !!a) vat.debit = output ? 'Taxes due' : 'Recoverable tax'
  else vat.credit = output ? 'Taxes due' : 'Recoverable tax'
  return base.amount ? [base, vat] : [vat]
}
