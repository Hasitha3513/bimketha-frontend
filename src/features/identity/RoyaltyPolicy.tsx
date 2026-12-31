import {useState} from 'react'
import './refundPolicy.css'

type Rules={enabled:boolean;rate:string;due_day:number;web:boolean;pos:boolean;offsets:boolean;threshold:string|null;upper_rate:string|null;signed_reference:string|null;agreement:string|null;agreement_version:number|null}
type Revision={id:string;version:number;author:string;approved_by:string|null;proposal:{reason:string;rules:Rules}}
export type RoyaltyPanel={version:number;defaults:Rules;contract:{id:string;owner:string;name:string;version:number}|null;history:Revision[];pending:Revision|null}

function Summary({row}:{row:Revision}){
  const r=row.proposal.rules
  return <article>
    <strong>v{row.version} · {r.enabled?r.rate+'% monthly':'Paused'} · {row.proposal.reason}</strong>
    <p>{r.threshold&&r.upper_rate+'% above LKR '+r.threshold+' · '}Due next month on day {r.due_day} · {r.offsets?'Reviewed offsets':'No offsets'}</p>
    <p>{r.web?'Web orders ':''}{r.pos?'POS ':''} · Agreement {r.agreement} v{r.agreement_version} · {r.signed_reference}</p>
    <p>Author {row.author} · Reviewer {row.approved_by??'Pending'}</p>
  </article>
}

export function RoyaltyPolicy({panel,owner,me,disabled,save}:{panel:RoyaltyPanel;owner:boolean;me:string;disabled:boolean;save:(body:object)=>Promise<void>}){
  const {contract,history,pending,version}=panel
  const active=history[0]
  const [source,load]=useState<Revision|null>(pending??active??null)
  const rules=source?.proposal.rules??panel.defaults
  const matches=(r:Rules)=>!!contract&&r.agreement===contract.id&&r.agreement_version===contract.version
  return <details className="refundPolicy" id="royalty-policy" open={location.hash==='#royalty-policy'}>
    <summary>Franchise royalty settings · {active?'Approved v'+active.version:'Agreement preview'}{pending?' · Awaiting review':''}</summary>
    <p>Enter a Decision reason above. Another administrator must approve. The monthly receivable replaces the per-sale royalty deduction on future sales. Taxes, delivery, packaging and refunds are excluded.</p>
    <p>{contract?contract.name+' · Agreement '+contract.id+' v'+contract.version:'No active franchise agreement. Activate one in Partners before enabling royalties.'}</p>
    {active&&<Summary row={active}/>}
    {active?.proposal.rules.enabled&&!matches(active.proposal.rules)&&<p role="alert">Royalty accrual is paused. Submit a new revision for the current agreement.</p>}
    {pending&&<section><h3>Awaiting royalty review</h3><Summary row={pending}/>
      {pending.author!==me&&<button disabled={disabled||(pending.proposal.rules.enabled&&!matches(pending.proposal.rules))} onClick={()=>save({action:'approve',revision:pending.id})}>Approve royalty revision {pending.version}</button>}
    </section>}
    {owner&&<form key={source?.id??'default'} onSubmit={e=>{
      e.preventDefault()
      const d=new FormData(e.currentTarget)
      void save({action:'propose',version,rules:{enabled:d.has('enabled'),rate:d.get('rate'),due_day:Number(d.get('day')),threshold:d.get('threshold')||null,upper_rate:d.get('upper')||null,offsets:d.has('offsets'),pos:d.has('pos'),web:d.has('web'),agreement:contract?.id??null,agreement_version:contract?.version??null,signed_reference:d.get('signature')||null}})
    }}>
      <h3>{source?'Based on v'+source.version:'Suggested terms'}</h3>
      <div className="refundGrid">
        <label><input name="enabled" type="checkbox" defaultChecked={rules.enabled}/>Accrue monthly royalty</label>
        <label>Signed agreement reference<input name="signature" maxLength={160} defaultValue={matches(rules)?rules.signed_reference??'':''}/></label>
        <label>Royalty rate (%)<input required type="number" name="rate" min=".01" max="100" step=".01" defaultValue={rules.rate}/></label>
        <label>Due day next month<input required type="number" name="day" min="1" max="31" defaultValue={rules.due_day}/></label>
        <label>Optional tier threshold (LKR)<input type="number" name="threshold" min=".01" step=".01" defaultValue={rules.threshold??''}/></label>
        <label>Rate above threshold (%)<input type="number" name="upper" min="0" max="100" step=".01" defaultValue={rules.upper_rate??''}/></label>
        <label><input type="checkbox" name="web" defaultChecked={rules.web}/>Paid web handovers</label>
        <label><input type="checkbox" name="pos" defaultChecked={rules.pos}/>POS sales</label>
        <label><input type="checkbox" name="offsets" defaultChecked={rules.offsets}/>Allow documented offsets</label>
      </div>
      <p>Use a sample signature reference. Fill both tier fields or leave both empty. Tiers restart each month and on a new revision. The latest revision in each statement sets its due day. Short months use their last day.</p>
      <button disabled={disabled}>Propose royalty policy</button>
    </form>}
    <details><summary>Recent royalty approvals</summary>
      {owner&&<button onClick={()=>load(null)}>Load suggested values</button>}
      {history.map(v=><section key={v.id}><Summary row={v}/>{owner&&<button onClick={()=>load(v)}>Load v{v.version} into form</button>}</section>)}
    </details>
  </details>
}
