export type SaleLine = { product: number; kind: 'percent' | 'fixed'; amount: number }
export type SaleEvent = {
  popup: boolean
  version: number
  id: string
  label: string[]
  on: boolean
  start: string
  end: string
  lines: SaleLine[]
}
type SaleState = {
  flashSales: SaleEvent[]
  products: { price: number; name: string[]; hidden?: boolean }[]
  club?: { lots?: { status: string; expiry?: string }[] }
}
export type SalePrice = {
  i: number
  original: number
  price: number
  discount: number
  sale: SaleEvent
  line: SaleLine
}

// Calendar and pricing shared by the inventory editor and the storefront.
export const Sales = (() => {
  const stamp = (value: string) =>
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) ? Date.parse(value + ':00+05:30') : NaN
  const local = (ms: number) => new Date(ms + 19800000).toISOString().slice(0, 16)
  const validTime = (value: string) => Number.isFinite(stamp(value)) && local(stamp(value)) === value
  const active = (sale: Pick<SaleEvent, 'start' | 'end' | 'on'>, ms: number) =>
    sale.on && (!sale.start || stamp(sale.start) <= ms) && (!sale.end || ms < stamp(sale.end))
  const demo = (): SaleEvent => ({
    id: 'harvest',
    label: ['Island favourites', 'දිවයිනේ ප්‍රියතම රස', 'தீவின் விருப்பங்கள்'],
    on: true,
    popup: true,
    version: 1,
    start: '2026-12-24T00:00',
    end: '2027-01-01T00:00',
    lines: (
      [
        [0, 'percent', 20],
        [6, 'fixed', 250],
        [10, 'percent', 15],
        [7, 'fixed', 180],
      ] as [number, SaleLine['kind'], number][]
    ).map(([product, kind, amount]) => ({ product, kind, amount })),
  })
  function reason(data: SaleState, i: number, ms: number) {
    const product = data.products[i],
      lot = data.club?.lots?.[i]
    if (!product || product.hidden) return 'Hidden'
    if (lot?.status === 'hold') return 'Batch on hold'
    if (lot?.expiry && lot.expiry < local(ms).slice(0, 10)) return 'Batch expired'
    return ''
  }
  function saved(price: number, line: SaleLine) {
    const amount = line.amount
    if (!Number.isSafeInteger(amount) || amount <= 0 || !Number.isSafeInteger(price)) return 0
    const n =
      line.kind === 'percent' ? Math.round((price * amount) / 100) : line.kind === 'fixed' ? amount : 0
    return n > 0 && n < price ? n : 0
  }
  function validate(data: SaleState) {
    for (const sale of data.flashSales) {
      if (!sale.label[0]?.trim()) return 'Name each flash sale in English.'
      if (!validTime(sale.start) || !validTime(sale.end) || sale.start >= sale.end)
        return 'Set a valid start and later end time for ' + sale.label[0] + '.'
      if (sale.on && !sale.lines.length) return 'Choose at least one product for ' + sale.label[0] + '.'
      const seen = new Set()
      for (const line of sale.lines) {
        const p = data.products[line.product]
        if (!p || seen.has(line.product)) return 'Check the product selection for ' + sale.label[0] + '.'
        seen.add(line.product)
        if (!saved(p.price, line))
          return (
            'Check ' +
            p.name[0] +
            ' in ' +
            sale.label[0] +
            '. The discount and sale price must both be at least Rs. 1.'
          )
      }
    }
    return ''
  }
  // Resolve once per product. On equal savings the first sale keeps priority.
  function offers(data: SaleState, ms: number, idx = (i: number) => i, preview = '') {
    const map = new Map<number, SalePrice>()
    for (const sale of data.flashSales) {
      if (preview ? sale.id !== preview : !sale.end || !active(sale, ms)) continue
      for (const line of sale.lines) {
        const n = line.product,
          i = idx(n)
        if (reason(data, n, ms)) continue
        const original = data.products[n].price,
          discount = saved(original, line)
        if (discount > (map.get(i)?.discount || 0))
          map.set(i, { i, original, price: original - discount, discount, sale, line })
      }
    }
    return map
  }
  function savings(map: Map<number, SalePrice>, items: Record<string, number>, copies = 1) {
    const lines = []
    for (const [key, n] of Object.entries(items)) {
      const offer = map.get(+key)
      if (!offer || n <= 0) continue
      lines.push({
        i: +key,
        qty: n * copies,
        unit: offer.price,
        original: offer.original,
        discount: offer.discount * n * copies,
        sale: offer.sale.id,
      })
    }
    return { lines, discount: lines.reduce((a, l) => a + l.discount, 0) }
  }
  return { stamp, local, active, validTime, demo, reason, saved, validate, offers, savings }
})()
