import { assess } from './policies/checks'
import { policies } from './policies/index'
import { settings } from '../orders/fulfillment'
import { Analytics } from '../analytics/Analytics'
import { useState } from 'react'
import { money, Metrics } from '../admin/ui'
import { availableUnits } from '../inventory/stock'
import { allOrders } from '../orders/fulfillment'
import { trial } from '../finance/books'
import { purchases, runs } from '../warehouse/supply'
import { outlets, transfers } from '../partners/network'
import { rows, type Screen } from './directory'
export function Insight({ screen: s }: { screen: Screen }) {
  const sales = allOrders(),
    low = availableUnits(window.BimContent)
      .map((n, i) => ({ n, i }))
      .filter((x) => x.n < 10),
    ledger = trial()
  if (s.type === 'calc') return <Calculator key={s.id} screen={s} />
  if (s.type === 'ai' || /forecast|digital twin|reorder suggestions/i.test(s.title)) return <Analytics />
  if (s.type === 'dashboard') {
    const k = s.group
    const values: [string, string | number][] =
      k === 'Bulk & packaging' || k === 'Warehouse & procurement'
        ? [
            ['Received lots', purchases().filter((p) => p.lot).length],
            ['Pack runs', runs().length],
            ['QC pending', runs().filter((x) => x.status === 'Quality review').length],
            ['Low stock', low.length],
          ]
        : k === 'Franchise member' || k === 'Wholesale & distribution'
          ? [
              ['Outlets', outlets().length],
              ['Unquoted', transfers().filter((t) => t.state === 'Requested').length],
              ['In transit', transfers().filter((t) => t.state === 'Sent').length],
              ['Received', transfers().filter((t) => t.state === 'Received').length],
            ]
          : [
              ['Sales', money(ledger.sales)],
              ['Orders', sales.length],
              ['To dispatch', sales.filter((x) => x.order.stage === 1).length],
              ['Low stock', low.length],
            ]
    return <Metrics values={values} />
  }
  if (s.type === 'calendar' || s.type === 'timeline' || s.type === 'kanban') {
    const events = rows(s)
      .filter((x) => x.status !== 'Archived')
      .sort((a, b) => (a.values[1] || '').localeCompare(b.values[1] || ''))
    return (
      <ol className="timeline">
        {events.map((x) => (
          <li key={x.id}>
            {x.values.join(' · ')} <span className="tag">{x.status}</span>
          </li>
        ))}
      </ol>
    )
  }
  if (s.type === 'faq')
    return (
      <>
        {rows(s)
          .filter((x) => x.status === 'Published')
          .map((x) => (
            <details key={x.id} className="panel">
              <summary>{x.values[0]}</summary>
              {x.values[1]}
            </details>
          ))}
      </>
    )
  return null
}

function Calculator({screen}:{screen:Screen}){
  const policy=policies[screen.id]
  const fields=policy.inputs.map(x=>x.label)
  const capacity=screen.id==='UX-08-030'
  const [values,set]=useState(()=>fields.map(label=>['Agent rate','Rate percent'].includes(label)
    ? String(settings().commission) : ['Returned value','Excluded sales'].includes(label) ? '0' : ''))
  const [waste,loss]=useState('0')
  function estimate(){
    if(values.some(v=>v===''))return 'Enter all amounts to compare.'
    const args=[...values]
    try {
      if(capacity){
        if(!waste || !Number.isFinite(+waste) || +waste<0 || +waste>+args[0])return 'Check waste against available grams.'
        args[0]=String(Math.round((+args[0]-Number(waste))*100)/100)
      }
      const result=assess(policy,fields,args)
      const remaining=capacity && result.allowed ? ' · '+Number((+args[0]-result.amount!*+args[1]).toFixed(2))+' g left' : ''
      return result.summary+remaining
    } catch(e){return (e as Error).message}
  }
  return <section className="panel" aria-label="Scenario calculator">
    <h3>{screen.title} · demo estimate</h3>
    <div className="form">
      {policy.inputs.map(({label,kind},i)=><label key={label}>{label}
        <input type="number" min={0} step={kind==='count'||kind==='zero'?1:0.01}
          value={values[i]} onChange={e=>set(values.map((v,j)=>i===j?e.target.value:v))}/>
      </label>)}
      {capacity && <label>Waste g<input type="number" min={0} step="0.01" value={waste} onChange={e=>loss(e.target.value)}/></label>}
    </div>
    <output aria-live="polite">{estimate()}</output>
    <p>Scenario only. No price, stock or journal changes.</p>
  </section>
}
