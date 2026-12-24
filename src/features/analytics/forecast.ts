import { today, read, save, ensure, integer, perform, uid } from '../../shared/storage.ts'
import { allOrders, paid } from '../orders/fulfillment.ts'
import { availableUnits, journal } from '../inventory/stock.ts'
import { outlets } from '../partners/network.ts'
import { facts } from '../automation/rules.ts'
export type Model = {
  horizon: number
  lead: number
  safety: number
  growth: number
  price: number
  channel: string
}
export const defaults: Model = { horizon: 14, lead: 5, safety: 3, growth: 0, price: 0, channel: 'All' }
type Scenario = Model & { id: string; name: string }
export const scenarios = () => read<Scenario[]>('scenarios', [])
export function capture(name: string, m: Model) {
  ensure(
    name.trim() &&
      [m.horizon, m.lead, m.safety].every((x) => integer(x, 0) && x <= 90) &&
      m.horizon > 0 &&
      [m.price, m.growth].every((x) => Number.isInteger(x) && x >= -100 && x <= 300),
    'Choose a name, up to 90 days and changes between −100 and 300%.',
  )
  perform('Scenario', name, () =>
    save('scenarios', [{ ...m, id: uid('PLAN'), name }, ...scenarios().filter((x) => x.name !== name)]),
  )
}
export function predict(daily: number[]) {
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1)
  const active = daily.filter((n) => n > 0).length
  if (!active) return { daily: 0, error: 0, method: 'No sales' }
  const moving = (x: number[]) => mean(x.slice(-7))
  const smooth = (x: number[]) => x.reduce((a, b) => 0.75 * a + 0.25 * b, 0)
  const models = [
    ['Trailing week', moving],
    ['Exponential smoothing', smooth],
    ['Period average', mean],
  ] as const
  // Compare rolling one-day predictions using only dates before each observation.
  const ranked = models
    .map(([method, f]) => ({
      method,
      daily: f(daily),
      error: mean(daily.slice(-7).map((v, i) => Math.abs(v - f(daily.slice(0, daily.length - 7 + i))))),
    }))
    .sort((a, b) => a.error - b.error)
  return ranked[0]
}
export function projection(m: Model) {
  const c = window.BimContent,
    web = allOrders().filter((x) => paid(x.order)),
    moves = journal()
  const reversed = new Set(moves.flatMap((x) => (x.reversed ? [x.reversed] : [])))
  const branches = [
    'HQ',
    ...outlets()
      .filter((x) => x.active)
      .map((x) => x.id),
  ]
  const pools = (
    m.channel === 'All' || m.channel === 'Retail' ? branches : [m.channel === 'Web' ? 'HQ' : m.channel]
  ).map((id) => availableUnits(c, id))
  const day = 86400000,
    start = Date.parse(today()) - 27 * day - 19800000
  return c.products.flatMap((p, i) => {
    if (p.hidden) return []
    const history: number[] = Array(28).fill(0)
    function count(at: number, qty: number) {
      const j = Math.floor((at - start) / day)
      if (j >= 0 && j < 28) history[j] += qty
    }
    if (m.channel === 'Web' || m.channel === 'All')
      for (const { order: o } of web) count(o.at || 0, o.items[i] || 0)
    for (const row of moves)
      if (
        (row.sale || 0) > 0 &&
        !reversed.has(row.id) &&
        (['All', 'Retail'].includes(m.channel) || m.channel === (row.outlet || 'HQ'))
      )
        count(row.at, -(row.units[i] || 0))
    const fit = predict(history)
    const demand = fit.daily * (1 + m.growth / 100),
      sold = history.reduce((a, b) => a + b, 0)
    const stock = pools.reduce((a, b) => a + b[i], 0),
      expected = Math.ceil(demand * m.horizon)
    return [
      {
        sku: i,
        name: p.name[0],
        sold,
        stock,
        history,
        forecast: expected,
        cover: demand ? Math.floor(stock / demand) : null,
        buy: Math.max(0, Math.ceil(demand * (m.lead + m.safety)) - stock),
        sales: Math.round(Math.min(expected, stock) * p.price * (1 + m.price / 100)),
        ...fit,
      },
    ]
  })
}
export function answer(query: string, rows: ReturnType<typeof projection>) {
  const q = query.trim().toLowerCase(),
    selected = rows.filter((r) => q.includes(r.name.toLowerCase()))
  const list = selected.length ? selected : rows
  const best = [...list].sort((a, b) => b.sold - a.sold)[0]
  if (/expir|shelf/.test(q)) {
    const due = facts('Days to expiry').filter((x) => x.n <= 30)
    return due.length
      ? due.map((x) => x.label + ' · ' + x.n + ' days').join(', ')
      : 'No recorded bulk lot with stock expires within 30 days.'
  }
  if (/overdue|debt/.test(q))
    return 'Overdue documents · ' + facts('Days overdue').filter((v) => v.n > 0).length
  if (/payment|review/.test(q)) return 'Payment reviews · ' + facts('Payment review LKR').length
  if (/reorder|short|buy|stock/.test(q))
    return (
      list
        .filter((x) => x.buy > 0)
        .map((x) => x.name + ' · buy ' + x.buy)
        .join(', ') ||
      'No shortfall at the selected lead time and safety level. Check items without sales history separately.'
    )
  if (/sales|top|best|demand/.test(q) || selected.length)
    return best?.sold
      ? best.name +
          ' · ' +
          best.sold +
          ' units sold in 28 days. Forecast ' +
          best.forecast +
          ' units using ' +
          best.method.toLowerCase() +
          '.'
      : 'No matching sales have been recorded in this period.'
  return 'Ask about top sales, stock shortages, payment reviews, overdue bills or expiring lots.'
}
