import {Schedule} from '../warehouse/Planning'
import { Designer } from './Designer'
import { Tabs } from '../admin/controls'
import { EditorForm, useNotice } from '../admin/controls'
import { Grid, money, Metrics, Empty } from '../admin/ui'
import { materials, purchases, reserve, finish, pouches, runs, type Run } from '../warehouse/supply'
import { today } from '../../shared/storage'
export function Packaging() {
  return <Tabs items={{ Production: <Runs />, Schedule:<Schedule/>, 'Labels & QR': <Designer /> }} />
}
function Runs() {
  const lots = purchases(),
    active = lots
      .filter((x) => x.left && x.expiry >= today())
      .sort((a, b) => a.expiry.localeCompare(b.expiry)),
    jobs = runs()
  const { notice, run } = useNotice()
  const next: Partial<Record<Run['status'], Run['status'][]>> = {
    Reserved: ['Quality review', 'Cancelled'],
    'Quality review': ['Released', 'Rejected'],
    Released: ['Recalled'],
  }
  return (
    <>
      <Metrics
        values={[
          ['Pouches available', pouches()],
          ['Reserved runs', jobs.filter((x) => x.status === 'Reserved').length],
          ['Awaiting QC', jobs.filter((x) => x.status === 'Quality review').length],
          ['Released packs', jobs.reduce((s, x) => s + (x.status === 'Released' ? x.count : 0), 0)],
        ]}
      />
      <div className="line">
        <a href="#warehouse">Receive bulk stock</a>
        <button onClick={() => print()}>Print batch register</button>
      </div>
      <EditorForm
        title="Packaging materials"
        fields={[['qty', 'Pouches received', 'count']]}
        submit={(v) => materials(+v.qty)}
        label="Receive pouches"
      />
      <EditorForm
        title="Reserve a packaging run"
        fields={[
          [
            'parent',
            'Source · earliest expiry first',
            active.map((x) => [
              x.id,
              x.lot +
                ' · ' +
                window.BimContent.products[x.sku]?.name[0] +
                ' · ' +
                x.left +
                ' g · ' +
                x.expiry,
            ]),
          ],
          ['label', 'Output lot'],
          ['size', 'Grams per pack', 'count', 100],
          ['count', 'Good packs', 'count', 1],
          ['rejects', 'Rejected packs', 'zero', 0],
          ['waste', 'Other waste (g)', 'zero', 0],
        ]}
        label="Reserve bulk and pouches"
        submit={(v) => reserve(v.parent, v.label, +v.size, +v.count, +v.waste, +v.rejects)}
      />
      {notice}
      {!jobs.length ? (
        <Empty text="Receive and inspect a supplier lot before reserving bulk. Each pack consumes one pouch." />
      ) : (
        <Grid head={['Source → output', 'Consumption', 'Yield', 'Cost', 'Stage']}>
          {jobs.map((j) => {
            const p = lots.find((x) => x.id === j.parent)!
            return (
              <tr key={j.id}>
                <td>
                  {p.lot} → {j.label}
                  <small>
                    {p.supplier} · {p.expiry}
                  </small>
                </td>
                <td>
                  {j.grams} g · {j.materials} pouches
                  <small>
                    {j.count} × {j.size} g · {j.rejects} rejected · {j.waste} g waste
                  </small>
                </td>
                <td>{((100 * j.count * j.size) / j.grams).toFixed(1)}%</td>
                <td>{money(j.cost)}</td>
                <td>
                  {j.status}
                  <small>{j.reason}</small>
                  <div className="actions">
                    {next[j.status]?.map((s) => (
                      <button
                        key={s}
                        onClick={() => {
                          const reason = ['Rejected', 'Recalled'].includes(s)
                            ? prompt('Reason for ' + s.toLowerCase() + ' batch ' + j.label)
                            : ''
                          if (reason !== null) run(() => finish(j.id, s, reason), j.label + ' · ' + s)
                        }}
                      >
                        {s === 'Quality review'
                          ? 'Finish packing'
                          : s === 'Released'
                            ? 'Release stock'
                            : s === 'Recalled'
                              ? 'Recall and hold SKU'
                              : s === 'Rejected'
                                ? 'Reject'
                                : 'Cancel'}
                      </button>
                    ))}
                  </div>
                </td>
              </tr>
            )
          })}
        </Grid>
      )}
    </>
  )
}
