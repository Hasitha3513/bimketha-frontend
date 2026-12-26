import {Targets} from './Programs'
import {reseller,resellers} from './programs'
import {material} from '../governance/quality'
import {Royalty} from '../governance/Policies'
import {moderated,submissions,moderate,toggleModeration} from './network'
import {AgentDesk} from './AgentDesk'
import {rates} from './contracts'
import { customerLabel } from '../account/labels'
import { useState } from 'react'
import { customers, activeUser } from '../account/profiles'
import {
  applications,
  approved,
  withdraw,
  balance,
  withdrawals,
  allOrders,
  settings,
} from '../orders/fulfillment'
import { availableUnits, journal } from '../inventory/stock'
import {
  outlets,
  transfers,
  status,
  review,
  newOutlet,
  pauseOutlet,
  newStaff,
  requestStock,
  routeStock,
  spotlight, featureProduct, leads, moveBetween, outletExpense, outletStatement,
  lead,
} from './network'
import { EditorForm, skuOptions, choices, useNotice } from '../admin/controls'
import { money, Empty, Grid, Metrics } from '../admin/ui'
const names = ['Marketing agent', 'Franchise', 'Wholesale']
function Requests({ owner, lang = 0 }: { owner?: string; lang?: number }) {
  const t = customerLabel(lang)
  const rows = transfers().filter((x) => !owner || x.owner === owner),
    { run, notice } = useNotice()
  return (
    <>
      <h2>{t('Stock and wholesale requests')}</h2>
      {owner&&rates().filter(r=>r.state==='Approved'&&(r.party===owner||outlets().some(o=>o.owner===owner&&o.id===r.party&&o.active))).map(r=><p key={r.id}>{r.party} · {r.kind} · SKU {r.sku+1} · {money(r.price)} × {r.min}+ · {r.from} – {r.until}</p>)}
      {notice}
      {!rows.length ? (
        <Empty text={t('No requests yet.')} />
      ) : (
        rows.map((x) => (
          <section key={x.id} className="panel">
            <div className="line">
              <strong>
                {x.id} · {outlets().find((o) => o.id === x.to)?.name || t(x.to)}
              </strong>
              <span className="tag">{t(x.state)}</span>
            </div>
            <p>
              {x.owner} ·{' '}
              {window.BimContent.products[x.sku]?.name[lang] || window.BimContent.products[x.sku]?.name[0]}{' '}
              × {x.units} · {x.total ? money(x.total) : t('Awaiting quote')}
            </p>
            <div className="actions">
              {!owner && x.state === 'Requested' && (
                <EditorForm
                  fields={[['price', 'Quoted total LKR', 'count']]}
                  label="Send quote"
                  submit={(v) => routeStock(x.id, 'Quoted', +v.price)}
                />
              )}
              {!owner && x.state === 'Accepted' && (
                <button onClick={() => run(() => routeStock(x.id, 'Sent'))}>Dispatch</button>
              )}
              {!owner && ['Requested', 'Quoted', 'Accepted'].includes(x.state) && (
                <button onClick={() => run(() => routeStock(x.id, 'Declined'))}>Decline</button>
              )}
              {owner && x.state === 'Quoted' && (
                <button onClick={() => run(() => routeStock(x.id, 'Accepted'))}>{t('Accept quote')}</button>
              )}
              {owner && x.state === 'Sent' && (
                <button onClick={() => run(() => routeStock(x.id, 'Received'))}>
                  {t('Receive goods')}
                </button>
              )}
            </div>
          </section>
        ))
      )}
    </>
  )
}
export function Network() {
  const rows = customers().flatMap((user) => applications(user).map((x, i) => ({ user, x, i })))
  const { run, notice } = useNotice()
  return (
    <>
      <h2>Partner review</h2>
      {notice}
      {!rows.length ? (
        <Empty text="Apply from the customer account to start a review." />
      ) : (
        <Grid head={['Applicant', 'Role', 'City', 'Decision', 'Review']}>
          {rows.map(({ user: u, x, i }) => (
            <tr key={u.ref + i}>
              <td>
                {u.name}
                <small>
                  {u.ref} · {x.business}
                </small>
              </td>
              <td>{names[x.role]}</td>
              <td>{['Colombo', 'Kandy', 'Galle'][x.city]}</td>
              <td>{status()[u.ref + i] || 'Pending'}</td>
              <td>
                <div className="actions">
                  {['Approved', 'Rejected', 'Suspended'].map((s, n) => (
                    <button
                      key={s}
                      disabled={s === status()[u.ref + i]}
                      onClick={() => run(() => review(u.ref, i, s), s)}
                    >
                      {['Verify & approve', 'Reject', 'Suspend'][n]}
                    </button>
                  ))}
                </div>
              </td>
            </tr>
          ))}
        </Grid>
      )}
      <EditorForm
        title="Open another outlet"
        fields={[
          [
            'owner',
            'Approved franchise',
            customers()
              .filter((c) => approved(c, 1))
              .map((c) => [c.ref, c.name]),
          ],
          ['name', 'Outlet name'],
        ]}
        submit={(v) => newOutlet(v.owner, v.name)}
      />
      <h2>Outlet access</h2>
      {outlets().map(o => {
        const owner = customers().find(u => u.ref === o.owner)
        return <section className="line" key={o.id}>
          <span>{o.name} · {o.active ? 'Active' : o.paused ? 'Paused' : 'Membership inactive'}</span>
          <button disabled={!owner || !approved(owner, 1)} onClick={() => {
            const reason = prompt('Reason for changing access · ' + o.name)
            if (reason !== null) run(() => pauseOutlet(o.id, !o.paused, reason))
          }}>{o.paused ? 'Resume outlet' : 'Pause outlet'}</button>
        </section>
      })}
      <details className="panel"><summary>Storefront moderation</summary>
        <button onClick={()=>run(toggleModeration)}>{moderated()?'Disable':'Enable'} review for new links</button>
        {submissions().map(r=><article key={r.id}>{r.owner} · {r.sku===-1?'Shop':window.BimContent.products[r.sku]?.name[0]} · {r.status} {r.reason}
          {r.status==='Pending'&&<EditorForm fields={[[ 'action','Decision',choices('Reject','Publish')],['reason','Review note']]} submit={v=>moderate(r.id,v.action==='Publish',v.reason)}/>}
        </article>)}
      </details>
      <AgentDesk/>
      <Requests />
    </>
  )
}
export function Partner({
  apply,
  qr,
  lang = 0,
}: {
  lang?: number
  apply: (n: number) => void
  qr: (url: string) => string
}) {
  const t = customerLabel(lang)
  const u = activeUser(),
    [amount, set] = useState(1000),
    {run,notice}=useNotice()
  if (!u) return null
  const b = balance(u.ref),
    featured=spotlight(),
    base=location.origin + '/?ref=' + encodeURIComponent(u.ref),
    productURL=(sku:number)=>base+'&discover=product&item='+sku,
    link=featured && featured.sku>=0 ? productURL(featured.sku) : base
  const stores = outlets().filter((x) => x.owner === u.ref && x.active)
  const list = applications(u)
  return (
    <section className="partnerHub">
      <p>
        {u.name} · {u.ref}
      </p>
      {names.map((n, i) => {
        const ix = list.findIndex((a) => a.role === i)
        return (
          <div key={n} className="line">
            <strong>{t(n)}</strong>
            {ix < 0 ? (
              <button onClick={() => apply(i)}>{t('Apply')}</button>
            ) : (
              <span className="tag">{t(status()[u.ref + ix] || 'Pending')}</span>
            )}
          </div>
        )
      })}
      {approved(u, 0) && (
        <>
          <h2>{t('Agent workspace')}</h2>
          <AgentDesk owner={u.ref} lang={lang}/>
          {journal().filter(m=>m.attribution?.agent===u.ref).map(m=><p key={m.id}>POS · {m.id} · {money(m.attribution!.estimate)} · {["Preview only","ආදර්ශය පමණි","முன்னோட்டம் மட்டும்"][lang]}</p>)}
          <p>{u.name} · {u.ref} · {t('Approved')}</p>
          <p>{t('Earned')} · {money(b.commission)} · {t('Commission rate')} · {settings().commission}%</p>
          <Metrics
            values={[
              [t('Available'), money(b.withdrawable)],
              [t('Pending'), money(b.pending)],
            ]}
          />
          <details className="panel">
            <summary>{t('My storefront and QR')}</summary>
            {submissions().filter(r=>r.owner===u.ref).map(r=><p key={r.id}>{r.status} · {r.reason}</p>)}
            {featured && <label>{t('Featured product')}
              <select value={featured.sku} onChange={event=>{
                const sku=Number(event.target.value)
                run(()=>{
                  try{ featureProduct(u.ref,sku,featured.revision) }
                  catch{ throw Error(t('Refresh this storefront.')) }
                },moderated()?t('Pending'):t('Link and QR updated'))
              }}>
                <option value={-1}>{t('Shop home')}</option>
                {window.BimContent.products.map((p,i)=>!p.hidden &&
                  <option key={i} value={i}>{p.name[lang]||p.name[0]}</option>)}
              </select>
            </label>}
            {notice}
            <p>
              <a href={link}>{link}</a>
            </p>
            <div style={{ maxWidth: 165 }} dangerouslySetInnerHTML={{ __html: qr(link) }} />
            {window.BimContent.products.map((p,i)=>!p.hidden &&
              <p key={i}><a href={productURL(i)}>{p.name[lang]||p.name[0]}</a> · {money(p.price)}</p>)}
            <label>
              {t('Eligible sale LKR')}
              <input type="number" min={0} value={amount} onChange={(e) => set(+e.target.value)} />
            </label>
            <p>
              {t('Estimated commission')} ·{' '}
              {money(Math.floor((Math.max(amount, 0) * settings().commission) / 100))}
            </p>
          </details>
          <EditorForm
            lang={lang}
            title="Request commission payout"
            fields={[['amount', 'Amount LKR', 'count']]}
            label="Request payout"
            submit={(v) => withdraw(+v.amount)}
          />
          {withdrawals()
            .filter((w) => w.owner === u.ref)
            .map((w) => (
              <p key={w.id}>
                {w.id} · {money(w.amount)} · {t(w.status)}
              </p>
            ))}
          <details className="panel">
            <summary>{t('Attributed orders')}</summary>
            {allOrders()
              .filter((x) => x.order.benefits?.agent === u.ref)
              .map(({ order: o }) => (
                <p key={o.id}>
                  {o.id} · {money(o.benefits!.commission)} ·{' '}
                  {t(
                    o.stage === 4 || o.claim?.state === 'Refunded'
                      ? 'Reversed'
                      : o.stage === 3
                        ? 'Earned'
                        : 'Pending',
                  )}
                </p>
              ))}
          </details>
          <EditorForm
            lang={lang}
            title="New lead"
            fields={[
              ['name', 'Contact alias'],
              ['due', 'Follow up', 'date'],
              ['note', 'Notes'],
            ]}
            submit={(v) => lead('', v.name, v.due, 'New', v.note)}
          />
          {leads(u.ref).map((l) => (
            <details className="panel" key={l.id}>
              <summary>
                {l.name} · {t(l.phase)} · {l.due}
              </summary>
              {l.history?.map((h,i)=><p key={i}>{h.at?new Date(h.at).toLocaleDateString():'—'} · {t(h.phase)} · {h.due} · {h.note}</p>)}
              <EditorForm
                lang={lang}
                fields={[
                  [
                    'phase',
                    'Stage',
                    choices('New', 'Contacted', 'Won', 'Lost').map(
                      ([v, k]) => [v, t(k)] as [string | number, string],
                    ),
                    l.phase,
                  ],
                  ['due', 'Follow up', 'date', l.due],
                  ['note', 'Notes', 'text', l.note],
                ]}
                submit={(v) => lead(l.id, l.name, v.due, v.phase, v.note,l.history?.length||0)}
              />
            </details>
          ))}
        </>
      )}
      {stores.map((x) => (
        <details className="panel" key={x.id}>
          <summary>
            {x.name} · {t('Inventory and staff')}
          </summary>
          <Royalty outlet={x.id} memberView/>
          <Targets site={x.id}/>
          {material(x.id).map(d=><details key={d.id}><summary>{d.title} · {d.expiry}</summary><p>{d.body}</p></details>)}
          <OutletLedger id={x.id} lang={lang} />
          <p>{x.staff.join(', ')}</p>
          <EditorForm
            lang={lang}
            fields={[['name', 'Cashier alias']]}
            label="Add cashier"
            submit={(v) => newStaff(x.id, v.name)}
          />
          {availableUnits(window.BimContent, x.id).map((qty, i) => (
            <p key={i}>
              {window.BimContent.products[i].name[lang] || window.BimContent.products[i].name[0]} · {qty}
            </p>
          ))}
        </details>
      ))}
      {approved(u,2)&&<details><summary>{["Reseller","නැවත විකුණුම්කරු","மறுவிற்பனையாளர்"][lang]}</summary>
        {resellers().filter(r=>r.owner===u.ref).map((r,i)=><p key={i}>{r.state} · {r.note}</p>)}
        <EditorForm lang={lang} fields={[[ "note",t("Notes") ]]} submit={v=>reseller(u.ref,"Pending",v.note)}/>
      </details>}
      {(stores.length > 0 || approved(u, 2)) && (
        <>
          <EditorForm
            lang={lang}
            title="Stock request"
            fields={[
              [
                'dest',
                'Destination',
                [
                  ...stores.map((x) => [x.id, x.name] as [string, string]),
                  ...(approved(u, 2) ? [['Trade', t('Wholesale · min 10')] as [string, string]] : []),
                ],
              ],
              [
                'sku',
                'Product',
                skuOptions().map(
                  ([i, k]) =>
                    [i, window.BimContent.products[+i]?.name[lang] || k] as [string | number, string],
                ),
              ],
              ['qty', 'Units', 'count'],
            ]}
            label="Request quote"
            submit={(v) => requestStock(v.dest, +v.sku, +v.qty)}
          />
          <Requests owner={u.ref} lang={lang} />
        </>
      )}
    </section>
  )
}

