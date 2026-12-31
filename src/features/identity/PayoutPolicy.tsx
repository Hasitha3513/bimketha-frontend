import {useState} from 'react'
import './refundPolicy.css'

export type PayoutRules={enabled:boolean;days:number;weekday:number;minimum:string;maximum:string;review_days:number}
type Revision={id:string;version:number;author:string;approved_by:string|null;proposal:{reason:string;rules:PayoutRules}}
export type PayoutPanel={defaults:PayoutRules;version:number;pending:Revision|null;history:Revision[]}
const weekdays=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']

export function PayoutTerms({rules:r}:{rules:PayoutRules}){
  return <>
    <p>{r.enabled?'Verified bank transfers on '+weekdays[r.weekday]+' (Sri Lanka)':'Commission payouts paused'}</p>
    <p>Minimum LKR {r.minimum} · Weekly cap LKR {r.maximum} per agent</p>
    <p>New earnings clear {r.days} days after paid handover. Review holds every {r.review_days} days.</p>
  </>
}

function Summary({row}:{row:Revision}){
  return <article>
    <strong>v{row.version} · {row.proposal.reason}</strong>
    <p>Author {row.author} · Reviewer {row.approved_by??'Pending'}</p>
    <PayoutTerms rules={row.proposal.rules}/>
  </article>
}

export function PayoutPolicy({panel,owner,me,disabled,save}:{panel:PayoutPanel;owner:boolean;me:string;disabled:boolean;save:(body:object)=>Promise<void>}){
  const {history,pending,version}=panel
  const active=history[0]
  const [source,load]=useState<Revision|'owner'|null>(pending??active??null)
  const r=source==='owner'
    ? {...( (pending??active)?.proposal.rules??panel.defaults ),days:7,weekday:4,minimum:"1000",maximum:"25000",review_days:7}
    : source?.proposal.rules??panel.defaults
  return <details className="refundPolicy" id="payout-policy" open={location.hash==='#payout-policy'}>
    <summary>Commission payout settings · {active?'Active v'+active.version:'Existing rules'}{pending?' · Awaiting review':''}</summary>
    <p>Enter a Decision reason above. Another administrator must approve. A new version requires open withdrawals to be rejected and requested again.</p>
    <p>Finance verifies the payee and checks each payment. A different manager approves. Finance then records the sandbox transfer. No bank transaction is sent.</p>
    {active&&<Summary row={active}/>}
    {pending&&<section><h3>Awaiting payout policy review</h3><Summary row={pending}/>
      {pending.author!==me&&<button disabled={disabled} onClick={()=>save({action:'approve',revision:pending.id})}>Approve payout revision {pending.version}</button>}
    </section>}
    {owner&&<p><button type="button" disabled={disabled} onClick={()=>load('owner')}>Load owner selections</button> Replaces unsaved fields for review. Check the payout switch before submitting.</p>}
    {owner&&<form key={source==='owner'?'owner':source?.id??'defaults'} onSubmit={event=>{
      event.preventDefault()
      const data=new FormData(event.currentTarget)
      const rules={enabled:data.has('enabled'),minimum:data.get('minimum'),maximum:data.get('maximum'),days:Number(data.get('days')),weekday:Number(data.get('weekday')),review_days:Number(data.get('review_days'))}
      void save({version,action:'propose',rules})
    }}>
      <h3>New revision · {source==='owner'?'Owner selections':source?'Based on v'+source.version:'Recommended settings'}</h3>
      <div className="refundGrid">
        <label><input type="checkbox" name="enabled" defaultChecked={r.enabled}/>Allow commission payouts</label>
        <label>Transfer day<select name="weekday" defaultValue={r.weekday}>{weekdays.map((day,i)=><option key={day} value={i}>{day}</option>)}</select></label>
        <label>Clearing delay (days)<input required type="number" name="days" min="0" max="365" defaultValue={r.days}/></label>
        <label>Review holds every (days)<input required type="number" name="review_days" min="1" max="90" defaultValue={r.review_days}/></label>
        <label>Minimum payout (LKR)<input required type="number" name="minimum" min=".01" step=".01" defaultValue={r.minimum}/></label>
        <label>Weekly cap per agent (LKR)<input required type="number" name="maximum" min=".01" step=".01" defaultValue={r.maximum}/></label>
      </div>
      <p>Weeks run Monday to Sunday. Unused balances carry forward. Existing earnings with a recorded delay keep it.</p>
      <button disabled={disabled}>Propose payout policy</button>
    </form>}
    <details><summary>Recent payout approvals</summary>
      {owner&&<button onClick={()=>load(null)}>Load suggested values</button>}
      {history.map(v=><section key={v.id}><Summary row={v}/>{owner&&<button onClick={()=>load(v)}>Load v{v.version} into form</button>}</section>)}
    </details>
  </details>
}
