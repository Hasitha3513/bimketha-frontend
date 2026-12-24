import { useState } from 'react'
import { Metrics, Grid, money, Export } from '../admin/ui'
import { useNotice } from '../admin/controls'
import { defaults, projection, capture, scenarios, answer } from './forecast'
import { outlets } from '../partners/network'
export function Analytics() {
  const [model, set] = useState(defaults),
    [title, name] = useState(''),
    [q, ask] = useState('Top sales'),
    [compare, choose] = useState('')
  const rows = projection(model),
    { notice, run } = useNotice(),
    saved = scenarios(),
    other = saved.find((s) => s.id === compare)
  const revenue = (data: typeof rows) => data.reduce((a, x) => a + x.sales, 0)
  const previous = other ? projection(other) : null
  const history = Array.from({ length: 28 }, (_, i) => rows.reduce((a, r) => a + r.history[i], 0))
  const max = Math.max(...history, 1)
  return (
    <>
      <Metrics
        values={[
          ['Sold · 28 days', history.reduce((a, b) => a + b, 0)],
          ['Expected demand', rows.reduce((a, b) => a + b.forecast, 0)],
          ['To reorder', rows.reduce((a, b) => a + b.buy, 0)],
          ['Sales at list prices', money(revenue(rows))],
        ]}
      />
      <section className="panel">
        <div className="line">
          <h2>Units sold · last 28 days</h2>
          <span>Peak {Math.max(...history)}</span>
        </div>
        <svg
          style={{ width: '100%', maxHeight: 165 }}
          viewBox="0 0 560 110"
          role="img"
          aria-label={'Daily sales oldest first ' + history.join(', ')}
        >
          {history.map((n, i) => (
            <rect
              key={i}
              x={i * 20}
              y={105 - (95 * n) / max}
              width={15}
              height={2 + (95 * n) / max}
              rx="2"
              fill={i >= 21 ? '#bb8a32' : 'var(--accent)'}
            >
              <title>
                {27 - i} days ago · {n} units
              </title>
            </rect>
          ))}
        </svg>
        <p>
          Confirmed web orders and completed till sales after refunds. Today is a partial day. Forecasts
          compare three local models using the last seven days of one-day prediction errors.
        </p>
      </section>
      <section className="panel form">
        <h2>What if</h2>
        <label>
          Scope
          <select value={model.channel} onChange={(e) => set({ ...model, channel: e.target.value })}>
            {['All', 'Web', 'Retail', 'HQ'].map((x) => (
              <option key={x}>{x}</option>
            ))}
            {outlets()
              .filter((o) => o.active)
              .map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
          </select>
        </label>
        {(['horizon', 'lead', 'safety', 'growth', 'price'] as const).map((key, i) => (
          <label key={key}>
            {['Forecast days', 'Lead days', 'Safety days', 'Demand change %', 'Price change %'][i]}
            <input
              type="number"
              value={model[key]}
              onChange={(e) =>
                set({
                  ...model,
                  [key]: Math.max(
                    i >= 3 ? -100 : i === 0 ? 1 : 0,
                    Math.min(i >= 3 ? 300 : 90, Math.floor(+e.target.value)),
                  ),
                })
              }
            />
          </label>
        ))}
        <label>
          Scenario name
          <input value={title} onChange={(e) => name(e.target.value)} />
        </label>
        <button onClick={() => run(() => capture(title, model))}>Save scenario</button>
        <button
          onClick={() => {
            set(defaults)
            choose('')
            name('')
          }}
        >
          Reset
        </button>
        <label>
          Compare with
          <select value={compare} onChange={(e) => choose(e.target.value)}>
            <option value="">Select a scenario</option>
            {saved.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        {other && previous && (
          <>
            <button
              onClick={() => {
                set(other)
                name(other.name)
              }}
            >
              Load
            </button>
            <strong>Revenue difference · {money(revenue(rows) - revenue(previous))}</strong>
          </>
        )}
      </section>
      {notice}
      <section className="panel">
        <h2>Operations assistant</h2>
        <p>Local data only. Ask about a product, overdue bills, stock, payment reviews or expiring lots.</p>
        <input
          style={{ width: '100%' }}
          aria-label="Question"
          value={q}
          onChange={(e) => ask(e.target.value)}
        />
        <p role="status">{answer(q, rows)}</p>
      </section>
      <div className="line">
        <h2>Demand by product</h2>
        <Export
          name="forecast"
          rows={[
            ['Product', 'History', 'Demand', 'Available', 'Order', 'Model', 'Daily error'],
            ...rows.map((x) => [x.name, x.sold, x.forecast, x.stock, x.buy, x.method, x.error.toFixed(2)]),
          ]}
        />
      </div>
      <Grid head={['Product', 'Sold', 'Stock', 'Forecast', 'Days cover', 'Reorder', 'Model', 'Mean error']}>
        {rows.map((r) => (
          <tr key={r.sku}>
            <td>{r.name}</td>
            <td>{r.sold}</td>
            <td>{r.stock}</td>
            <td>{r.forecast}</td>
            <td>{r.cover ?? '—'}</td>
            <td>{r.buy}</td>
            <td>{r.method}</td>
            <td>{r.error.toFixed(2)}</td>
          </tr>
        ))}
      </Grid>
      <p>
        Reorder equals modeled daily demand over lead and safety days, less available stock. Sales are
        capped at available stock and exclude delivery, discounts and tax. Saved scenarios recalculate
        against current data.
      </p>
    </>
  )
}
