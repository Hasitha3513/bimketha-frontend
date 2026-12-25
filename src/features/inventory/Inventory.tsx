import { lotStock, canDispatch, quarantine, quarantineReason, pickText } from './lots'
import { allOrders } from '../orders/fulfillment'
import { useState } from 'react'
import { balances, adjustStock, journal, availableUnits } from './stock'
import { money, photo, Grid, useSearch, Export } from '../admin/ui'
export function Inventory() {
  const { products, club } = window.BimContent
  const lots = lotStock(window.BimContent),
    stock = availableUnits(window.BimContent),
    onHand = balances(products.length),
    { input, matches } = useSearch('Search inventory')
  const [selected, select] = useState(-1),
    [status, setStatus] = useState('')
  const history = journal()
  const web = allOrders()
  const rows = products
    .map((p, i) => ({ p, i, lot: club.lots[i] }))
    .filter(({ p, lot, i }) =>
      matches(
        p.name.join(' ') +
          (lot?.code || '') +
          lots
            .filter((x) => x.sku === i)
            .map((x) => x.code)
            .join(' '),
      ),
    )
  return (
    <>
      <div className="tools">
        {input}
        <a className="primary" href="/admin.html?studio=catalog">
          Edit catalog
        </a>
        <Export
          name="inventory"
          rows={[
            ['SKU', 'Name', 'Price', 'Stock', 'Batch'],
            ...rows.map(({ p, i, lot }) => [i + 1, p.name[0], p.price, stock[i], lot?.code]),
          ]}
        />
      </div>
      {selected >= 0 && (
        <form
          className="panel form"
          key={selected}
          onSubmit={(e) => {
            e.preventDefault()
            const f = new FormData(e.currentTarget)
            try {
              adjustStock(selected, Number(f.get('n')), String(f.get('reason')))
              select(-1)
              setStatus('Stock updated.')
            } catch (error) {
              setStatus(String(error))
            }
          }}
        >
          <h2>{products[selected].name[0]}</h2>
          <label>
            Change in units (+ receive, − issue)
            <input autoFocus name="n" type="number" required step={1} />
          </label>
          <label>
            Reason
            <input name="reason" required maxLength={90} />
          </label>
          <button className="primary">Save adjustment</button>
          <button type="button" onClick={() => select(-1)}>
            Cancel
          </button>
        </form>
      )}
      <p role="status">{status}</p>
      <Grid head={['Product', 'Batch', 'Price', 'Available', 'Actions']}>
        {rows.map(({ p, i, lot }) => (
          <tr key={i}>
            <td>
              <div className="item">
                <img src={photo(p.img)} alt="" />
                <div>
                  {p.name[0]}
                  <small>
                    {p.size} {p.hidden ? '· Hidden' : ''}
                  </small>
                </div>
              </div>
            </td>
            <td>
              <details>
                <summary>{lot?.code || 'View lots'}</summary>
                {lots
                  .filter((x) => x.sku === i)
                  .map((x, k) => (
                    <p key={k}>
                      {x.code} × {x.quantity}
                      <small>
                        {x.source} · {x.expiry || 'Undated'} ·{' '}
                        {canDispatch([x], window.BimContent) ? 'Available' : 'Blocked'}
                      </small>
                      {quarantineReason(x) && <small>{quarantineReason(x)}</small>}
                      <button onClick={() => {
                        const hold = !quarantineReason(x)
                        const reason = prompt('Reason for ' + (hold ? 'quarantine' : 'release') + ' · ' + x.code)
                        if (reason === null) return
                        try {
                          quarantine(x, hold, reason)
                          setStatus(hold ? 'Lot quarantined.' : 'Quarantine lifted. Other holds still apply.')
                        } catch (error) { setStatus(String(error)) }
                      }}>{quarantineReason(x) ? 'End quarantine' : 'Quarantine'}</button>
                    </p>
                  ))}
              </details>
            </td>
            <td>{money(p.price)}</td>
            <td>
              {stock[i]}
              <small>{onHand[i]} on hand</small>
              <details>
                <summary>Movement history</summary>
                <small>HQ opening · 40</small>
                {history.filter(m => m.units[i]).map(m => <p key={m.id}>
                  {m.outlet || 'HQ'} · {m.id} · {m.units[i]} · {m.note}
                  <small>{new Date(m.at).toLocaleString()} · {pickText(m.allocations?.filter(a => a.sku === i))}</small>
                </p>)}
                {web.filter(({order}) => order.items[i]).map(({order,user}) =>
                  <p key={user.ref + order.id}>{order.id} · {order.items[i]} units · {
                    order.stage === 4 || order.claim?.restock ? 'Released' :
                    order.claim?.state === 'Refunded' ? 'Refunded without restock' :
                    order.stage >= 2 ? 'Issued' : 'Reserved'}
                    <small>{pickText(order.allocations?.filter(a => a.sku === i))}</small>
                  </p>)}
              </details>
            </td>
            <td>
              <div className="actions">
                <button
                  onClick={() => {
                    select(i)
                    setStatus('')
                  }}
                >
                  Adjust
                </button>
                <a href={'/admin.html?studio=flash&product=' + i}>Flash sale</a>
              </div>
            </td>
          </tr>
        ))}
      </Grid>
      <p className="muted">
        Opening stock is 40 units per SKU for local testing. Website reservations, stock adjustments,
        packaging and POS sales change the available balance.
      </p>
    </>
  )
}
