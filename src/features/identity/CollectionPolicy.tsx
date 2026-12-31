import {useState} from 'react'
import './refundPolicy.css'

type Rules={local:boolean;cross:boolean;delegates:boolean;capacity:number;hours:number;reminder:number|null}
type Revision={id:string;version:number;author:string;approved_by:string|null;proposal:{reason:string;rules:Rules}}
export type CollectionPanel={version:number;defaults:Rules;history:Revision[];pending:Revision|null}

function Summary({row}:{row:Revision}){
  const r=row.proposal.rules
  return <article>
    <strong>v{row.version} · {row.proposal.reason}</strong>
    <p>Local {r.local?'on':'off'} · Cross-outlet {r.cross?'on':'off'} · Delegates {r.delegates?'on':'off'}</p>
    <p>{r.capacity} orders per route · Hold {r.hours} h · Reminder {r.reminder?r.reminder+' h after ready':'off'}</p>
    <p>Author {row.author} · Reviewer {row.approved_by??'Pending'}</p>
  </article>
}

export function CollectionPolicy({panel,owner,me,disabled,save}:{panel:CollectionPanel;owner:boolean;me:string;disabled:boolean;save:(body:object)=>Promise<void>}){
  const {history,pending,version}=panel
  const active=history[0]
  const [source,load]=useState<Revision|null>(pending??active??null)
  const r=source?.proposal.rules??panel.defaults
  return <details className="refundPolicy" id="collection-policy" open={location.hash==='#collection-policy'}>
    <summary>Collection settings · {active?'Approved v'+active.version:'Standard pickup'}{pending?' · Awaiting review':''}</summary>
    <p>Enter a Decision reason above. A different administrator approves each revision. Only new orders use the approved rules.</p>
    <p>Pickup requires a one-time code. Cross-outlet orders require prepayment, a linked site and a recorded handover.</p>
    {active&&<Summary row={active}/>}
    {pending&&<section><h3>Awaiting collection review</h3><Summary row={pending}/>
      {pending.author!==me&&<button disabled={disabled} onClick={()=>save({action:'approve',revision:pending.id})}>Approve collection revision {pending.version}</button>}
    </section>}
    {owner&&<form key={source?.id??'default'} onSubmit={e=>{
      e.preventDefault()
      const d=new FormData(e.currentTarget)
      void save({action:'propose',version,rules:{local:d.has('local'),cross:d.has('cross'),delegates:d.has('delegates'),capacity:Number(d.get('capacity')),hours:Number(d.get('hours')),reminder:Number(d.get('reminder'))||null}})
    }}>
      <h3>{source?'Based on v'+source.version:'Suggested terms'}</h3>
      <div className="refundGrid">
        <label><input name="local" type="checkbox" defaultChecked={r.local}/>Local pickup</label>
        <label><input name="cross" type="checkbox" defaultChecked={r.cross}/>Cross-outlet pickup</label>
        <label><input name="delegates" type="checkbox" defaultChecked={r.delegates}/>Authorized delegates</label>
        <label>Open orders per source and desk<input required type="number" name="capacity" min="1" max="100000" defaultValue={r.capacity}/></label>
        <label>Hold hours<input required type="number" name="hours" min="1" max="720" defaultValue={r.hours}/></label>
        <label>Reminder hours after ready<input type="number" name="reminder" min="1" max="719" defaultValue={r.reminder??''}/></label>
      </div>
      <p>Leave the reminder blank to disable it or choose a time before expiry. Expired orders require a stock inspection.</p>
      <button disabled={disabled}>Propose collection policy</button>
    </form>}
    <details><summary>Recent collection approvals</summary>
      {owner&&<button onClick={()=>load(null)}>Load suggested values</button>}
      {history.map(v=><section key={v.id}><Summary row={v}/>{owner&&<button onClick={()=>load(v)}>Load v{v.version} into form</button>}</section>)}
    </details>
  </details>
}
