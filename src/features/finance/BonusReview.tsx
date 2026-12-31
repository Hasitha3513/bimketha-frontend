import {useState,useEffect,type FormEvent} from 'react'
import {request} from '../../shared/api'
import {BonusProgress,type Month} from '../partners/BonusProgress'

type Activity={id:string;actor:string;target:string;action:string;reason:string;month:string;amount:string}
type Account={owner:string;name:string;months:Month[];pending:Activity|null;reviewer:string|null;history:Activity[]}
type Desk={actor:string;role:string;accounts:Account[]}

export function BonusReview({outlet}:{outlet:string}){
  const url='outlets/'+encodeURIComponent(outlet)+'/bonus-review'
  const [desk,set]=useState<Desk>()
  const [busy,wait]=useState(true)
  const [message,say]=useState('Loading…')
  useEffect(()=>{
    const ctrl=new AbortController()
    request<Desk>(url,undefined,ctrl.signal).then(d=>{set(d);say('Ready')}).catch(()=>{if(!ctrl.signal.aborted)say('Check outlet access.')}).finally(()=>{if(!ctrl.signal.aborted)wait(false)})
    return ()=>ctrl.abort()
  },[url])
  function form(a:Account,action:string,name:string,m?:Month){
    async function submit(e:FormEvent<HTMLFormElement>){
      e.preventDefault()
      const el=e.currentTarget
      const d=new FormData(el)
      const args=m?{amount:m.adjustment,month:m.month}:{target:a.pending?.id}
      wait(true)
      try{
        set(await request<Desk>(url,{owner:a.owner,key:crypto.randomUUID(),reason:d.get('reason'),action,...args}))
        say(name+' · Recorded')
        el.reset()
      }catch{say('Check holds, reconciliation and approvals. Refresh before retrying.')}
      finally{wait(false)}
    }
    return <form aria-label={name} onSubmit={submit}>
      <label>Decision reason<input required name="reason" maxLength={80}/></label>
      <button disabled={busy}>{name}</button>
    </form>
  }
  const finance=desk&&['finance','both'].includes(desk.role)
  return <section>
    <h2>Agent bonus review</h2>
    <p>Finance reviews a closed month. The Business Owner approves. Finance then posts to the agent ledger. Payout follows the outlet withdrawal rules.</p>
    <p role="status">{message}</p>
    {desk&&!desk.accounts.length&&<p>No agent agreement at this outlet.</p>}
    {desk?.accounts.map(a=><article key={a.owner}>
      <h3>{a.name} · {a.owner}</h3>
      {!a.months.length&&<p>No eligible sales under monthly terms.</p>}
      {a.months.map(m=><section key={m.month}>
        <BonusProgress row={m}/>
        {desk.actor!==a.owner&&!a.pending&&finance&&Number(m.adjustment)!==0&&form(a,'review','Review bonus '+m.month.slice(0,7),m)}
      </section>)}
      {a.pending&&<section>
        <p>{a.pending.month.slice(0,7)} · LKR {a.pending.amount} · {a.pending.reason} · {a.reviewer?'Approved by '+a.reviewer:'Awaiting owner approval'}</p>
        {desk.actor!==a.owner&&<>
          {desk.role==='owner'&&!a.reviewer&&form(a,'approve','Approve bonus')}
          {desk.role==='owner'&&form(a,'reject','Reject bonus')}
          {finance&&a.reviewer&&form(a,'post','Post bonus')}
        </>}
      </section>}
      <details><summary>Bonus history</summary>{a.history.map(x=><p key={x.id}>{x.month.slice(0,7)} · {x.action} · LKR {x.amount} · {x.reason} · {x.actor} · {x.action==='review'?x.id:x.target}</p>)}</details>
    </article>)}
  </section>
}
