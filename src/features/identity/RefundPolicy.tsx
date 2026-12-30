import {useState} from 'react'
import './refundPolicy.css'

const options={
  exchanges:'Enable reviewed POS exchanges and partial returns',
  store_credit:'Allow member-approved store credit and spending',
  full:'Full remaining balance before picking',
  partial:'Partial invoice lines before picking',
  returned:'Refund inspected delivery returns',
  reverse:'Full POS receipt reversals',
  same:'Same-item exchanges',
  different:'Different-item exchanges',
  restock:'Allow restocking after sealed, safe and saleable checks',
  evidence:'Require an evidence reference at posting'
}
type Flag=keyof typeof options
const flags=Object.keys(options) as Flag[]
type Rules=Record<Flag,boolean>&{branch:string;general:string;pos_days:number;difference:string|null}
type Revision={id:string;version:number;author:string;approved_by:string|null;proposal:{reason:string;rules:Rules}}
export type RefundPanel={defaults:Rules;version:number;pending:Revision|null;history:Revision[]}

function Snapshot({row}:{row:Revision}){
  const r=row.proposal.rules
  return <article>
    <strong>v{row.version} · {row.proposal.reason}</strong>
    <p>Author {row.author} · Reviewer {row.approved_by??'Pending'}</p>
    <p>Standard LKR {r.branch} · General Manager LKR {r.general} · POS {r.pos_days} days · Exchange difference {r.difference===null?'unlimited':'LKR '+r.difference}</p>
    <ul>{flags.map(key=><li key={key}>{options[key]} · <b>{r[key]?'On':'Off'}</b></li>)}</ul>
  </article>
}

export function RefundPolicy({panel,owner,me,disabled,save}:{panel:RefundPanel;owner:boolean;me:string;disabled:boolean;save:(body:object)=>Promise<void>}){
  const {pending,history,version}=panel
  const [source,load]=useState<Revision|null>()
  const [generation,reset]=useState(0)
  const choose=(r:Revision|null)=>{load(r);reset(v=>v+1)}
  const active=history[0]
  const draft=source===undefined?pending??active:source
  const rules=draft?.proposal.rules??panel.defaults
  return <details className="refundPolicy" id="refund-policy" open={location.hash==='#refund-policy'}>
    <summary>Refund settings · {active?'Active v'+active.version:'Existing rules'}{pending?' · Awaiting review':''}</summary>
    <p>Enter a decision reason above before submitting. A second administrator must approve. New limits apply to open cases again at posting.</p>
    {pending&&<section>
      <h3>Awaiting independent review</h3>
      <Snapshot row={pending}/>
      {pending.author===me?<p>Another Business Owner or Super Admin must approve.</p>:
        <button disabled={disabled} onClick={()=>save({action:'approve',revision:pending.id})}>Approve refund revision {pending.version}</button>}
    </section>}
    {owner&&<form key={generation} onSubmit={e=>{
      e.preventDefault()
      const fields=new FormData(e.currentTarget)
      const values=Object.fromEntries(flags.map(key=>[key,fields.has(key)]))
      void save({action:'propose',version,rules:{...values,branch:fields.get('branch'),general:fields.get('general'),pos_days:Number(fields.get('days')),difference:fields.get('difference')||null}})
    }}>
      <h3>Refunds and exchanges</h3>
      <p>Editing {draft?'v'+draft.version:'recommended defaults'}. Approval reserves replacements for 15 minutes. Posting settles the difference and adjusts rewards. Credit needs member consent.</p>
      <div className="refundGrid">
        {flags.map(key=><label key={key}><input type="checkbox" name={key} defaultChecked={rules[key]}/>{options[key]}</label>)}
      </div>
      <div className="refundGrid">
        <label>POS return window (days)<input type="number" name="days" min="1" max="365" required defaultValue={rules.pos_days}/></label>
        <label>Maximum exchange difference (LKR, blank for unlimited)<input type="number" min="0" step=".01" name="difference" defaultValue={rules.difference??''}/></label>
      </div>
      <h3>Approval limits</h3>
      <p>Related refunds on one payment count together. The standard limit applies to eligible reviewers including Branch Managers and Super Admins. Only the Owner can exceed the General Manager limit. D10 permissions and lower caps still apply.</p>
      <div className="refundGrid">
        <label>Standard limit (LKR)<input type="number" min="0" step=".01" name="branch" required defaultValue={rules.branch}/></label>
        <label>General Manager limit (LKR)<input type="number" min="0" step=".01" name="general" required defaultValue={rules.general}/></label>
      </div>
      <button disabled={disabled}>{pending?'Replace refund proposal':'Propose refund policy'}</button>
      <button type="button" onClick={()=>choose(null)}>Use refund defaults</button>
    </form>}
    <details><summary>Approved refund revisions</summary>
      {history.map(row=><section key={row.id}><Snapshot row={row}/>{owner&&<button onClick={()=>choose(row)}>Load refund v{row.version}</button>}</section>)}
    </details>
  </details>
}
