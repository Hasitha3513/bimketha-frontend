import {useState} from 'react'
import './refundPolicy.css'

type Rules={enabled:boolean;threshold:string;fixed:string;cap:string;days:number;due_day:number;web:boolean;pos:boolean}
type Revision={id:string;version:number;author:string;approved_by:string|null;proposal:{reason:string;rules:Rules}}
export type BonusPanel={version:number;defaults:Rules;history:Revision[];pending:Revision|null}

function Summary({row}:{row:Revision}){
  const r=row.proposal.rules
  return <article>
    <strong>v{row.version} · {r.enabled?'Monthly target':'Paused'} · {row.proposal.reason}</strong>
    <p>Target LKR {r.threshold} · Fixed bonus {r.fixed} · Cap {r.cap}</p>
    <p>{r.web?'Web handovers ':''}{r.pos?'POS sales ':''} · Wait {r.days} days · Due next month on day {r.due_day}</p>
    <p>Author {row.author} · Reviewer {row.approved_by??'Pending'}</p>
  </article>
}

export function BonusPolicy({panel,owner,me,disabled,save}:{panel:BonusPanel;owner:boolean;me:string;disabled:boolean;save:(body:object)=>Promise<void>}){
  const {history,pending,version}=panel
  const active=history[0]
  const [source,load]=useState<Revision|null>(pending??active??null)
  const r=source?.proposal.rules??panel.defaults
  return <details className="refundPolicy" id="bonus-policy" open={location.hash==='#bonus-policy'}>
    <summary>Agent bonus settings · {active?'Approved v'+active.version:'Manual bonuses'}{pending?' · Awaiting review':''}</summary>
    <p>Enter a Decision reason above. Another administrator must approve. The first approval replaces manual per-sale bonuses. Pausing stops new sales from counting.</p>
    <p>Each agent’s first eligible sale sets the target, award, return window and due day for that calendar month in Sri Lanka. Channel changes apply to new sales. Only net merchandise counts.</p>
    {active&&<Summary row={active}/>}
    {pending&&<section><h3>Awaiting bonus review</h3><Summary row={pending}/>
      {pending.author!==me&&<button disabled={disabled} onClick={()=>save({action:'approve',revision:pending.id})}>Approve bonus revision {pending.version}</button>}
    </section>}
    {owner&&<form key={source?.id??'default'} onSubmit={e=>{
      e.preventDefault()
      const d=new FormData(e.currentTarget)
      void save({action:'propose',version,rules:{enabled:d.has('enabled'),threshold:d.get('threshold'),fixed:d.get('fixed'),cap:d.get('cap'),days:Number(d.get('days')),due_day:Number(d.get('due_day')),pos:d.has('pos'),web:d.has('web')}})
    }}>
      <h3>{source?'Based on v'+source.version:'Suggested terms'}</h3>
      <div className="refundGrid">
        <label><input name="enabled" type="checkbox" defaultChecked={r.enabled}/>Count new agent sales</label>
        <label>Monthly target (LKR)<input required type="number" name="threshold" min=".01" step=".01" defaultValue={r.threshold}/></label>
        <label>Fixed bonus (LKR)<input required type="number" name="fixed" min=".01" step=".01" defaultValue={r.fixed}/></label>
        <label>Monthly cap (LKR)<input required type="number" name="cap" min=".01" step=".01" defaultValue={r.cap}/></label>
        <label>Return window (days)<input required type="number" name="days" min="0" max="365" defaultValue={r.days}/></label>
        <label>Bonus due day next month<input required type="number" name="due_day" min="1" max="31" defaultValue={r.due_day}/></label>
        <label><input type="checkbox" name="web" defaultChecked={r.web}/>Paid web handovers</label>
        <label><input type="checkbox" name="pos" defaultChecked={r.pos}/>Attributed POS sales</label>
      </div>
      <p>One award per agent and month, limited to the cap. Pending returns and disputes hold the award. Finance reviews and the Business Owner approves before posting.</p>
      <button disabled={disabled}>Propose bonus policy</button>
    </form>}
    <details><summary>Recent bonus approvals</summary>
      {owner&&<button onClick={()=>load(null)}>Load suggested values</button>}
      {history.map(v=><section key={v.id}><Summary row={v}/>{owner&&<button onClick={()=>load(v)}>Load v{v.version} into form</button>}</section>)}
    </details>
  </details>
}
