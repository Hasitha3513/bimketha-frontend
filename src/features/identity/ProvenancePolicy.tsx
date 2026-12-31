import {useState} from 'react'
import './refundPolicy.css'

const options={
  release:'Allow independent batch release',
  samples:'Allow separate sample runs (never for sale)',
  certificate:'Require certificate and usage rights',
  origin:'Show approved origin on public QR',
  dates:'Show separate manufacturing and expiry fields'
}
const flags=Object.keys(options) as (keyof typeof options)[]
export type Requirements=Record<keyof typeof options,boolean>&{minimum_days:number}
type Revision={id:string;version:number;author:string;approved_by:string|null;proposal:{reason:string;rules:Requirements}}
export type ProvenancePanel={defaults:Requirements;version:number;pending:Revision|null;history:Revision[]}

function Summary({row}:{row:Revision}){
  const rules=row.proposal.rules
  return <article><strong>v{row.version} · {row.proposal.reason}</strong>
    <p>Author {row.author} · Reviewer {row.approved_by??'Pending'}</p>
    <p>Minimum remaining shelf life · {rules.minimum_days} days</p>
    <ul>{flags.map(k=><li key={k}>{options[k]} · <strong>{rules[k]?'On':'Off'}</strong></li>)}</ul>
  </article>
}

export function ProvenancePolicy({panel,owner,me,disabled,save}:{panel:ProvenancePanel;owner:boolean;me:string;disabled:boolean;save:(body:object)=>Promise<void>}){
  const {version,history,pending}=panel
  const active=history[0]
  const [source,load]=useState<Revision|null>(pending??active??null)
  const rules=source?.proposal.rules??panel.defaults
  return <details id="provenance-policy" className="refundPolicy" open={location.hash==='#provenance-policy'}>
    <summary>Batch provenance · {active?'Active v'+active.version:'Existing rules'}{pending?' · Awaiting review':''}</summary>
    <p>Enter a Decision reason above. A different administrator must approve each change. New controls apply to open runs at release. Earlier undocumented runs cannot be released under these rules.</p>
    <p>Supplier evidence stays private. An independent reviewer must check evidence and quality. The batch reference always contains the production date. Recall and blocked status always remain visible for released batches.</p>
    {active&&<Summary row={active}/>}
    {pending&&<section><h3>Awaiting independent review</h3><Summary row={pending}/>
      {pending.author!==me&&<button disabled={disabled} onClick={()=>save({action:'approve',revision:pending.id})}>Approve provenance revision {pending.version}</button>}
    </section>}
    {owner&&<form key={source?.id??'defaults'} onSubmit={event=>{
      event.preventDefault()
      const data=new FormData(event.currentTarget)
      const values=Object.fromEntries(flags.map(k=>[k,data.has(k)]))
      void save({action:'propose',version,rules:{...values,minimum_days:Number(data.get('minimum_days'))}})
    }}>
      <h3>New revision · {source?'Based on v'+source.version:'Recommended settings'}</h3>
      <div className="refundGrid">
        {flags.map(k=><label key={k}><input name={k} type="checkbox" defaultChecked={rules[k]}/>{options[k]}</label>)}
        <label>Minimum remaining days at packing and release<input name="minimum_days" type="number" min="0" max="3650" required defaultValue={rules.minimum_days}/></label>
      </div>
      <p>Pausing release does not recall existing stock. Use Hold or Recall at the Supply desk to block a released batch.</p>
      <button disabled={disabled}>Propose provenance policy</button>
    </form>}
    <details><summary>Recent approvals</summary>
      {owner&&<button onClick={()=>load(null)}>Load suggested settings</button>}
      {history.map(row=><section key={row.id}><Summary row={row}/>{owner&&<button onClick={()=>load(row)}>Load v{row.version} into form</button>}</section>)}
    </details>
  </details>
}
