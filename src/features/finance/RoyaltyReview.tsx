import {useState,useEffect,type FormEvent} from 'react'
import {request} from '../../shared/api'
import {Monthly,RoyaltySummary,type Ledger,type Statement} from '../partners/RoyaltySummary'

type Activity={id:string;actor:string;target:string;action:string;reason:string;reference:string|null;amount:string|null}
type Account=Ledger&{owner:string;name:string;offsets:boolean;preview:Statement|null;pending:Activity|null;reviewer:string|null;history:Activity[]}
type Desk={actor:string;role:string;accounts:Account[]}

export function RoyaltyReview({outlet}:{outlet:string}){
  const url='outlets/'+encodeURIComponent(outlet)+'/royalty-review'
  const [desk,set]=useState<Desk>()
  const [busy,wait]=useState(true)
  const [message,say]=useState('Loading…')
  useEffect(()=>{
    const ctrl=new AbortController()
    request<Desk>(url,undefined,ctrl.signal).then(d=>{set(d);say('Ready')}).catch(()=>{if(!ctrl.signal.aborted)say('Check outlet access.')}).finally(()=>{if(!ctrl.signal.aborted)wait(false)})
    return ()=>ctrl.abort()
  },[url])
  function form(a:Account,action:string,name:string){
    const draft=!a.pending
    async function submit(e:FormEvent<HTMLFormElement>){
      e.preventDefault()
      const el=e.currentTarget
      const d=new FormData(el)
      const args=draft?{reference:d.get('reference'),...(action==='statement'?{amount:a.preview?.amount,month:a.preview?.month}:{amount:d.get('amount')})}:{target:a.pending?.id}
      wait(true)
      try{
        set(await request<Desk>(url,{owner:a.owner,key:crypto.randomUUID(),reason:d.get('reason'),action,...args}))
        say(name+' · Recorded')
        el.reset()
      }catch{say('Check approval, evidence, balance and reconciliation. Refresh before retrying.')}
      finally{wait(false)}
    }
    return <form aria-label={name} onSubmit={submit}>
      {draft&&action!=='statement'&&<label>Amount (LKR)<input required name="amount" min=".01" max={a.balance} step=".01" type="number"/></label>}
      {draft&&<label>Evidence reference<input required name="reference" maxLength={160}/></label>}
      <label>Decision reason<input required name="reason" maxLength={80}/></label>
      <button disabled={busy}>{name}</button>
    </form>
  }
  const finance=desk&&['both','finance'].includes(desk.role)
  return <section>
    <h2>Franchise royalty review</h2>
    <p>Finance prepares and posts each entry. The Business Owner reviews it independently. Use unique sandbox references. No money moves.</p>
    <p role="status">{message}</p>
    {desk&&!desk.accounts.length&&<p>No franchise agreement for this outlet.</p>}
    {desk?.accounts.map(a=><article key={a.owner}>
      <h3>{a.name} · {a.owner}</h3>
      <RoyaltySummary data={a}/>
      {a.preview?<section><h4>Next closed month</h4><Monthly row={a.preview}/></section>:<p>No closed month awaiting issue.</p>}
      {a.pending&&<p>{a.pending.action} · LKR {a.pending.amount} · {a.pending.reference} · {a.pending.reason} · {a.reviewer?'Approved by '+a.reviewer:'Awaiting owner approval'}</p>}
      {desk.actor!==a.owner&&(a.pending?<section>
        {desk.role==='owner'&&!a.reviewer&&form(a,'approve','Approve entry')}
        {desk.role==='owner'&&form(a,'reject','Reject entry')}
        {finance&&a.reviewer&&form(a,'post','Post entry')}
      </section>:finance&&<section>
        {a.preview&&form(a,'statement','Prepare statement')}
        {Number(a.balance)>0&&form(a,'payment','Record payment')}
        {Number(a.balance)>0&&a.offsets&&form(a,'offset','Request credit offset')}
      </section>)}
      <details><summary>Royalty history</summary>{a.history.map(x=><p key={x.id}>{x.action} · {x.amount} {x.reference} · {x.reason} · {x.actor} · {x.reference?x.id:x.target}</p>)}</details>
    </article>)}
  </section>
}
