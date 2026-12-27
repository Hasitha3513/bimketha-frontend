import {tillProducts} from '../partners/contracts'
import {agentPreview,devices,attributionOn,terminalEnabled} from './devices'
import {approved} from '../orders/fulfillment'
import { ScanBasket } from './ScanBasket'
import { PartialQuote } from './PartialQuote'
import { staff, shiftAccess } from '../admin/assignments'
import { BrandSeal } from '../../shared/BrandSeal'
import { Scanner, Station } from './Station'
import { reversals } from './station'
import { useAdjustments } from './CustomerDisplay'
import { lotStock, pickText } from '../inventory/lots'
import { useState } from 'react'
import { read, save, today } from '../../shared/storage'
import { customers, inactive } from '../account/profiles'
import { balance } from '../orders/fulfillment'
import { outlets } from '../partners/network'
import { breakdown } from './receipt'
import { availableUnits, journal, type Movement } from '../inventory/stock'
import { money, photo, useSearch, Grid } from '../admin/ui'
import { EditorForm, choices, useNotice, Tabs } from '../admin/controls'
import {
  collectOrder, exchange,
  registerMember,
  activeShift,
  shifts,
  open,
  close,
  charge,
  drawer,
  refund,
  cashMovement,
  hold,
  held,
  basket,
  receipts,
  pendingSales,
  reconcileSale,
} from './register'

