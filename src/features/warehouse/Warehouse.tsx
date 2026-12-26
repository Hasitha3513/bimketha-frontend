import {Planning} from './Planning'
import { EditorForm, Tabs, skuOptions, useNotice } from '../admin/controls'
import { Grid, money, Metrics, Empty, Export } from '../admin/ui'
import { supplier, suppliers, buy, purchases, receive, inspect } from './supply'
import { today } from '../../shared/storage'
export function Warehouse() {
  const list = purchases(),
    vendors = suppliers(),
    open = list.filter((x) => x.status === 'Ordered')
  const { run, notice } = useNotice(),
    name = (sku: number) => window.BimContent.products[sku]?.name[0] || 'Archived'
  return (
    <>
      <Metrics
        values={[
          ['Suppliers', vendors.length],
          ['Open orders', open.length],
          ['Awaiting QC', list.filter((p) => p.status === 'Inspection').length],
          ['Usable grams', list.reduce((a, p) => a + (p.expiry >= today() ? p.left : 0), 0)],
        ]}
      />
      <Tabs
        items={{
          Suppliers: (
            <>
              <EditorForm
                title="Add supplier"
                fields={[
                  ['name', 'Supplier name'],
                  ['contact', 'Contact reference'],
                ]}
                submit={(v) => supplier(v.name, v.contact)}
              />
              {vendors.map((v) => (
                <p key={v.id} className="panel">
                  {v.name} · {v.contact} · {v.id}
                </p>
              ))}
            </>
          ),
          Locations:<Planning/>,
          Purchasing: (
            <EditorForm
              title="Bulk purchase"
              fields={[
                ['vendor', 'Supplier', vendors.map((x) => [x.id, x.name])],
                ['sku', 'Product', skuOptions()],
                ['grams', 'Weight in grams', 'count'],
                ['cost', 'Lot cost in LKR', 'count'],
              ]}
              label="Place purchase order"
              submit={(v) => 'Ordered ' + buy(v.vendor, +v.sku, +v.grams, +v.cost)}
            />
          ),
          Receiving: (
            <EditorForm
              title="Goods receipt"
              fields={[
                [
                  'order',
                  'Open order',
                  open.map((p) => [p.id, p.id + ' · ' + p.supplier + ' · ' + p.grams + ' g']),
                ],
                ['lot', 'Supplier lot'],
                ['bin', 'Warehouse / bin'],
                ['expiry', 'Expiry date', 'date'],
              ]}
              label="Send to inspection"
              submit={(v) => receive(v.order, v.lot, v.bin, v.expiry)}
            />
          ),
        }}
      />
      <div className="line">
        <h2>Purchase and inspection register</h2>
        <a href="#packaging">Open packaging</a>
        <Export
          name="purchases"
          rows={[
            ['PO', 'Supplier', 'Lot', 'Expiry', 'Weight', 'Available', 'Cost', 'Status'],
            ...list.map((p) => [p.id, p.supplier, p.lot, p.expiry, p.grams, p.left, p.cost, p.status]),
          ]}
        />
      </div>
      {notice}
      {!list.length ? (
        <Empty text="Add a supplier, purchase a lot and receive it for inspection." />
      ) : (
        <Grid head={['Order', 'Lot / bin', 'Expiry', 'Remaining', 'Value', 'Inspection']}>
          {[...list]
            .sort((a, b) => a.expiry.localeCompare(b.expiry))
            .map((p) => (
              <tr key={p.id}>
                <td>
                  {p.id}
                  <small>
                    {p.supplier} · {name(p.sku)}
                  </small>
                </td>
                <td>
                  {p.lot || '—'}
                  <small>{p.bin}</small>
                </td>
                <td>
                  {p.expiry}
                  {p.expiry && p.expiry < today() ? ' · Expired' : ''}
                </td>
                <td>
                  {p.left} / {p.grams} g
                </td>
                <td>{money(p.cost)}</td>
                <td>
                  {p.status}
                  <div className="actions">
                    {p.status === 'Inspection' ? (
                      <>
                        <button onClick={() => run(() => inspect(p.id, 'Available'), 'Lot released')}>
                          Pass QC
                        </button>
                        <button onClick={() => run(() => inspect(p.id, 'Rejected'), 'Lot quarantined')}>
                          Quarantine
                        </button>
                      </>
                    ) : p.status === 'Rejected' ? (
                      <button onClick={() => run(() => inspect(p.id, 'Returned'), 'Returned')}>
                        Return to supplier
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
        </Grid>
      )}
    </>
  )
}
