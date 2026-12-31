import {useState} from 'react'
import './refundPolicy.css'

const channels={pos:'Register sales',online:'Delivered online orders',offline:'Synced offline sales (requires register sales)',redeem:'Connected POS redemption'}
const fields={spend:'Eligible spend (LKR)',award:'Points per whole spend unit',value:'LKR per redeemed point',minimum:'Minimum points to redeem',percent:'Maximum discount (%)',silver:'Silver annual points',gold:'Gold annual points',months:'Expiry (months)',notice:'Expiry notice (days)'}
type Rules=Record<keyof typeof channels,boolean>&Record<keyof typeof fields,string|number>&{birthday:string|null}
export type Terms={rules:Rules;announcement:string;starts:string|null}
type Revision={id:string;version:number;author:string;approved_by:string|null;proposal:Terms&{reason:string}}
export type LoyaltyPanel={version:number;defaults:Rules;pending:Revision|null;active:Revision|null;history:Revision[];debts:{member:string;entry:string;balance:string}[]}
const switches=Object.keys(channels) as (keyof typeof channels)[]
const amounts=Object.keys(fields) as (keyof typeof fields)[]
const money=(k:string)=>k==='spend'||k==='value'

export function Conditions({terms}:{terms:Terms}){
  const r=terms.rules
  return <>
    <p>{terms.starts&&new Date(terms.starts).toLocaleString()+' · '}{terms.announcement}</p>
    <p>{r.award} points per LKR {r.spend} of eligible net retail items · {[r.pos&&'POS',r.online&&'Delivered online',r.pos&&r.offline&&'After sync'].filter(Boolean).join(', ')||'Earning paused'}</p>
    <p>{r.redeem?`Connected POS only · LKR ${r.value} per point · Minimum ${r.minimum} points · Up to ${r.percent}%`:'Redemption paused'}</p>
    <p>Silver {r.silver} · Gold {r.gold} per calendar year · New points expire after {r.months} months with {r.notice} days’ notice.</p>
  </>
}

function Snapshot({row}:{row:Revision}){
  return <article>
    <strong>v{row.version} · {row.proposal.reason}</strong>
    <p>Author {row.author} · Reviewer {row.approved_by??'Pending'}</p>
    <Conditions terms={row.proposal}/>
    <p>Birthday message · {row.proposal.rules.birthday||'Off'}</p>
  </article>
}

export function LoyaltyPolicy({panel,owner,me,disabled,save}:{panel:LoyaltyPanel;owner:boolean;me:string;disabled:boolean;save:(body:object)=>Promise<void>}){
  const {active,pending,version,history}=panel
  const [source,choose]=useState<Revision|null>(pending??history[0]??null)
  const r=source?.proposal.rules??panel.defaults
  return <details className="refundPolicy" id="loyalty-policy" open={location.hash==='#loyalty-policy'}>
    <summary>Loyalty settings · {active?'Active v'+active.version:'Existing rules'}{pending?' · Awaiting review':''}</summary>
    <p>Fill in Decision reason above. A different administrator must approve each revision. Existing points keep their expiry dates.</p>
    {active&&<Snapshot row={active}/>}
    {pending&&<section><h3>Awaiting loyalty review</h3><Snapshot row={pending}/>
      {pending.author!==me&&<button disabled={disabled} onClick={()=>save({action:'approve',revision:pending.id})}>Approve loyalty revision {pending.version}</button>}
    </section>}
    {owner&&<form key={source?.id??'defaults'} onSubmit={e=>{
      e.preventDefault()
      const data=new FormData(e.currentTarget)
      const starts=String(data.get('starts'))
      const rules={
        ...Object.fromEntries(switches.map(k=>[k,data.has(k)])),
        ...Object.fromEntries(amounts.map(k=>[k,money(k)?data.get(k):Number(data.get(k))])),
        birthday:String(data.get('birthday')).trim()||null
      }
      void save({action:'propose',version,rules,announcement:data.get('announcement'),starts:starts?new Date(starts).toISOString():null})
    }}>
      <h3>New revision · {source?'Based on v'+source.version:'Recommended settings'}</h3>
      <div className="refundGrid">{switches.map(k=><label key={k}><input type="checkbox" name={k} defaultChecked={r[k]}/>{channels[k]}</label>)}</div>
      <div className="refundGrid">{amounts.map(k=><label key={k}>{fields[k]}<input required name={k} type="number" defaultValue={r[k]} min={money(k) ? 0.01 : 1} step={money(k) ? 0.01 : 1} max={k==='percent'?100:k==='months'?120:k==='notice'?365:undefined}/></label>)}</div>
      <p>Gold must exceed Silver. Delivery fees, tax and redeemed value do not earn points. Oldest points are spent first.</p>
      <label>Birthday message (blank to disable)<input name="birthday" defaultValue={r.birthday??''}/></label>
      <label>Member announcement<input required name="announcement" defaultValue={source?.proposal.announcement}/></label>
      <label>Start in local time (blank for approval time)<input type="datetime-local" name="starts"/></label>
      <p>Schedule changes in advance to give members notice. A newer active revision supersedes earlier schedules.</p>
      <button disabled={disabled}>Propose loyalty policy</button>
    </form>}
    {panel.debts.map(d=><article key={d.entry}>Member {d.member} · Balance {d.balance}
      <button disabled={disabled||me===d.member} onClick={()=>save({action:'review_balance',entry:d.entry})}>Acknowledge review without changing points</button></article>)}
    <details><summary>Recent approvals and scheduled changes</summary>
      {owner&&<button onClick={()=>choose(null)}>Load recommended values</button>}
      {history.map(row=><section key={row.id}><Snapshot row={row}/>{owner&&<button onClick={()=>choose(row)}>Load v{row.version} into form</button>}</section>)}
    </details>
  </details>
}