export function Terminal() {
  const actor=staff()
  const [location, locate] = useState(actor?.outlet || 'HQ'),
    [device, pick] = useState('T1')
  const options = outlets().filter((o) => (!actor || actor.outlet===o.id) && o.active && !inactive(o.owner))
  const { run, notice } = useNotice()
  const branch = options.find((x) => x.id === location)
  const reversed = reversals()
  const shift = activeShift(location, device)
  return (
    <>
      <div className="tools">
        <a href={'/pos.html?'+new URLSearchParams({outlet:location==='HQ'?'hq':location,device})}>Open server register</a>
        <select aria-label="Outlet" value={location} onChange={(e) => locate(e.target.value)}>
          {(!actor || actor.outlet==='HQ') && <option value="HQ">Head office</option>}
          {options.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
        <select aria-label="Terminal" value={device} onChange={(e) => pick(e.target.value)}>
          {[...new Set(['T1','T2','Mobile',...devices().filter(d=>d.outlet===location).map(d=>d.device)])].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        {shift && (
          <a className="primary" target="_blank" rel="noopener" href={'?display=' + shift.id}>
            Customer display
          </a>
        )}
        <span className="tag">{shift ? shift.cashier + ' · ' + shift.id : 'Shift closed'}</span>
      </div>
      {notice}
      {!terminalEnabled(location,device)&&<p role="alert">Suspended terminal · contact head office.</p>}
      {!actor && <Station outlet={location} device={device} />}
      {pendingSales()
        .filter((s) => s.outlet === location && shiftAccess(location,shifts().find(x=>x.id===s.shift)?.cashier||''))
        .map((s) => (
          <section className="panel line" key={s.id}>
            <span>
              {reversed.has(s.id) ? 'Reversed · check refund' : 'Offline cash'} · {s.id} ·{' '}
              {money(s.sale || 0)} · {pickText(s.allocations)}
            </span>
            <button onClick={() => run(() => reconcileSale(s.id), 'Reviewed locally')}>
              Reconcile receipt
            </button>
          </section>
        ))}
      {!terminalEnabled(location,device)?null:shift && !shiftAccess(location,shift.cashier) ? <p role="alert">Another cashier owns this shift.</p> : shift ? (
        <Tabs
          key={shift.id}
          items={{
            Billing: <Billing id={shift.id} outlet={location} />,
            'Self scan': <ScanBasket id={shift.id} outlet={location} practice={false} />,
            Training: <ScanBasket id={shift.id} outlet={location} practice />,
            'Collect order': <EditorForm
              title="Collect a prepaid shop order · demo"
              fields={[[ 'order','Ready order ID' ],[ 'proof','Collection reference' ]]}
              label="Confirm collection"
              submit={v=>collectOrder(shift.id,v.order,v.proof)}
            />,
            Drawer: (
              <>
                <div className="line">
                  <h2>Expected cash · {money(drawer(shift))}</h2>
                  <button onClick={() => print()}>Print</button>
                </div>
                <EditorForm
                  title="Cash movement"
                  fields={[
                    ['value', 'Cash in (+) or out (−)', 'integer'],
                    ['reason', 'Reason'],
                  ]}
                  submit={(v) => cashMovement(shift.id, +v.value, v.reason)}
                />
                <EditorForm
                  title="Close this shift"
                  fields={[['counted', 'Counted cash', 'zero']]}
                  label="Close shift"
                  submit={(v) => close(shift.id, +v.counted)}
                />
              </>
            ),
            ...(actor?.role==='Cashier'?{}:{Returns: (
              <EditorForm
                title="Reverse a receipt and return stock"
                fields={[
                  [
                    'ref',
                    'Receipt',
                    journal()
                      .filter(
                        (m) =>
                          m.outlet === location &&
                          Number(m.sale) > 0 &&
                          !journal().some((x) => x.reversed === m.id),
                      )
                      .map((m) => [m.id, m.id + ' · ' + money(m.sale!)]),
                  ],
                  ['reason', 'Reason'],
                ]}
                label="Record refund"
                submit={(v) => refund(shift.id, v.ref, v.reason)}
              />
            )}),
          }}
        />
      ) : (
        <EditorForm
          key={location + device}
          title="Start trading"
          fields={[
            ['cashier', 'Cashier', choices(...(actor?.role==='Cashier'?[actor.alias]:branch?.staff || ['Counter', 'Manager']))],
            ['opening', 'Opening cash', 'zero', 0],
          ]}
          label="Open shift"
          submit={(v) => open(location, device, v.cashier, +v.opening)}
        />
      )}
      <ReceiptHistory key={location} outlet={location} />
      <h2>Shift register</h2>
      <Grid head={['Shift', 'Operator', 'Sales · net', 'Expected cash', 'Variance']}>
        {shifts()
          .filter((s) => s.outlet === location)
          .map((s) => (
            <tr key={s.id}>
              <td>
                {s.id}
                <small>
                  {s.device} · {new Date(s.start).toLocaleString()}
                </small>
              </td>
              <td>{s.cashier}</td>
              <td>{money(receipts(s.id).reduce((a, x) => a + (x.sale || 0), 0))}</td>
              <td>{money(drawer(s))}</td>
              <td>{s.end ? money(s.counted! - drawer(s)) : 'Open'}</td>
            </tr>
          ))}
      </Grid>
    </>
  )
}
function Billing({ id, outlet }: { id: string; outlet: string }) {
  const c = window.BimContent,
    items = tillProducts(outlet),
    lots = lotStock(c, outlet),
    stock = availableUnits(c, outlet),
    cart = basket(id),
    rows = Object.entries(cart),
    last = receipts(id).find((x) => Number(x.sale) > 0)
  const [original, replace] = useState('')
  const [reason, explain] = useState('')
  const [agentCode,enterAgent]=useState('')
  const [customer, identify] = useState(''),
    [points, use] = useState(0),
    [cash, set] = useState(0),
    [other, split] = useState(0),
    [method, choose] = useState('Cash'),
    [discount, reduce] = useState(0)
  useAdjustments(id, points, discount)
  const { input, matches } = useSearch('Search name, SKU or batch'),
    { run, notice } = useNotice()
  const reversed = reversals()
  const gross = rows.reduce((sum, [k, n]) => sum + n * (items[+k]?.price || 0), 0),
    total = gross - points - discount
  const proposed=agentPreview(agentCode,customer,total)
  const electronic = method === 'Cash' ? 0 : method === 'Split' ? other : total,
    received = ['Cash', 'Split'].includes(method) ? cash : 0
  function change(i: number, qty: number) {
    run(() => {
      if (qty > stock[i] && qty > (cart[i] || 0)) throw Error('Insufficient stock.')
      if (qty > 0) cart[i] = qty
      else delete cart[i]
      save('basket.' + id, cart)
    }, 'Bill updated')
  }
  return (
    <>
      <div className="tools">
        {input}
        {held(id).map((bill, i) => (
          <button key={i} disabled={!!rows.length} onClick={() => run(() => {
            hold(id, i)
            set(0)
            split(0)
            choose('Cash')
          })}>
            Resume {i + 1} · {Object.values(bill).reduce((a, b) => a + b, 0)} units
          </button>
        ))}
      </div>
      <details className="panel">
        <summary>Register a demo member</summary>
        <EditorForm fields={[[ 'alias', 'Fictional alias' ]]} label="Register member"
          submit={({alias}) => {
            const ref = registerMember(id, alias)
            replace('')
            explain('')
            identify(ref)
            use(0)
            return ref + ' · ' + alias.toLowerCase() + '@counter.example.test'
          }} />
      </details>
      <Scanner
        outlet={outlet}
        add={(sku, n) => {
          const next = (cart[sku] || 0) + n
          if (!Number.isSafeInteger(next) || next > stock[sku]) throw Error('Insufficient stock.')
          save('basket.' + id, { ...cart, [sku]: next })
        }}
      />
      <div className="split">
        <div className="tiles">
          {items.map((p, i) =>
            p.hidden ||
            !matches(
              p.name.join(' ') +
                ' SKU ' +
                (i + 1) +
                ' ' +
                (c.club.lots[i]?.code || '') +
                ' ' +
                lots
                  .filter((l) => l.sku === i)
                  .map((l) => l.code)
                  .join(' '),
            ) ? null : (
              <button key={i} disabled={!stock[i]} onClick={() => change(i, (cart[i] || 0) + 1)}>
                <img src={photo(p.img)} alt="" />
                {p.name[0]}
                <small>
                  {money(p.price)} · {stock[i]} in stock
                </small>
              </button>
            ),
          )}
        </div>
        <div>
          <section className="panel">
            <h2>Counter sale</h2>
            <small>Local payment simulation</small>
            {rows.map(([key, n]) => (
              <div className="line" key={key}>
                {items[+key]?.name[0] || 'Unavailable'}
                <div className="actions">
                  <button aria-label="Decrease quantity" onClick={() => change(+key, n - 1)}>−</button>
                  {n}
                  <button aria-label="Increase quantity" onClick={() => change(+key, n + 1)}>+</button>
                </div>
              </div>
            ))}
            <label>
              Member
              <select
                value={customer}
                onChange={(e) => {
                  replace('')
                  explain('')
                  identify(e.target.value)
                  use(0)
                }}
              >
                <option value="">Walk-in</option>
                {customers()
                  .filter((u) => !inactive(u.ref))
                  .map((u) => (
                    <option key={u.ref} value={u.ref}>
                      {u.name} · {u.ref}
                    </option>
                  ))}
              </select>
            </label>
            {staff()?.role!=='Cashier' && <label>
              Exchange receipt
              <select value={original} onChange={e => { replace(e.target.value); explain('') }}>
                <option value="">New sale</option>
                {journal().filter(m => m.outlet === outlet && (m.sale || 0) > 0 &&
                  (m.customer || '') === customer && !reversed.has(m.id)).map(m =>
                  <option key={m.id} value={m.id}>{m.id} · {money(m.sale!)}</option>)}
              </select>
            </label>}
            {original && <>
              <p>Refund the original tender and charge the full replacement bill together.</p>
              <label>Exchange reason<input value={reason} onChange={e => explain(e.target.value)} /></label>
            </>}
            {attributionOn()&&<div>
              <label>Agent code or demo QR<input list="agents" value={agentCode} onChange={e=>enterAgent(e.target.value)}/></label>
              <datalist id="agents">{customers().filter(c=>approved(c,0)).map(c=><option key={c.ref} value={c.ref}>{c.name}</option>)}</datalist>
              {agentCode&&<><p role="status">{proposed?proposed.agent+' · '+money(proposed.estimate)+' estimate only · no payout':'Check agent or self-attribution'}</p><button onClick={()=>enterAgent('')}>Remove attribution</button></>}
            </div>}
            {customer && (
              <label>
                Redeem · {balance(customer).available} available
                <input type="number" min={0} value={points} onChange={(e) => use(+e.target.value)} />
              </label>
            )}
            <label>
              Discount LKR
              <input disabled={staff()?.role==='Cashier'} type="number" min={0} value={discount} onChange={(e) => reduce(+e.target.value)} />
            </label>
            <label>
              Payment
              <select value={method} onChange={(e) => choose(e.target.value)}>
                {['Cash', 'Card', 'QR', 'Split', 'Store credit'].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            {method === 'Store credit' && (
              <p>
                {customer
                  ? 'Available credit · ' + money(balance(customer).credit)
                  : 'Select a member with credit.'}
              </p>
            )}
            {method === 'Split' && (
              <label>
                Card portion
                <input type="number" min={1} value={other} onChange={(e) => split(+e.target.value)} />
              </label>
            )}
            {['Cash', 'Split'].includes(method) && (
              <label>
                Cash received
                <input type="number" min={0} value={cash} onChange={(e) => set(+e.target.value)} />
              </label>
            )}
            <div className="line">
              <strong>Total</strong>
              <strong>{money(total)}</strong>
            </div>
            <output aria-live="polite">Change · {money(Math.max(0, received + electronic - total))}</output>
            <div className="actions">
              <button
                disabled={!rows.length}
                onClick={() => {
                  save('basket.' + id, {})
                  replace('')
                  explain('')
                  reduce(0)
                  use(0)
                  set(0)
                  split(0)
                  identify('')
                  choose('Cash')
                }}
              >
                Clear
              </button>
              <button
                disabled={!rows.length || !!(original || discount || points || customer)}
                onClick={() => run(() => { hold(id); set(0); split(0); choose('Cash') }, 'Bill held')}
              >
                Hold
              </button>
              <button
                className="primary"
                disabled={!rows.length || total <= 0 || received + electronic < total}
                onClick={() => {
                  if (
                    discount &&
                    !confirm('Approve the simulated manager discount of ' + money(discount) + '?')
                  )
                    return
                  run(() => {
                    if(agentCode&&(!proposed||!confirm('Confirm demo attribution to '+proposed.agent+'?')))throw Error('Review agent attribution.')
                    const tender = {agentCode, customer, points, discount, method, cash: received, electronic }
                    if (original) exchange(id, original, reason, tender)
                    else charge(id, tender)
                    replace('')
                    explain('')
                    choose('Cash')
                    set(0)
                    split(0)
                    use(0)
                    enterAgent('')
                    identify('')
                    reduce(0)
                  }, 'Sale recorded')
                }}
              >
                {original ? 'Complete exchange' : 'Complete sale'}
              </button>
            </div>
            {notice}
          </section>
          {last && (
            <article className="panel receipt">
              <BrandSeal size={52} />
              <h2>Receipt · {last.id}</h2>
              {reversed.has(last.id) && <strong>Reversed</strong>}
              <ReceiptLines row={last} names={items.map(item => item.name[0])} />
              {last.attribution&&<p>Agent {last.attribution.agent} · estimate only {money(last.attribution.estimate)}</p>}
              <p>Lots · {pickText(last.allocations) || 'Legacy receipt'}</p>
              {last.offline && <p>Offline cash</p>}
              {!!last.earned && <p>Earned · {last.earned} points</p>}
              <b>{money(last.sale!)}</b>
              <p>{last.method} · Change {last.paid === undefined ? 'Unavailable' : money(last.paid - last.sale!)}</p>
              <button onClick={() => printReceipt('current')}>Print receipt</button>
            </article>
          )}
        </div>
      </div>
    </>
  )
}

function printReceipt(target: 'copy' | 'current') {
  document.body.dataset.receiptPrint = target
  try { window.print() } finally { delete document.body.dataset.receiptPrint }
}

function ReceiptLines({row, history = [], names}: {row: Movement; history?: Movement[]; names?: string[]}) {
  const {lines, gross, discount, points, reconciled} = breakdown(row, history)
  const signed = (value?: number) => value === undefined ? 'Unavailable' :
    (value > 0 ? '+' : '') + money(value)
  return <>
    {lines.map(({sku,units,amount}) =>
      <p key={sku}>{names?.[+sku] || 'SKU ' + (+sku+1)} × {units} · {amount === undefined ? 'Unavailable' : money(amount)}</p>)}
    <p>Gross · {gross === undefined ? 'Unavailable' : money(gross)}</p>
    <p>Discount · {signed(discount)} / Points · {signed(points)}</p>
    {!reconciled && <p role="status">Incomplete or inconsistent historical breakdown. Check the original receipt.</p>}
  </>
}

function ReceiptHistory({outlet}: {outlet: string}) {
  const [day, changeDay] = useState(today)
  const [selected, select] = useState('')
  const reversed = reversals()
  const history = journal()
  const list = history.filter(m => m.outlet === outlet && m.sale &&
    new Date(m.at + 19800000).toISOString().slice(0, 10) === day)
  const receipt = list.find(m => m.id === selected)
  const net = list.reduce((n, m) => n + (m.sale || 0), 0)
  const electronic = list.reduce((n, m) => n + (m.electronic || 0), 0)
  return <details className="panel" onToggle={e => { if (!e.currentTarget.open) select('') }}>
    <summary>Daily sales and receipt copies</summary>
    <label>Trading date · Colombo<input type="date" value={day}
      onChange={e => { changeDay(e.target.value); select('') }} /></label>
    <p>Net sales · {money(net)} / Cash · {money(net - electronic)} / Non-cash · {money(electronic)}</p>
    {!list.length ? <p>No receipts for this date.</p> :
      <label>Receipt history<select value={selected} onChange={e => select(e.target.value)}>
        <option value="">Select a receipt</option>
        {list.map(m => <option key={m.id} value={m.id}>{m.id} · {money(m.sale!)} · {m.method}</option>)}
      </select></label>}
    {receipt && <article className="receiptCopy">
      <BrandSeal size={52} />
      <h2>Demo receipt copy · {receipt.id}</h2>
      <p>{outlet} · {day} · {receipt.shift}</p>
      {receipt.attribution&&<p>Agent {receipt.attribution.agent} · estimate only {money(receipt.attribution.estimate)}</p>}
      {receipt.reversed && <p>Reversal of {receipt.reversed}</p>}
      {reversed.has(receipt.id) && <strong>Reversed</strong>}
      {read('exchange.' + receipt.id, '') && <p>Replacement for {read('exchange.' + receipt.id, '')}</p>}
      <ReceiptLines row={receipt} history={history} />
      <p>{pickText(receipt.allocations)}</p>
      <strong>{receipt.method} · {money(receipt.sale!)}</strong>
      {receipt.paid !== undefined && <p>Tender · {money(receipt.paid)} / Change · {money(receipt.paid - receipt.sale!)}</p>}
      <button onClick={() => printReceipt('copy')}>Reprint receipt</button>
    </article>}
    {receipt?.prices && Number(receipt.sale)>0 && !reversed.has(receipt.id) && staff()?.role!=='Cashier' &&
      Object.values(receipt.units).reduce((a,n)=>a-n,0)>1 && <PartialQuote key={receipt.id} receipt={receipt}/>}
  </details>
}
