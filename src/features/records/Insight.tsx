import { useState } from 'react'
import { money, Metrics } from '../admin/ui'
import { availableUnits } from '../inventory/stock'
import { allOrders } from '../orders/fulfillment'
import { trial } from '../finance/books'
import { purchases, runs } from '../warehouse/supply'
import { outlets, transfers } from '../partners/network'
import { rows, type Screen } from './directory'
export function Insight({ screen: s }: { screen: Screen }) {
  const [n, units] = useState(10),
    [price, amount] = useState(500),
    [cost, basis] = useState(300),
    [rate, percentage] = useState(5)
  const sales = allOrders(),
    low = availableUnits(window.BimContent)
      .map((n, i) => ({ n, i }))
      .filter((x) => x.n < 10),
    ledger = trial()
  if (s.type === 'calc') {
    const capacity = s.title === 'Capacity calculator',
      commission = s.title.includes('Commission')
    return (
      <section className="panel">
        <div className="form">
          {[
            [capacity ? 'Pack size g' : 'Units', n, units],
            [capacity ? 'Available g' : 'Price per unit', price, amount],
            [capacity ? 'Waste g' : 'Cost per unit', cost, basis],
            ['Commission %', rate, percentage],
          ].map(([label, value, update], i) => (
            <label key={i}>
              {String(label)}
              <input
                type="number"
                value={Number(value)}
                min={0}
                onChange={(e) =>
                  (update as (n: number) => void)(
                    Math.min(i === 3 ? 100 : 1e8, Math.max(+e.target.value, 0)),
                  )
                }
              />
            </label>
          ))}
        </div>
        <output>
          {capacity
            ? n && price >= cost
              ? Math.floor((price - cost) / n) + ' packs · ' + ((price - cost) % n) + ' g left'
              : 'Check weights'
            : commission
              ? 'Commission · ' + money((n * price * rate) / 100)
              : 'Gross sales ' +
                money(n * price) +
                ' · Total cost ' +
                money(n * cost) +
                ' · After commission ' +
                money(n * (price - cost - (price * rate) / 100))}
        </output>
      </section>
    )
  }
  if (s.type === 'ai' || /forecast|reorder suggestions|digital twin/i.test(s.title)) {
    return (
      <section className="panel">
        <h2>Stock planning</h2>
        <p>Based on average units in the latest 10 confirmed orders.</p>
        <label>
          Expected order count
          <input type="number" min={0} value={n} onChange={(e) => units(Math.max(0, +e.target.value))} />
        </label>
        {availableUnits(window.BimContent).map((quantity, i) => {
          const recent = sales
            .filter((x) => [1, 2, 3].includes(x.order.stage) && x.order.claim?.state !== 'Refunded')
            .sort((a, b) => (b.order.at || 0) - (a.order.at || 0))
            .slice(0, 10)
          const expected = Math.ceil(
            (n * recent.reduce((a, x) => a + (x.order.items[i] || 0), 0)) / (recent.length || 1),
          )
          return (
            <p key={i}>
              {window.BimContent.products[i].name[0]} · {quantity} on hand · {expected} forecast ·{' '}
              {Math.max(0, expected - quantity)} short
            </p>
          )
        })}
      </section>
    )
  }
  if (s.type === 'dashboard') {
    const k = s.group
    const values: [string, string | number][] =
      k === 'Bulk & packaging' || k === 'Warehouse & procurement'
        ? [
            ['Received lots', purchases().filter((p) => p.lot).length],
            ['Pack runs', runs().length],
            ['QC pending', runs().filter((x) => x.status === 'Quality review').length],
            ['Low stock', low.length],
          ]
        : k === 'Franchise member' || k === 'Wholesale & distribution'
          ? [
              ['Outlets', outlets().length],
              ['Unquoted', transfers().filter((t) => t.state === 'Requested').length],
              ['In transit', transfers().filter((t) => t.state === 'Sent').length],
              ['Received', transfers().filter((t) => t.state === 'Received').length],
            ]
          : [
              ['Sales', money(ledger.sales)],
              ['Orders', sales.length],
              ['To dispatch', sales.filter((x) => x.order.stage === 1).length],
              ['Low stock', low.length],
            ]
    return <Metrics values={values} />
  }
  if (s.type === 'calendar' || s.type === 'timeline' || s.type === 'kanban') {
    const events = rows(s)
      .filter((x) => x.status !== 'Archived')
      .sort((a, b) => (a.values[1] || '').localeCompare(b.values[1] || ''))
    return (
      <ol className="timeline">
        {events.map((x) => (
          <li key={x.id}>
            {x.values.join(' · ')} <span className="tag">{x.status}</span>
          </li>
        ))}
      </ol>
    )
  }
  if (s.type === 'faq')
    return (
      <>
        {rows(s)
          .filter((x) => x.status === 'Published')
          .map((x) => (
            <details key={x.id} className="panel">
              <summary>{x.values[0]}</summary>
              {x.values[1]}
            </details>
          ))}
      </>
    )
  if (s.type === 'label')
    return (
      <>
        <button onClick={() => print()}>Print labels</button>
        {rows(s)
          .filter((x) => x.status !== 'Archived')
          .map((x) => (
            <section className="panel" key={x.id}>
              <h2>BIM KETHA · {x.values[1]}</h2>
              {x.values[0]} · {x.values[2]} · {x.values[3]}
            </section>
          ))}
      </>
    )
  return null
}
