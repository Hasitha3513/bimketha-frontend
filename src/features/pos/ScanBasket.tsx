import { useState } from 'react'
import { useNotice } from '../admin/controls'
import { money } from '../admin/ui'
import { lotStock } from '../inventory/lots'
import { type Bill, checkScans, handover } from './register'
import { findScan } from './station'

export function ScanBasket({id,outlet,practice}:{id:string;outlet:string;practice:boolean}){
  const [items,set]=useState<Bill>({})
  const [packed,count]=useState('')
  const [cash,tender]=useState('')
  const {run,notice}=useNotice()
  const c=window.BimContent
  const lines=Object.entries(items)
  const gross=lines.reduce((a,[k,n])=>a+n*(c.products[+k]?.price||0),0)
  function update(next:Bill){
    set(next)
    count('')
    tender('')
  }
  return <section className="panel">
    <h2>{practice?'Training · no sale':'Assisted self scan'}</h2>
    <p>{practice?'Practice cash only. No receipt, reward, drawer or stock changes.':
      'Hand the basket to the cashier for payment in Billing. No stock is reserved.'} Leaving this tab discards unfinished scans.</p>
    <form className="tools" onSubmit={event=>{
      event.preventDefault()
      const form=event.currentTarget
      run(()=>{
        const sku=findScan(String(new FormData(form).get('code')),c.products,lotStock(c,outlet))
        const next:Bill={...items,[sku]:(items[sku]||0)+1}
        checkScans(id,next,Object.values(next).reduce((a,n)=>a+n,0))
        update(next)
        form.reset()
      },'Added one pack')
    }}>
      <label>Pack SKU or batch<input name="code" required /></label>
      <button>Add scan</button>
    </form>
    {!lines.length && <p>No scans yet.</p>}
    {lines.map(([k,n])=><div className="line" key={k}>
      <span>{c.products[+k]?.name[0]} × {n}</span>
      <button onClick={()=>run(()=>{
        const next={...items}
        if(--next[k]===0)delete next[k]
        update(next)
      },'Removed one pack')}>Remove one SKU-{+k+1}</button>
    </div>)}
    {lines.length>0 && <>
      <p>Gross · {money(gross)}</p>
      <div className="tools">
        <label>Bag count<input type="number" min="1" value={packed} onChange={e=>count(e.target.value)} /></label>
        {practice && <label>Practice cash<input type="number" min="0" value={cash} onChange={e=>tender(e.target.value)} /></label>}
        {practice?<button onClick={()=>run(()=>{
          const total=checkScans(id,items,+packed)
          if(!Number.isSafeInteger(+cash)||+cash<total)throw Error('Enter enough practice cash.')
          update({})
        },'Practice finished · Change '+money(+cash-gross))}>Finish practice</button>:
        <button onClick={()=>run(()=>{
          handover(id,items,+packed)
          update({})
        },'Handed over · open Billing to review and take payment')}>Hand to cashier</button>}
        <button onClick={()=>run(()=>update({}),'Scans cleared')}>Cancel scans</button>
      </div>
    </>}
    {notice}
  </section>
}
