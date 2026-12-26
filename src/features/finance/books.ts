import {canReview} from '../operations/authority.ts'
import { staff } from '../admin/assignments.ts'
import { splitJournal } from './operations.ts'
import { credits, giftCards } from '../account/services.ts'
import { ensure, integer, operator, perform, read, save, today, uid } from '../../shared/storage.ts'
import { allOrders, withdrawals } from '../orders/fulfillment.ts'
import { journal } from '../inventory/stock.ts'
import { purchases, runs } from '../warehouse/supply.ts'
import { transfers } from '../partners/network.ts'
export const chart = {
  Cash: 'Asset',
  Bank: 'Asset',
  'Bulk stock': 'Asset',
  'Finished goods': 'Asset',
  Receivables: 'Asset',
  Equipment: 'Asset',
  'Accumulated depreciation': 'Asset',
  'Recoverable tax': 'Asset',
  'Store credit': 'Liability',
  'Demo gift cards': 'Liability',
  'Supplier payable': 'Liability',
  'Commission payable': 'Liability',
  'Taxes due': 'Liability',
  Equity: 'Equity',
  'Web sales': 'Revenue',
  'Retail sales': 'Revenue',
  'Wholesale sales': 'Revenue',
  'Operating expense': 'Expense',
  'Packaging loss': 'Expense',
  Commissions: 'Expense',
  Salaries: 'Expense',
  Depreciation: 'Expense',
  'Cost of sales': 'Expense',
} as const
export type AccountKey = keyof typeof chart
export type Entry = {
  centre?: string
  id: string
  at: number
  detail: string
  debit: AccountKey
  credit: AccountKey
  amount: number
}
type Request = Entry & { by: string; status: 'Pending' | 'Approved' | 'Rejected'; checked?: string; reason?:string }
export const journals = () => read<Request[]>('journals', [])
export const closed = () => read('closed', '')
export function raise(detail: string, debit: AccountKey, credit: AccountKey, amount: number) {
  const actor=staff()
  ensure(actor===undefined || actor?.role==='Finance operator','A finance operator must submit journals.')
  ensure(today() > closed(), 'This date is closed for manual posting.')
  ensure(
    integer(amount) &&
      Object.hasOwn(chart, debit) &&
      Object.hasOwn(chart, credit) &&
      debit !== credit &&
      detail.trim(),
    'Check amount, description and accounts.',
  )
  const id = uid('JE')
  perform('Journal submitted', id, () =>
    save('journals', [
      { id, at: Date.now(), by: actor?.id || operator(), amount, detail, debit, credit, status: 'Pending' },
      ...journals(),
    ]),
  )
  return id
}
export function decide(id: string, ok: boolean, reason="") {
  const actor=staff()
  ensure(actor===undefined || actor?.role==='Finance reviewer','A finance reviewer must decide journals.')
  const reviewer=actor?.id || operator()
  const list = journals(),
    row = list.find((x) => x.id === id)
  ensure(
    row?.status === 'Pending' && canReview(id,row.by),
    'A different operator must review this journal.',
  )
  ensure(!ok || today() > closed(), 'This date is closed.')
  row.checked = reviewer
  row.reason=reason.trim()
  row.status = ok ? 'Approved' : 'Rejected'
  row.at = Date.now()
  perform('Journal ' + row.status, id, () => save('journals', list))
}
export function closeThrough(date: string) {
  ensure(staff()===undefined,'Close periods from head office.')
  ensure(
    date > closed() &&
      date <= today() &&
      Number.isFinite(Date.parse(date)) &&
      new Date(date).toISOString().slice(0, 10) === date &&
      !journals().some((x) => x.status === 'Pending'),
    'Resolve all journal requests and choose a later valid date through today.',
  )
  perform('Manual periods closed', date, () => save('closed', date))
}
export function book() {
  const rows: Entry[] = journals()
    .filter((x) => x.status === 'Approved')
    .flatMap(splitJournal)
  function add(id: string, detail: string, at: number, debit: AccountKey, credit: AccountKey, n: number) {
    if (n)
      rows.push({
        id,
        detail,
        at,
        debit: n > 0 ? debit : credit,
        credit: n > 0 ? credit : debit,
        amount: Math.abs(n),
      })
  }
  for (const card of giftCards())
    add(card.id, 'Demo gift card issued', card.at, 'Operating expense', 'Demo gift cards', card.amount)
  for (const credit of credits())
    add(credit.id, credit.reason, credit.at, 'Operating expense', 'Store credit', credit.amount)
  for (const { order: o } of allOrders()) {
    if (![1, 2, 3].includes(o.stage)) continue
    const time = o.at || 0,
      commission = o.benefits?.commission || 0
    const card = o.benefits?.giftCard
    if (card) add(o.id + '-GC', card.id, time, 'Demo gift cards', 'Web sales', card.amount)
    if (o.benefits?.credit)
      add(o.id + '-CR', 'Credit used', time, 'Store credit', 'Web sales', o.benefits.credit)
    add(o.id, 'Web payment', time, 'Bank', 'Web sales', o.amount)
    if (o.stage === 3)
      add(o.id + '-COM', 'Commission', time, 'Commissions', 'Commission payable', commission)
    if (o.claim?.state === 'Refunded') {
      if (card) add(o.id + '-GCR', card.id, o.claim.refundedAt ?? o.claim.at, 'Web sales', 'Demo gift cards', card.amount)
      if (o.benefits?.credit)
        add(o.id + '-RET', 'Credit restored', o.claim.refundedAt ?? o.claim.at, 'Web sales', 'Store credit', o.benefits.credit)
      add(o.id + '-REF', 'Web refund', o.claim.refundedAt ?? o.claim.at, 'Web sales', 'Bank', o.amount)
      if (o.stage === 3)
        add(
          o.id + '-REV',
          'Reverse commission',
          o.claim.refundedAt ?? o.claim.at,
          'Commission payable',
          'Commissions',
          commission,
        )
    }
  }
  for (const j of journal())
    if (j.sale) {
      add(j.id + '-C', j.note, j.at, 'Cash', 'Retail sales', j.sale - (j.electronic || 0))
      add(
        j.id + '-E',
        j.note,
        j.at,
        j.method === 'Store credit' ? 'Store credit' : 'Bank',
        'Retail sales',
        j.electronic || 0,
      )
    }
  for (const p of purchases())
    if (p.status === 'Available') add(p.id, p.supplier, p.at, 'Bulk stock', 'Supplier payable', p.cost)
  for (const r of runs())
    if (['Released', 'Rejected', 'Recalled'].includes(r.status))
      add(
        r.id,
        r.label,
        r.at,
        r.status === 'Rejected' ? 'Packaging loss' : 'Finished goods',
        'Bulk stock',
        r.cost,
      )
  for (const t of transfers())
    if (t.to === 'Trade' && t.state === 'Received')
      add(t.id, 'Trade invoice', 0, 'Receivables', 'Wholesale sales', t.total)
  for (const w of withdrawals())
    if (w.status === 'Paid') add(w.id, 'Commission payout', w.at, 'Commission payable', 'Bank', w.amount)
  return rows.sort((a, b) => b.at - a.at)
}
export function trial(entries = book()) {
  const sums = Object.fromEntries(Object.keys(chart).map((k) => [k, 0])) as Record<AccountKey, number>
  for (const row of entries) {
    sums[row.debit] += row.amount
    sums[row.credit] -= row.amount
  }
  const list = (Object.keys(chart) as AccountKey[]).map((name) => ({
    name,
    kind: chart[name],
    value: sums[name],
  }))
  const total = (kind: string) => list.reduce((v, x) => v + (x.kind === kind ? x.value : 0), 0)
  const result = 0 - total('Revenue') - total('Expense')
  const assets = total('Asset'),
    liabilities = 0 - total('Liability'),
    equity = 0 - total('Equity')
  return {
    list,
    assets,
    liabilities,
    equity,
    result,
    cash: sums.Bank + sums.Cash,
    expenses: total('Expense'),
    sales: 0 - total('Revenue'),
  }
}
