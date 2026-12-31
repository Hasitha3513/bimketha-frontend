import {useState} from 'react'
import './refundPolicy.css'

type Rules={web:boolean;pos:boolean;offline:boolean;minimum:number;points:number;rate:number;days:number}
type Claim={flags:string[];basis:string;policy:string;source:string;channel:string;buyer:string;partner:string;due:string;amount:string;unit:string;state:string}
type Revision={id:string;version:number;author:string;approved_by:string|null;proposal:{reason:string;rules:Rules}}
export type ReferralPanel={claims:Claim[];version:number;defaults:Rules;history:Revision[];pending:Revision|null}

function Summary({row}:{row:Revision}){
  const r=row.proposal.rules
  return <article>
    <strong>v{row.version} · {row.proposal.reason}</strong>
    <p>{[r.web&&'Online',r.pos&&'POS',r.pos&&r.offline&&'Offline sync'].filter(Boolean).join(' · ')||'Paused'}</p>
    <p>Minimum LKR {r.minimum} · {r.points} points or {r.rate/100}% · {r.days} days</p>
    <p>Author {row.author} · Reviewer {row.approved_by??'Pending'}</p>
  </article>
}

export function ReferralPolicy({panel,owner,me,disabled,save,review}:{panel:ReferralPanel;owner:boolean;me:string;disabled:boolean;review:(body:object)=>Promise<void>;save:(body:object)=>Promise<void>}){
  const {history,pending,version}=panel
  const active=history[0]
  const [source,load]=useState<Revision|null>(pending??active??null)
  const r=source?.proposal.rules??panel.defaults
  return <details className="refundPolicy" id="referral-policy" open={location.hash==='#referral-policy'}>
    <summary>Referral settings · {active?'Approved v'+active.version:'Standard terms'}{pending?' · Awaiting review':''}</summary>
    <p>Enter a Decision reason above. A different administrator approves each revision. Approved rules apply when a sale completes.</p>
    <p>One qualifying sale per buyer at this outlet. Verify linked accounts and disputes before releasing points or commission. Enter a decision reason above.</p>
    {panel.claims.map(c=><section key={c.source}>
      <strong>{c.state} · {c.channel} · {c.amount} {c.unit}</strong>
      <p>Sale {c.source} · Eligible for review from {new Date(c.due).toLocaleString()}</p>
      <p>Net spend LKR {c.basis} · Policy {c.policy}</p>
      {c.flags.length>0&&<p role="alert">{c.flags.join(" · ")} · Hold for independent review</p>}
      <p>Buyer {c.buyer} · Partner agreement {c.partner}</p>
      {['hold','reject','clear'].map(action=><button key={action} disabled={disabled||(action==='hold'&&c.state==='held')||(action==='clear'&&(Date.parse(c.due)>Date.now()||(c.flags.length>0&&c.state==='pending')))} onClick={()=>review({source:c.source,state:c.state,action})}>{action==='clear'?'Release reward':action==='hold'?'Hold for review':'Reject reward'}</button>)}
    </section>)}
    {active&&<Summary row={active}/>}
    {pending&&<section><h3>Awaiting referral review</h3><Summary row={pending}/>
      {pending.author!==me&&<button disabled={disabled} onClick={()=>save({action:'approve',revision:pending.id})}>Approve referral revision {pending.version}</button>}
    </section>}
    {owner&&<form key={source?.id??'default'} onSubmit={e=>{
      e.preventDefault()
      const d=new FormData(e.currentTarget)
      void save({action:'propose',version,rules:{
        web:d.has('web'),pos:d.has('pos'),offline:d.has('offline'),
        minimum:Number(d.get('minimum')),points:Number(d.get('points')),
        rate:Math.round(Number(d.get('rate'))*100),days:Number(d.get('days'))
      }})
    }}>
      <h3>{source?'Based on v'+source.version:'Suggested terms'}</h3>
      <div className="refundGrid">
        <label><input name="web" type="checkbox" defaultChecked={r.web}/>Online orders</label>
        <label><input name="pos" type="checkbox" defaultChecked={r.pos}/>Register sales</label>
        <label><input name="offline" type="checkbox" defaultChecked={r.offline}/>Include synced offline POS sales</label>
        <label>Minimum net spend (LKR)<input required type="number" name="minimum" min="1" max="100000000" defaultValue={r.minimum}/></label>
        <label>Customer points<input required type="number" name="points" min="1" max="100000" defaultValue={r.points}/></label>
        <label>Agent commission (%)<input required type="number" step="0.01" name="rate" min="0.01" max="100" defaultValue={r.rate/100}/></label>
        <label>Clearance days<input required type="number" name="days" min="0" max="365" defaultValue={r.days}/></label>
      </div>
      <p>Use a verified customer account for POS referrals. Offline sales join the review queue after sync. Self-referrals are blocked.</p>
      <button disabled={disabled}>Propose referral policy</button>
    </form>}
    <details><summary>Recent referral approvals</summary>
      {owner&&<button onClick={()=>load(null)}>Load suggested values</button>}
      {history.map(v=><section key={v.id}><Summary row={v}/>{owner&&<button onClick={()=>load(v)}>Load v{v.version} into form</button>}</section>)}
    </details>
  </details>
}
