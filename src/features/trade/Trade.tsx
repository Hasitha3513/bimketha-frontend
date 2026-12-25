import { BrandSeal } from '../../shared/BrandSeal'
import { useState } from 'react'
import { operator, today, save } from '../../shared/storage'
import { money, Grid, photo, Export } from '../admin/ui'
import { EditorForm, choices, skuOptions, useNotice } from '../admin/controls'
import { Code } from '../packaging/Designer'
import { allOrders } from '../orders/fulfillment'
import { handGift,giftProofs,quotes, prepare, decideQuote, stops, assign, updateStop } from './trade'
export function Quotes() {
  const { run, notice } = useNotice(),
    list = quotes()
  return (
    <>
      <div className="tools">
        <label>
          Demo operator
          <select value={operator()} onChange={(e) => save('operator', e.target.value)}>
            {['Manager', 'Reviewer', 'Accounts'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <a href="#finance">Review invoices</a>
      </div>
      <EditorForm
        title="Trade quotation"
        label="Prepare quote"
        fields={[
          ['buyer', 'Buyer alias'],
          ['recipients','Corporate gifts · fictional recipient codes, one per pack separated by commas','text','',true],
          ['dispatch','Gift delivery date','date','',true],
          ['sku', 'Product', skuOptions()],
          ['units', 'Units', 'count', 1],
          ['discount', 'Discount %', 'zero', 0],
          ['fee', 'Freight LKR', 'zero', 0],
          ['valid', 'Valid until', 'date', today()],
          ['consent', 'Buyer consent', choices('Pending', 'Confirmed')],
        ]}
        submit={(v) =>
          prepare({
            buyer: v.buyer,recipients:v.recipients,dispatch:v.dispatch,
            sku: +v.sku,
            units: +v.units,
            discount: +v.discount,
            fee: +v.fee,
            valid: v.valid,
            consent: v.consent === 'Confirmed',
          })
        }
      />
      <p>
        Quotes use the listed price at creation. Approval checks availability. Invoicing creates a draft in
        Finance and leaves stock unchanged.
      </p>
      {notice}
      <Grid head={['Buyer', 'Product', 'Total', 'Valid until', 'Status', 'Review']}>
        {list.map((q) => (
          <tr key={q.id}>
            <td>
              {q.buyer}{q.recipients&&<small>{q.dispatch} · {q.recipients} · {q.invoice}</small>}
              <small>{q.id}</small>
            </td>
            <td>
              {q.product} × {q.units}
              <small>
                {money(q.rate)} · −{q.discount}% + {money(q.fee)}
              </small>
            </td>
            <td>{money(q.amount)}</td>
            <td>{q.valid}</td>
            <td>
              {q.state} {q.invoice}
              {q.invoice&&q.recipients?.split(",").map(x=>{
                const ref=x.trim(),done=giftProofs().find(r=>r.id===q.id&&r.recipient===ref)
                return done?<p key={ref}>{ref} · {done.proof} · {done.movement}</p>:<EditorForm key={ref} fields={[[ "proof","Delivery proof · "+ref ]]} label="Hand over one pack" submit={v=>handGift(q.id,ref,v.proof)}/>
              })}
            </td>
            <td>
              {q.state === 'Prepared' ? (
                <>
                  <button onClick={() => run(() => decideQuote(q.id, 'Approve'))}>Approve quote</button>
                  <button onClick={() => run(() => decideQuote(q.id, 'Decline'))}>Decline</button>
                </>
              ) : (
                q.state === 'Approved' && (
                  <button onClick={() => run(() => decideQuote(q.id, 'Invoice'))}>Create invoice</button>
                )
              )}
            </td>
          </tr>
        ))}
      </Grid>
    </>
  )
}
export function Delivery() {
  const list = stops()
  const orders = allOrders().filter(
    (x) => x.order.stage === 1 && !x.order.shipping && !list.some((s) => s.order === x.order.id),
  )
  return (
    <>
      <div className="tools">
        <a href="#orders">Order history & returns</a>
        <Export
          name="Delivery stops"
          rows={[
            ['Date', 'Driver', 'Zone', 'Stop', 'Order', 'Status', 'Expected', 'Collected'],
            ...list.map((s) => [
              s.date,
              s.driver,
              s.zone,
              s.sequence,
              s.order,
              s.status,
              s.expected,
              s.received,
            ]),
          ]}
        />
      </div>
      <EditorForm
        title="Assign a confirmed order"
        label="Add stop"
        fields={[
          ['order', 'Order', orders.map((x) => [x.order.id, x.order.id + ' · ' + money(x.order.amount)])],
          ['zone', 'Delivery zone'],
          ['driver', 'Driver alias'],
          ['sequence', 'Stop number', 'count', 1],
          ['date', 'Route date', 'date', today()],
          ['tracking', 'Tracking ID'],
          ['expected', 'Cash to collect · leave zero for prepaid', 'zero', 0],
        ]}
        submit={(v) =>
          assign({
            order: v.order,
            ref: orders.find((x) => x.order.id === v.order)!.user.ref,
            zone: v.zone,
            driver: v.driver,
            sequence: +v.sequence,
            date: v.date,
            tracking: v.tracking,
            expected: +v.expected,
          })
        }
      />
      {list.map((s) => (
        <section className="panel" key={s.order}>
          <h2>
            {s.date} · {s.driver} · Stop {s.sequence}
          </h2>
          <p>
            {s.zone} · {s.order} · {s.tracking} · {s.status} · {s.note}
          </p>
          {s.status === 'Cancelled' ? (
            <p>Order closed. No dispatch available.</p>
          ) : s.status === 'Returned' ? (
            <p>Returned to origin. Review the failed order and its stock before refunding.</p>
          ) : s.status === 'Delivered' && (s.received !== undefined || !s.expected) ? (
            <p>Collection variance · {money((s.received || 0) - s.expected)}</p>
          ) : (
            <EditorForm
              key={s.status}
              label="Update stop"
              fields={[
                [
                  'action',
                  'Action',
                  s.status === 'Planned'
                    ? choices('Dispatch')
                    : s.status === 'Dispatched'
                      ? choices('Deliver', 'Fail')
                      : s.status === 'Failed'
                        ? choices('Retry', 'Return')
                        : choices('Collect'),
                ],
                ['note', 'Checkpoint or proof'],
                ['cash', 'Cash received LKR', 'zero', 0],
              ]}
              submit={(v) =>
                updateStop(s.order, v.action as Parameters<typeof updateStop>[1], v.note, +v.cash)
              }
            />
          )}
        </section>
      ))}
    </>
  )
}
export function Poster() {
  const [sku, pick] = useState(0),
    [title, edit] = useState('From the island'),
    [code, set] = useState(''),
    [ink, color] = useState('#173c32')
  const c = window.BimContent,
    p = c.products[sku]
  const url =
    location.origin +
    '/?' +
    new URLSearchParams({ discover: 'passport', batch: c.club.lots[sku]?.code || '', ref: code })
  return (
    <>
      <div className="tools">
        <select aria-label="Poster product" value={sku} onChange={(e) => pick(+e.target.value)}>
          {skuOptions().map(([i, n]) => (
            <option key={i} value={i}>
              {n}
            </option>
          ))}
        </select>
        <label>
          Headline
          <input maxLength={64} value={title} onChange={(e) => edit(e.target.value)} />
        </label>
        <label>
          Referral code
          <input maxLength={40} value={code} onChange={(e) => set(e.target.value)} />
        </label>
        <label>
          Colour
          <input type="color" value={ink} onChange={(e) => color(e.target.value)} />
        </label>
        <button onClick={() => print()}>Print poster</button>
        <a href={url} target="_blank" rel="noopener">
          Test QR link
        </a>
      </div>
      <article
        className="tradePoster"
        style={{
          background: ink,
          color: 'white',
          padding: '6%',
          textAlign: 'center',
          maxWidth: 600,
          margin: 'auto',
          overflowWrap: 'anywhere',
        }}
      >
        <BrandSeal size={86} />
        <strong>BIMKETHA</strong>
        <h2 style={{ fontFamily: 'Georgia, serif', fontSize: 'clamp(22px,4vw,48px)' }}>{title}</h2>
        <img
          style={{ width: '100%', maxHeight: 400, objectFit: 'cover' }}
          alt={p.name[0]}
          src={photo(p.img)}
        />
        <h2>
          {p.name[0]} · {money(p.price)}
        </h2>
        <p>{p.size}</p>
        <Code url={url} />
        <p>Explore this product · {code}</p>
      </article>
    </>
  )
}
