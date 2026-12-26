import { ensure, integer, perform, save, read, operator, uid } from '../../shared/storage'
import { dispatchCheck, lotStock } from '../inventory/lots'
import { journal } from '../inventory/stock'
import { runs, purchases } from '../warehouse/supply'
export function lookupBatch(code: string) {
  const run = runs().find(
    (r) =>
      r.label.toLowerCase() === code.trim().toLowerCase() && ['Released', 'Recalled'].includes(r.status),
  )
  const purchase = purchases().find((p) => p.id === run?.parent)
  if (!run || !purchase) return
  const release = journal().find(m => m.batch?.output === run.label && m.units[run.sku] > 0)
  const eligible = dispatchCheck(window.BimContent)
  return {
    sku: run.sku,
    code: run.label,
    source: purchase.lot,
    expiry: purchase.expiry,
    size: run.size,
    blocked:
      run.status === 'Recalled' ||
      !eligible({ sku: run.sku, code: run.label, batchId: release?.id, expiry: purchase.expiry, quantity: run.count }),
  }
}
export function printable() {
  const c = window.BimContent
  const eligible = dispatchCheck(c)
  const recalled = new Set(runs().filter(r => r.status === 'Recalled').map(r => r.label))
  return lotStock(c).filter(l => eligible(l) && !recalled.has(l.code))
}
export type Design = { width: number; heading: string; price: boolean; accent: string }
type Job = {
  id: string
  at: number
  operator: string
  design: Design
  sku: number
  code: string
  copies: number
  reason: string
}
export const jobs = () => read<Job[]>('printJobs', [])
export function requestPrint(sku: number, code: string, copies: number, design: Design, reason: string) {
  const row = printable().find((x) => x.sku === sku && x.code === code)
  ensure(
    row && integer(copies) && copies <= Math.min(row.quantity, 100),
    'Check stock, expiry and copy count (up to 100).',
  )
  ensure(
    design.heading.trim() &&
      design.heading.length <= 50 &&
      [50, 70, 100].includes(design.width) &&
      /^#[0-9a-f]{6}$/i.test(design.accent),
    'Check the name, size and ink colour.',
  )
  const list = jobs()
  ensure(!list.some((j) => j.code === code && j.sku === sku) || reason.trim(), 'Enter a reprint reason.')
  const job = { id: uid('PRINT'), operator: operator(), at: Date.now(), sku, code, design, copies, reason }
  perform('Label print requested', job.id + ' · ' + code, () => {
    save('printJobs', [job, ...list])
    save('labelDesign', design)
  })
}
