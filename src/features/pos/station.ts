import { ensure, integer, perform, save, read } from '../../shared/storage'
import { journal } from '../inventory/stock'
import { pendingSales, reconcileSale } from './register'
export function findScan(
  input: string,
  catalog: { hidden?: boolean }[],
  lots: { code: string; sku: number }[],
) {
  let code = input.trim()
  try {
    code = new URL(code).searchParams.get('batch') || ''
  } catch {}
  const match = /^SKU[- ]?(\d+)$/i.exec(code)
  const ids = match
    ? [Number(match[1]) - 1]
    : [
        ...new Set(
          lots.filter((l) => code && l.code.toUpperCase() === code.toUpperCase()).map((l) => l.sku),
        ),
      ]
  ensure(
    ids.length === 1 && catalog[ids[0]] && !catalog[ids[0]].hidden,
    'Unknown or ambiguous code. Use the SKU printed on the pack.',
  )
  return ids[0]
}
export function weigh(gross: number, tare: number, size: number) {
  ensure(
    integer(gross) && integer(tare, 0) && gross > tare && integer(size),
    'Check scale and pack weights.',
  )
  ensure((gross - tare) % size === 0, 'Net weight must equal whole packs.')
  return (gross - tare) / size
}
export const reversals = () =>
  new Set(
    journal()
      .map((x) => x.reversed)
      .filter(Boolean),
  )
export function reviewBatch(outlet: string) {
  const reversed = reversals()
  const list = pendingSales().filter((x) => x.outlet === outlet && !reversed.has(x.id))
  ensure(list.length, 'No unreversed receipts to reconcile.')
  perform('Review offline sales', outlet, () => {
    for (const sale of list) reconcileSale(sale.id)
  })
}
export function testDrawer(device: string) {
  perform('Drawer test (simulation)', device, () =>
    save('drawerTests.' + device, read('drawerTests.' + device, 0) + 1),
  )
}
