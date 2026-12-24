import { journal } from '../inventory/stock'
import { webOrders, stages } from '../orders/Orders'
import { money, Export, Grid, Metrics } from '../admin/ui'
export function Reports() {
  const orders = webOrders(),
    items = journal()
  const revenue = orders.reduce(
    (total, { order: o }) =>
      total +
      (o.stage > 0 && o.stage < 4 && o.claim?.state !== 'Refunded'
        ? o.amount + (o.benefits?.credit || 0)
        : 0),
    0,
  )
  const pos = items.reduce((sum, item) => sum + (item.sale || 0), 0)
  const lines = [
    ...orders.map(({ user, order: o }) => [
      o.id,
      user.ref,
      o.claim?.state === 'Refunded' ? 'Refunded' : stages[o.stage],
      o.amount,
    ]),
    ...items
      .filter((i) => i.sale)
      .map((i) => [i.id, i.outlet || 'POS', i.reversed ? 'Refund' : i.method || 'Cash', i.sale]),
  ]
  return (
    <>
      <Metrics
        values={[
          ['Web · confirmed or later', money(revenue)],
          ['POS sales', money(pos)],
          ['Total', money(revenue + pos)],
        ]}
      />
      <div className="line">
        <h2>Sales register</h2>
        <Export name="sales" rows={[['Reference', 'Channel', 'Status', 'Amount'], ...lines]} />
      </div>
      <Grid head={['Reference', 'Source', 'Status', 'Amount']}>
        {lines.map(([id, channel, status, total], i) => (
          <tr key={i}>
            <td>{id}</td>
            <td>{channel}</td>
            <td>{status}</td>
            <td>{money(Number(total))}</td>
          </tr>
        ))}
      </Grid>
      <div className="line">
        <h2>Stock movements</h2>
        <Export
          name="movements"
          rows={[
            ['Reference', 'Time', 'Note', 'Quantities'],
            ...items.map((i) => [i.id, new Date(i.at).toISOString(), i.note, JSON.stringify(i.units)]),
          ]}
        />
      </div>
      <Grid head={['Date', 'Reference', 'Reason', 'Stock change']}>
        {items.map((i) => (
          <tr key={i.id}>
            <td>{new Date(i.at).toLocaleString()}</td>
            <td>{i.id}</td>
            <td>{i.note}</td>
            <td>
              {Object.entries(i.units)
                .map(([k, n]) => window.BimContent.products[+k]?.name[0] + ' ' + n)
                .join(', ')}
            </td>
          </tr>
        ))}
      </Grid>
    </>
  )
}
