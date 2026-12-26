import { paid } from '../orders/fulfillment'
import { journal } from '../inventory/stock'
import { webOrders, displayStatus } from '../orders/Orders'
import { money, Export, Grid, Metrics } from '../admin/ui'
export function Reports() {
  const orders = webOrders(),
    items = journal()
  const web = orders.map(({ user, order }) => {
    const stored = (order.benefits?.credit || 0) + (order.benefits?.giftCard?.amount || 0)
    const net = paid(order) ? order.amount + stored : 0
    return [order.id, user.ref, displayStatus(order), order.amount, stored, net] as const
  })
  const revenue = web.reduce((total, row) => total + row[5], 0)
  const pos = items.reduce((sum, item) => sum + (item.sale || 0), 0)
  const lines = [
    ...web,
    ...items
      .filter((i) => i.sale)
      .map((i) => [i.id, i.outlet || 'POS', i.reversed ? 'Refund' : i.method || 'Cash', i.sale, 0, i.sale] as const),
  ]
  const columns = ['Reference', 'Source', 'Status', 'Amount', 'Web credit and card', 'Net sales']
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
        <Export name="sales" rows={[columns, ...lines.map(row => [...row])]} />
      </div>
      <Grid head={columns}>
        {lines.map(([id, channel, status, total, stored, net], i) => (
          <tr key={i}>
            <td>{id}</td>
            <td>{channel}</td>
            <td>{status}</td>
            <td>{money(total || 0)}</td>
            <td>{money(stored)}</td>
            <td>{money(net || 0)}</td>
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
