import { orderStatus } from './status'
import { pickText } from '../inventory/lots'
import { useState } from 'react'
import { decideCancellation, advance, orders, logistics, resolveClaim } from '../orders/fulfillment.ts'
import { customers } from '../account/profiles.ts'
import { money, Export, useSearch, Empty } from '../admin/ui'

import { media } from '../../shared/media'
import { EditorForm, useNotice } from '../admin/controls'
export const stages = ['Review payment', 'Confirmed', 'Dispatched', 'Delivered', 'Rejected']
export const displayStatus = (o: ReturnType<typeof orders>[number]) =>
  orderStatus(o).cancelled
    ? 'Cancelled'
    : o.cancellation?.status === 'Pending'
      ? 'Cancellation requested'
      : o.claim?.state === 'Refunded'
        ? 'Refunded'
        : o.shipping && o.stage===2 ? 'Ready for collection'
        : o.shipping && o.stage===3 ? 'Collected'
        : stages[o.stage]
export function webOrders() {
  return customers().flatMap((user) => orders(user).map((order) => ({ user, order })))
}
export function Orders() {
  const { input, matches } = useSearch('Search ID or customer')
  const [stage, filter] = useState(-1),
    [message, notify] = useState('')
  const { run, notice } = useNotice()
  const filters = [...stages, 'Cancelled', 'Cancellation requested', 'Refunded', 'Ready for collection', 'Collected']
  const displayStage = (o: ReturnType<typeof orders>[number]) => filters.indexOf(displayStatus(o))
  const selected=new URLSearchParams(location.hash.split('?')[1]).get('entry')
  const rows = webOrders().filter(
    ({ user, order }) =>
      (!selected||order.id===selected) && (stage === -1 || stage === displayStage(order)) &&
      matches([user.name, user.email, order.id, pickText(order.allocations)].join(' ')),
  )
  function change(ref: string, order: ReturnType<typeof orders>[number], reject = false) {
    const {id,stage:from}=order
    if (reject && !confirm('Reject payment for ' + id + ' and release reserved stock?')) return
    try {
      advance(ref, id, from, reject)
      notify(id + ' · ' + displayStatus({...order,stage:reject ? 4 : from+1}))
    } catch (e) {
      notify(String(e))
    }
  }
  return (
    <>
      <div className="tools">
        {selected&&<a href="#orders">Show all orders</a>}
        {input}
        <select aria-label="Filter orders" value={stage} onChange={(e) => filter(+e.target.value)}>
          <option value={-1}>All stages</option>
          {filters.map((v, i) => (
            <option key={v} value={i}>
              {v}
            </option>
          ))}
        </select>
        <Export
          name="orders"
          rows={[
            ['Order', 'Customer', 'Stage', 'LKR'],
            ...rows.map(({ user, order: o }) => [o.id, user.ref, filters[displayStage(o)], o.amount]),
          ]}
        />
      </div>
      <p role="status">{message}</p>
      {notice}
      {!rows.length && (
        <Empty text="No matching orders. Complete a checkout in the shop to add an order." />
      )}
      {rows.map(({ order: o, user: u }) => (
        <article className="panel" key={u.ref + o.id}>
          <div className="line">
            <h2>
              {o.id} · {u.name}
            </h2>
            <span className="tag">{filters[displayStage(o)]}</span>
          </div>
          <p>
            {Object.entries(o.items)
              .map(
                ([i, n]) =>
                  (o.names?.[i]?.[0] || window.BimContent.products[+i]?.name[0] || 'Item') + ' × ' + n,
              )
              .join(' · ')}
          </p>
          {o.allocations && <p>Reserved lots · {pickText(o.allocations)}</p>}
          {o.gift ? (
            <p>
              Gift for {o.gift.recipient.name} · {o.gift.recipient.address} {o.gift.recipient.city}
            </p>
          ) : (
            o.delivery && (
              <p>{[o.delivery.address, o.delivery.date, o.delivery.slot].filter(Boolean).join(' · ')}</p>
            )
          )}
          {o.gift?.others?.map((r, i) => (
            <p key={i}>
              {r.name} · {r.address} · {r.city} · {r.date}
            </p>
          ))}
          {o.payment && (
            <p>
              {orderStatus(o).summary} · {o.payment.method} · {o.payment.reference} {o.payment.correction}
            </p>
          )}
          {o.payment?.slip && (
            <a href={media(o.payment.slip)} target="_blank" rel="noopener">
              View sample slip
            </a>
          )}
          {o.tracking && (
            <p>
              {o.courier} · {o.tracking}
            </p>
          )}
          {o.pickupSite&&<p>Collect at {o.pickupSite} · use the assigned POS.</p>}
          {o.issue && <p>Failed delivery · {o.issue}</p>}
          {o.proof && <p>Handover · {o.proof}</p>}
          {displayStage(o) === 1 && !o.shipping && (
            <details>
              <summary>Assign courier</summary>
              <EditorForm
                fields={[
                  ['driver', 'Courier'],
                  ['code', 'Tracking number'],
                ]}
                label="Assign"
                submit={(v) => logistics(u.ref, o.id, 'Assign', v.driver, v.code)}
              />
            </details>
          )}
          {o.history?.length && (
            <details>
              <summary>History</summary>
              <ol className="timeline">
                {o.history.map((row, i) => (
                  <li key={i}>
                    {row.note}
                    <small>{new Date(row.at).toLocaleString()}</small>
                  </li>
                ))}
              </ol>
            </details>
          )}
          {o.cancellation && (
            <section>
              <p>
                Cancellation · {o.cancellation.reason} · {o.cancellation.status}
              </p>
              {o.cancellation.status === 'Pending' && (
                <div className="actions">
                  <button onClick={() => run(() => decideCancellation(u.ref, o.id, true))}>
                    Approve cancellation and refund
                  </button>
                  <button onClick={() => run(() => decideCancellation(u.ref, o.id, false))}>
                    Decline cancellation
                  </button>
                </div>
              )}
            </section>
          )}
          {o.claim && o.cancellation?.status !== 'Cancelled' && (
            <div>
              <p>
                Return · {o.claim.reason} · {o.claim.state}
              </p>
              <div className="actions">
                {o.claim.state === 'Requested' && (
                  <>
                    <button onClick={() => run(() => resolveClaim(u.ref, o.id, 'Approved'))}>
                      Approve return
                    </button>
                    <button onClick={() => run(() => resolveClaim(u.ref, o.id, 'Declined'))}>
                      Decline return
                    </button>
                  </>
                )}
                {o.claim.state === 'Approved' && (
                  <>
                    <button onClick={() => run(() => resolveClaim(u.ref, o.id, 'Refunded', true))}>
                      Refund and restock
                    </button>
                    <button onClick={() => run(() => resolveClaim(u.ref, o.id, 'Refunded'))}>
                      Refund without restock
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
          <div className="line">
            <b>{money(o.amount)}</b>
            <div className="actions">
              {o.stage === 0 && <button onClick={() => change(u.ref, o, true)}>Reject</button>}
              {o.stage === 0 && !o.payment?.correction && (
                <button
                  onClick={() => {
                    const note = prompt('Payment correction needed')
                    if (note) run(() => logistics(u.ref, o.id, 'Correction', note))
                  }}
                >
                  Request correction
                </button>
              )}
              {o.stage === 2 && (
                <button
                  onClick={() => {
                    const note = prompt(o.issue ? 'New delivery plan' : 'Reason for failed delivery')
                    if (note) run(() => logistics(u.ref, o.id, o.issue ? 'Retry' : 'Failed', note))
                  }}
                >
                  {o.issue ? 'Retry delivery' : 'Record failed delivery'}
                </button>
              )}
              {o.stage === 2 && !o.issue && !o.pickupSite && (
                <button
                  className="primary"
                  onClick={() => {
                    const note = prompt(o.shipping ? 'Collection reference' : 'Handover reference')
                    if (note?.trim()) run(() => advance(u.ref, o.id, 2, false, note))
                  }}
                >
                  {o.shipping ? 'Confirm collection' : 'Mark delivered'}
                </button>
              )}
              {displayStage(o) < 2 && !o.payment?.correction && (
                <button className="primary" onClick={() => change(u.ref, o)}>
                  {o.shipping && o.stage === 1
                    ? 'Ready for collection'
                    : ['Approve payment', 'Dispatch', 'Mark delivered'][o.stage]}
                </button>
              )}
            </div>
          </div>
        </article>
      ))}
    </>
  )
}
