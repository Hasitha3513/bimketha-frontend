import { cashRows, voucher } from './adjustments.ts'
import { staff } from '../admin/assignments.ts'
import { requests } from '../partners/agent.ts'
import { cashMovement, shifts } from '../pos/register.ts'
import { ensure, perform, read, save } from '../../shared/storage.ts'
type Payout = { voucher: string; shift: string; proof: string; at: number }
export const payouts = () => read<Payout[]>('voucherDraws', [])
export function reimbursement(id: string) {
  const r = requests().find((x) => x.id === id && x.state === 'Approved' && x.kind === 'Expense')
  ensure(r, 'Check approved agent expense.')
  return voucher(r.id, 'Agent ' + r.agent, -r.qty, r.note + ' · ' + r.proof)
}
export function disburse(shift: string, id: string, proof: string) {
  const row = cashRows().find((x) => x.id === id)
  ensure(
    staff() === undefined && shifts().some((s) => s.id === shift && s.outlet === 'HQ' && !s.end),
    'Open head office shift required.',
  )
  ensure(
    row?.entry?.status === 'Approved' &&
      row.delta < 0 &&
      proof.trim() &&
      !payouts().some((p) => p.voucher === id),
    'Check approved expense and payout proof.',
  )
  perform('Cash voucher handover', id, () => {
    cashMovement(shift, row.delta, 'Petty cash ' + id + ' · ' + proof)
    save('voucherDraws', [{ voucher: id, shift, proof, at: Date.now() }, ...payouts()])
  })
}
