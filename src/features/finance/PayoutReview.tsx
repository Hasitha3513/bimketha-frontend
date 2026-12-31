import {useState,useEffect,type FormEvent} from 'react'
import {request} from '../../shared/api'
import type {Balance} from '../partners/CommissionBalance'
import {PayoutTerms} from '../identity/PayoutPolicy'

type Withdrawal={id:string;amount:string;state:string;checked_by:string|null;reviewer:string|null;current:boolean}
type Account={balance:Balance;payee:string|null;requests:Withdrawal[]}
type History={action:string;actor:string;owner:string;target:string;reason:string;reference:string|null;created:string}
type Desk={actor:string;finance:boolean;manager:boolean;active:boolean;accounts:Account[];history:History[]}
const titles:Record<string,string>={verify_payee:'Verify payee',revoke_payee:'Revoke verification',hold:'Place hold',review_hold:'Review hold',release_hold:'Release hold',review_reversal:'Review reversal',finance_check:'Check payout',record_transfer:'Record transfer',approve:'Approve withdrawal',reject:'Reject withdrawal'}

export function PayoutReview({outlet}:{outlet:string}){
  const base='outlets/'+encodeURIComponent(outlet)+'/'
  const url=base+'payout-review'
  const [desk,set]=useState<Desk>()
  const [busy,wait]=useState(true)
  const [message,say]=useState('Loading…')
  useEffect(()=>{
    const ctrl=new AbortController()
    request<Desk>(url,undefined,ctrl.signal).then(d=>{set(d);say('Ready')}).catch(()=>{if(!ctrl.signal.aborted)say('Unable to open commission review. Check your outlet access.')}).finally(()=>{if(!ctrl.signal.aborted)wait(false)})
    return ()=>ctrl.abort()
  },[url])
  function form(action:string,target:string){
    const name=titles[action]
    async function submit(e:FormEvent<HTMLFormElement>){
      e.preventDefault()
      if(busy)return
      const values=Object.fromEntries(new FormData(e.currentTarget))
      const data={...values,key:crypto.randomUUID(),action}
      wait(true)
      try{
        if(action==='approve'||action==='reject'){
          await request(base+'partners',{...data,request:target})
          set(await request<Desk>(url))
        }else set(await request<Desk>(url,{...data,target}))
        say(name+' · Recorded')
      }catch{say('Not confirmed. Refresh and check current terms, transfer day, evidence and reviewer permissions.')}
      finally{wait(false)}
    }
    return <form key={target+action} aria-label={name} onSubmit={submit}>
      {action==='verify_payee'&&<label>Verified bank payee reference<input required name="reference" maxLength={64} placeholder="PAYEE-TEST" pattern="PAYEE-[A-Za-z0-9_\-]+"/></label>}
      {action==='record_transfer'&&<label>Unique sandbox transfer reference<input required name="reference" maxLength={64} pattern="[A-Za-z0-9_\-]+"/></label>}
      <label>Reason or evidence<input required name="reason" maxLength={80}/></label>
      <button disabled={busy}>{name}</button>
    </form>
  }
  return <section className="supplyDesk">
    <h1>Commission payout review</h1>
    <p>Sandbox · {outlet} · LKR. Enter synthetic reference codes only. Never enter bank account numbers. No money is sent.</p>
    <button disabled={busy} onClick={()=>location.reload()}>Refresh</button>
    <p role="status">{message}</p>
    {desk&&!desk.active&&<p>Awaiting approval of the first commission payout policy.</p>}
    {desk?.active&&<>
      {desk.accounts.length?<PayoutTerms rules={desk.accounts[0].balance.rules}/>:<p>No agent agreements.</p>}
      {desk.accounts.map(({balance:b,payee,requests})=>{
        const finance=desk.finance&&desk.actor!==b.owner
        const manager=desk.manager&&desk.actor!==b.owner
        return <article key={b.owner}>
          <h2>Agent · {b.owner}</h2>
          <p>Available {b.available} · Reserved {b.reserved} · Paid this week {b.weekly_paid} · Request limit {b.requestable}</p>
          <p>{payee?'Verified · '+payee:'Payee not verified'}</p>
          {finance&&form(payee?'revoke_payee':'verify_payee',b.owner)}
          {requests.map(r=><section key={r.id}>
            <h3>Withdrawal · LKR {r.amount} · {r.state}</h3>
            <p>{r.id} · Finance {r.checked_by||'pending'} · Manager {r.reviewer||'pending'}</p>
            {!r.current&&<p>Check the current balance, agreement, payee and policy. Reject obsolete requests to release the reservation.</p>}
            {r.current&&r.state==='pending'&&!r.checked_by&&finance&&form('finance_check',r.id)}
            {r.current&&r.state==='pending'&&r.checked_by&&r.checked_by!==desk.actor&&manager&&form('approve',r.id)}
            {r.current&&r.state==='approved'&&r.reviewer!==desk.actor&&finance&&form('record_transfer',r.id)}
            {manager&&form('reject',r.id)}
          </section>)}
          <h3>Commission and holds</h3>
          {b.earnings.map(e=><section key={e.entry}>
            <p>Sale {e.source} · LKR {e.amount} · {e.status}</p>
            <p>Clears {new Date(e.clears).toLocaleString()} · Unpaid cleared earnings {e.remaining}</p>
            {e.review_due&&<strong>Review due {new Date(e.review_due).toLocaleString()}</strong>}
            {finance&&e.review_due&&form('review_hold',e.entry)}
            {finance&&!['reversed','paid'].includes(e.status)&&form(e.held?'release_hold':'hold',e.entry)}
            {e.reversal_review&&<><p>Review the reversal before the next statement. The original debit remains on the ledger.</p>{finance&&form('review_reversal',e.entry)}</>}
          </section>)}
        </article>
      })}
      <h2>Review history</h2>
      {desk.history.map((h,i)=><article key={i}>
        <strong>{titles[h.action]} · {new Date(h.created).toLocaleString()}</strong>
        <p>Agent {h.owner} · Staff {h.actor} · Target {h.target}</p>
        <p>{h.reason} {h.reference}</p>
      </article>)}
    </>}
  </section>
}
