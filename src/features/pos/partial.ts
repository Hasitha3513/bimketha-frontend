import { ensure, integer, perform, read, save, uid } from '../../shared/storage.ts'
import { availableUnits, journal } from '../inventory/stock.ts'
import { shiftAccess, staff } from '../admin/assignments.ts'

type Selection = Record<string, number>
export function evaluateExchange(outlet: string, id: string, returns: Selection, replacements: Selection) {
  const rows = journal()
  const receipt = rows.find((m) => m.id === id && m.outlet === outlet)
  ensure(shiftAccess(outlet, '') && staff()?.role !== 'Cashier', 'Use an outlet manager.')
  ensure(
    receipt?.prices && Number(receipt.sale) > 0 && !rows.some((x) => x.reversed === id),
    'Select an unreversed itemized receipt.',
  )
  const c = window.BimContent
  const available = availableUnits(c, outlet)
  let original = 0,
    count = 0,
    replacement = 0
  for (const [k, n] of Object.entries(returns)) {
    const price = receipt.prices[k]
    ensure(
      integer(n, 0) && n <= -receipt.units[k] && integer(price),
      'Check return units against the original receipt.',
    )
    count += n
    original += n * price
  }
  ensure(
    count && count < Object.values(receipt.units).reduce((total, n) => total - n, 0),
    'Select part of the original bill. Use full exchange for all units.',
  )
  for (const [k, n] of Object.entries(replacements)) {
    ensure(
      String(+k) === k && integer(n, 0) && n <= available[+k] && integer(c.products[+k].price),
      'Check replacement quantities and released stock.',
    )
    replacement += n * c.products[+k].price
  }
  ensure(replacement > 0, 'Select replacement items.')
  return {
    original,
    replacement,
    difference: replacement - original,
    points: receipt.points || 0,
    discount: receipt.discount || 0,
  }
}

type Estimate = {
  key: string
  outlet: string
  receipt: string
  maker: string
  returns: Selection
  replacements: Selection
  quote: ReturnType<typeof evaluateExchange>
  decision?: string
  reason?: string
}
export function estimates(outlet: string, receipt: string) {
  ensure(shiftAccess(outlet, '') && staff()?.role !== 'Cashier', 'Manager access required.')
  return read<Estimate[]>('estimateReviews', []).filter((r) => r.outlet === outlet && r.receipt === receipt)
}
export function submitEstimate(outlet: string, receipt: string, returns: Selection, replacements: Selection) {
  const maker = staff()
  ensure(maker?.role === 'Outlet manager', 'Prepare under the outlet manager preset.')
  ensure(!estimates(outlet, receipt).some((r) => !r.decision), 'Estimate already pending.')
  const quote = evaluateExchange(outlet, receipt, returns, replacements)
  const row = { key: uid('EST'), outlet, receipt, maker: maker.id, returns, replacements, quote }
  perform('Prepare exchange review', row.key, () =>
    save('estimateReviews', [row, ...read<Estimate[]>('estimateReviews', [])]),
  )
  return row.key
}
export function reviewEstimate(key: string, decision: string, reason: string) {
  const list = read<Estimate[]>('estimateReviews', [])
  const row = list.find((r) => r.key === key)
  ensure(
    staff() === undefined &&
      row &&
      !row.decision &&
      ['Accept estimate', 'Reject'].includes(decision) &&
      reason.trim(),
    'Head office decision and evidence required.',
  )
  if (decision === 'Accept estimate') {
    const current = evaluateExchange(row.outlet, row.receipt, row.returns, row.replacements)
    ensure(JSON.stringify(current) === JSON.stringify(row.quote), 'Price changed. Reject and prepare again.')
  }
  row.decision = decision
  row.reason = reason.trim()
  perform('Non-posting estimate review', key, () => save('estimateReviews', list))
}