function OutletLedger({id,lang}:{id:string;lang:number}){
  const t=customerLabel(lang)
  const statement=outletStatement(id)
  const destinations=outlets().filter(x=>x.id!==id && x.active && x.owner===activeUser()?.ref)
  return <>
    <Metrics values={[[t('Net sales'),money(statement.sales)],[t('Expenses'),money(statement.expense)],
      [t('Before stock costs and fees'),money(statement.net)]]}/>
    {statement.receipts.map(m=><p key={m.id}>{new Date(m.at).toLocaleDateString()} · {m.id} · {money(m.sale!)}</p>)}
    {statement.costs.map(x=><p key={x.ref}>{new Date(x.at).toLocaleDateString()} · {x.ref} · {x.note} · {money(x.amount)}</p>)}
    <EditorForm lang={lang} fields={[[ 'ref','Reference' ],['amount','Amount LKR','count'],['note','Notes']]}
      label="Record expense" submit={v=>outletExpense(id,v.ref,+v.amount,v.note)}/>
    {!!destinations.length && <EditorForm lang={lang} title="Confirm stock handover"
      fields={[[ 'ref','Reference' ],['to','Destination',destinations.map(x=>[x.id,x.name])],
        ['sku','Product',skuOptions().map(([i,k])=>[i,window.BimContent.products[+i].name[lang]||k])],
        ['units','Units','count']]}
      label="Transfer now" submit={v=>moveBetween(id,v.to,+v.sku,+v.units,v.ref)}/>}
  </>
}
