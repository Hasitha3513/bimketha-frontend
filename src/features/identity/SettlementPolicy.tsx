import {useState} from 'react'
import './refundPolicy.css'

export type Cycles={cash:string;agent:string;franchise:string;fees:boolean;credits:boolean;escalate:string;dispute_days:number}
type Revision={id:string;version:number;author:string;approved_by:string|null;proposal:{reason:string;rules:Cycles}}
export type SettlementPanel={defaults:Cycles;version:number;pending:Revision|null;history:Revision[]}

function Summary({row}:{row:Revision}){
  const r=row.proposal.rules
  return <article>
    <strong>v{row.version} · {row.proposal.reason}</strong>
    <p>Author {row.author} · Reviewer {row.approved_by??'Pending'}</p>
    <p>Cash and COD {r.cash} · Agents {r.agent} · Franchise {r.franchise}</p>
    <p>Manual fees {r.fees?'allowed':'off'} · Credits {r.credits?'allowed':'off'}</p>
    <p>Disputes within {r.dispute_days} days · Owner review above LKR {r.escalate}</p>
  </article>
}

export function SettlementPolicy({panel,owner,me,disabled,save}:{panel:SettlementPanel;owner:boolean;me:string;disabled:boolean;save:(body:object)=>Promise<void>}){
  const {history,pending,version}=panel
  const active=history[0]
  const [source,load]=useState<Revision|'owner'|null>(pending??active??null)
  const r=source==='owner'
    ? {...panel.defaults,cash:"daily",agent:"weekly",franchise:"weekly",fees:false,credits:true,dispute_days:7,escalate:"9999.99"}
    : source?.proposal.rules??panel.defaults
  const cycle=(key:'cash'|'agent'|'franchise',title:string)=><label>{title}
    <select name={key} defaultValue={r[key]}><option value="daily">Daily</option><option value="weekly">Weekly</option>
      {key!=='cash'&&<option value="monthly">Monthly</option>}</select></label>
  return <details className="refundPolicy" id="settlement-policy" open={location.hash==='#settlement-policy'}>
    <summary>Settlement settings · {active?'Active v'+active.version:'Existing rules'}{pending?' · Awaiting review':''}</summary>
    <p>Enter a Decision reason above. A different administrator must approve. New cycles apply to unreported entries. Posted statements keep their dispute terms.</p>
    {active&&<Summary row={active}/>}
    {pending&&<section><h3>Awaiting settlement review</h3><Summary row={pending}/>
      {pending.author!==me&&<button disabled={disabled} onClick={()=>save({action:'approve',revision:pending.id})}>Approve settlement revision {pending.version}</button>}
    </section>}
    {owner&&<p><button type="button" disabled={disabled} onClick={()=>load('owner')}>Load owner selections</button> Replaces unsaved fields for review. The server escalates amounts above the entered value. LKR 9,999.99 requires Owner review from LKR 10,000.00.</p>}
    {owner&&<form key={source==='owner'?'owner':source?.id??'defaults'} onSubmit={event=>{
      event.preventDefault()
      const data=new FormData(event.currentTarget)
      const rules={...Object.fromEntries(data),fees:data.has('fees'),credits:data.has('credits'),dispute_days:Number(data.get('dispute_days'))}
      void save({version,action:'propose',rules})
    }}>
      <h3>New revision · {source==='owner'?'Owner selections':source?'Based on v'+source.version:'Recommended settings'}</h3>
      <div className="refundGrid">
        {cycle('cash','Cash and COD reconciliation')}
        {cycle('agent','Agent statements')}
        {cycle('franchise','Franchise statements')}
        <label>Dispute window (days)<input required type="number" name="dispute_days" min="1" max="90" defaultValue={r.dispute_days}/></label>
        <label>Owner review above (LKR)<input required type="number" name="escalate" min="0" step=".01" defaultValue={r.escalate}/></label>
        <label><input type="checkbox" name="fees" defaultChecked={r.fees}/>Allow reviewed fee adjustments</label>
        <label><input type="checkbox" name="credits" defaultChecked={r.credits}/>Allow reviewed credit adjustments</label>
      </div>
      <p>Periods end at midnight in Sri Lanka. Weekly periods end on Sunday. Set the owner threshold to zero for mandatory escalation of every dispute.</p>
      <button disabled={disabled}>Propose settlement policy</button>
    </form>}
    <details><summary>Recent settlement approvals</summary>
      {owner&&<button onClick={()=>load(null)}>Load recommended settings</button>}
      {history.map(v=><section key={v.id}><Summary row={v}/>{owner&&<button onClick={()=>load(v)}>Load v{v.version} into form</button>}</section>)}
    </details>
  </details>
}
