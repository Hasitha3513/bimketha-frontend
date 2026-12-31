import {useState,useEffect,type FormEvent} from 'react'
import {request} from '../../shared/api'
import type {Cycles} from '../identity/SettlementPolicy'

type Period={reference:string;through:string;cash:string;cod:string;remitted:string;entries:string[];preparer:string|null;evidence:string|null}
type Dispute={reference:string;statement:string;partner:string;amount:string;reason:string;investigation:string|null;escalation:string|null;actions:string[]}
type History={action:string;actor:string;reference:string;reason:string;created:string;details:Partial<Period>&{amount?:string}}
type Desk={actor:string;role:string;rules:Cycles|null;periods:Period[];disputes:Dispute[];history:History[]}
const titles:Record<string,string>={investigate:'Record finance investigation',accept:'Accept dispute',decline:'Decline dispute',escalate:'Escalate to owner',owner_accept:'Owner accept',owner_decline:'Owner decline',reconcile:'Submit reconciliation',confirm:'Confirm reconciliation'}

export function SettlementReview({outlet}:{outlet:string}){
  const url='outlets/'+encodeURIComponent(outlet)+'/settlement-review'
  const [desk,set]=useState<Desk>()
  const [busy,wait]=useState(true)
  const [message,say]=useState('Loading…')
  useEffect(()=>{
    const ctrl=new AbortController()
    request<Desk>(url,undefined,ctrl.signal).then(d=>{set(d);say('Ready')}).catch(()=>{if(!ctrl.signal.aborted)say('Cannot open this outlet. Check your access.')}).finally(()=>{if(!ctrl.signal.aborted)wait(false)})
    return ()=>ctrl.abort()
  },[url])
  function submit(reference:string,action:string){
    return async(e:FormEvent<HTMLFormElement>)=>{
      e.preventDefault()
      if(busy)return
      const values=Object.fromEntries(new FormData(e.currentTarget))
      wait(true)
      try{
        set(await request<Desk>(url,{...values,key:crypto.randomUUID(),reference,action}))
        say(titles[action]+' · Recorded')
      }catch{say('Not confirmed. Refresh and check the amounts, reviewer and current policy.')}
      finally{wait(false)}
    }
  }
  const reason=<label>Evidence or reason<input required name="reason" maxLength={80}/></label>
  return <section className="supplyDesk">
    <h1>Settlement review</h1>
    <p>Sandbox · {outlet} · LKR</p>
    <button disabled={busy} onClick={()=>location.reload()}>Refresh</button>
    <p role="status">{message}</p>
    {desk&&!desk.rules&&<p>Awaiting approval of the first settlement policy.</p>}
    {desk?.rules&&<>
      {desk.role!=='manager'&&<>
        <h2>Cash and COD · {desk.rules.cash}</h2>
        <p>Compare net movements with your independent records. Enter negative totals for net refunds. COD remittances are separate from other cash.</p>
        {!desk.periods.length&&<p>No completed periods awaiting reconciliation.</p>}
        {desk.periods.map(p=>{
          const action=p.preparer?'confirm':'reconcile'
          return <article key={p.reference+action}>
            <h3>Through {p.through}</h3>
            <p>Cash {p.cash} · COD collected {p.cod} · COD remitted {p.remitted}</p>
            <details><summary>{p.entries.length} ledger references</summary>{p.entries.map(id=><p key={id}>{id}</p>)}</details>
            {p.preparer&&<p>Prepared by {p.preparer} · {p.evidence}</p>}
            {p.preparer===desk.actor?<p>Waiting for a different reviewer.</p>:
            <form onSubmit={submit(p.reference,action)} aria-label={titles[action]}>
              <label>Net cash<input required name="cash" type="number" step=".01"/></label>
              <label>Net COD collected<input required name="cod" type="number" step=".01"/></label>
              <label>Net COD remitted<input required name="remitted" type="number" step=".01"/></label>
              {reason}<button disabled={busy}>{titles[action]}</button>
            </form>}
          </article>
        })}
      </>}
      <h2>Open disputes</h2>
      {!desk.disputes.length&&<p>No open disputes.</p>}
      {desk.disputes.map(d=><article key={d.reference}>
        <h3>LKR {d.amount} · {d.reason}</h3>
        <p>Statement {d.statement} · Partner {d.partner}</p>
        <p>Finance · {d.investigation||'Awaiting investigation'}</p>
        {d.escalation&&<p>Owner review requested · {d.escalation}</p>}
        {!d.actions.length&&<p>Waiting for an independent reviewer.</p>}
        {d.actions.map(a=><form key={a} aria-label={titles[a]} onSubmit={submit(d.reference,a)}>{reason}<button disabled={busy}>{titles[a]}</button></form>)}
      </article>)}
      <h2>Review history</h2>
      {desk.history.map(e=><article key={e.action+e.reference}><strong>{titles[e.action]} · {new Date(e.created).toLocaleString()}</strong>
        <p>{e.reason} · {e.actor} · {e.reference}</p>
        {e.details.through&&<p>Through {e.details.through} · Cash {e.details.cash} · COD {e.details.cod} · Remitted {e.details.remitted}</p>}
        {e.details.amount&&<p>LKR {e.details.amount}</p>}
      </article>)}
    </>}
  </section>
}
