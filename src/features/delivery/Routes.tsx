import { staff } from '../admin/assignments'
import { advance } from '../orders/fulfillment'
import { carrier, carriers, pickupSite, pickupSites } from './routes'
import { outlets } from '../partners/network'
import { allOrders, logistics, routeAction } from '../orders/fulfillment'
import { EditorForm, useNotice, choices } from '../admin/controls'
export function Routes() {
  const { notice, run } = useNotice()
  const a = staff()
  if (a !== undefined)
    return (
      <>
        <h2>Assigned deliveries</h2>
        {notice}
        {a &&
          allOrders()
            .filter(
              ({ order: o }) =>
                o.route?.outlet === a.outlet && [1, 2].includes(o.stage) && !o.issue && !o.claim,
            )
            .map(({ user, order: o }) => (
              <section className="panel" key={o.id}>
                <p>
                  {o.id} · {o.courier} · {o.tracking}
                </p>
                {o.stage === 1 ? (
                  <button onClick={() => run(() => advance(user.ref, o.id, 1))}>Dispatch</button>
                ) : (
                  <EditorForm
                    fields={[
                      ['action', 'Action', choices('Checkpoint', 'Deliver')],
                      ['note', 'Public checkpoint or handover proof'],
                    ]}
                    submit={(v) =>
                      v.action === 'Deliver'
                        ? advance(user.ref, o.id, 2, false, v.note)
                        : routeAction(user.ref, o.id, 'Checkpoint', v.note)
                    }
                  />
                )}
              </section>
            ))}
      </>
    )
  return (
    <>
      <h2>Local fulfilment · simulation</h2>
      <p>
        Web reservations remain at HQ. Enable an optional handover point for future orders. Courier rates are
        estimates only.
      </p>
      {notice}
      {outlets()
        .filter((o) => o.active)
        .map((o) => {
          const enabled = pickupSites().some((x) => x.id === o.id)
          return (
            <button key={o.id} onClick={() => run(() => pickupSite(o.id, !enabled))}>
              {enabled ? 'Disable' : 'Allow'} pickup · {o.name}
            </button>
          )
        })}
      <EditorForm
        title="Local courier"
        fields={[
          ['name', 'Courier alias'],
          [
            'site',
            'Dispatch desk',
            [
              ['HQ', 'HQ'],
              ...outlets()
                .filter((o) => o.active)
                .map((o) => [o.id, o.name] as [string, string]),
            ],
          ],
          ['rate', 'Sample rate', 'zero'],
        ]}
        submit={(v) => carrier(v.name, v.site, +v.rate, true)}
      />
      {carriers().map((c) => (
        <p key={c.name}>
          {c.name} · {c.outlet} · Rs. {c.rate}{' '}
          <button onClick={() => run(() => carrier(c.name, c.outlet, c.rate, !c.active))}>
            {c.active ? 'Retire' : 'Activate'}
          </button>
        </p>
      ))}
      <p>
        Use <a href="#orders">Orders</a> for dispatch, redelivery and completion.
      </p>
      {allOrders()
        .filter(({ order: o }) => [1, 2].includes(o.stage) && !o.claim)
        .map(({ user, order: o }) => (
          <section className="panel" key={o.id}>
            <h3>
              {o.id} · {o.shipping ? 'Pickup ' + (o.pickupSite || 'HQ') : o.courier || 'Delivery'}{' '}
              {o.route && ' · ' + o.route.outlet + ' · Rs. ' + o.route.rate}
            </h3>
            {o.history?.map((e, i) => (
              <p key={i}>
                {new Date(e.at).toLocaleString()} · {e.note}
              </p>
            ))}
            {o.stage === 1 && !o.shipping && (
              <EditorForm
                fields={[
                  [
                    'name',
                    'Courier',
                    choices(
                      ...carriers()
                        .filter((c) => c.active)
                        .map((c) => c.name),
                    ),
                  ],
                  ['proof', 'Tracking number'],
                ]}
                label="Assign route"
                submit={(v) => routeAction(user.ref, o.id, 'Assign courier', v.proof, v.name)}
              />
            )}
            {o.stage === 2 && (
              <EditorForm
                key={o.originReceipt || o.issue || 'active'}
                fields={[
                  [
                    'step',
                    'Next action',
                    choices(
                      ...(o.originReceipt
                        ? ['Discard', 'Release']
                        : o.issue
                          ? ['Receive return', 'Retry']
                          : o.shipping
                            ? ['Failed']
                            : ['Checkpoint', 'Failed']),
                    ),
                  ],
                  ['proof', 'Public checkpoint or review evidence'],
                ]}
                label="Update delivery"
                submit={(v) =>
                  v.step === 'Failed' || v.step === 'Retry'
                    ? logistics(user.ref, o.id, v.step, v.proof)
                    : routeAction(user.ref, o.id, v.step as Parameters<typeof routeAction>[2], v.proof)
                }
              />
            )}
          </section>
        ))}
    </>
  )
}
