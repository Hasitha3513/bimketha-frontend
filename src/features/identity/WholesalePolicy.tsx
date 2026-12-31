import {useState} from 'react'
import './refundPolicy.css'

type Rules={
  enabled:boolean;ceiling:number;days:number;partial:boolean;reminder:number
  review_days:number;overrides:boolean;hours:number;writeoffs:boolean
}
type Sale={id:string;maker:string;reviewer:string|null;kind:string;state:string;due:string|null;posted:string|null;amount:string;parent:string|null;snapshot:Record<string,string>}
export type Account={
  agreement:string;owner:string;name:string;enabled:boolean;version:number;ceiling:string;limit:string
  remaining:string;committed:string;outstanding:string;controlled:boolean;blocked:boolean;review_due:boolean
  quotes:Sale[];decisions:Sale[];totals:Record<string,string>
  aging:{invoice:string;outstanding:string;due:string;bucket:string;reminder:string|null;notices:string[]}[]
}
type Revision={id:string;version:number;author:string;approved_by:string|null;proposal:{reason:string;rules:Rules}}
export type WholesalePanel={version:number;defaults:Rules;history:Revision[];pending:Revision|null}

function Summary({row}:{row:Revision}){
  const r=row.proposal.rules
  return <article>
    <strong>v{row.version} · {row.proposal.reason}</strong>
    <p>{r.enabled?'Account credit up to LKR '+r.ceiling:'Prepayment only'} · {r.days} days · {r.partial?'Partial payments':'Full payment required'}</p>
    <p>Reminder {r.reminder} days before due · Finance review every {r.review_days} days · Exceptions {r.overrides?r.hours+' hours':'off'} · Write-offs {r.writeoffs?'on':'off'}</p>
    <p>Author {row.author} · Reviewer {row.approved_by??'Pending'}</p>
  </article>
}

export function WholesalePolicy({panel,owner,me,disabled,save}:{panel:WholesalePanel;owner:boolean;me:string;disabled:boolean;save:(body:object)=>Promise<void>}){
  const {history,pending,version}=panel
  const active=history[0]
  const [source,load]=useState<Revision|null>(pending??active??null)
  const r=source?.proposal.rules??panel.defaults
  return <details className="refundPolicy" id="wholesale-policy" open={location.hash==='#wholesale-policy'}>
    <summary>Wholesale settings · {active?'Approved v'+active.version:'Agreement terms'}{pending?' · Awaiting review':''}</summary>
    <p>Enter a Decision reason above. Another administrator approves the revision. The first approval sets all account limits to zero until Finance and the Owner verify each agreement. Existing invoices keep their due dates.</p>
    {active&&<Summary row={active}/>}
    {pending&&<section><h3>Awaiting wholesale review</h3><Summary row={pending}/>
      {pending.author!==me&&<button disabled={disabled} onClick={()=>save({action:'approve',revision:pending.id})}>Approve wholesale revision {pending.version}</button>}
    </section>}
    {owner&&<form key={source?.id??'default'} onSubmit={e=>{
      e.preventDefault()
      const d=new FormData(e.currentTarget)
      void save({action:'propose',version,rules:{
        enabled:d.has('enabled'),partial:d.has('partial'),overrides:d.has('overrides'),writeoffs:d.has('writeoffs'),
        ceiling:Number(d.get('ceiling')),days:Number(d.get('days')),reminder:Number(d.get('reminder')),
        review_days:Number(d.get('review_days')),hours:Number(d.get('hours'))
      }})
    }}>
      <h3>{source?'Based on v'+source.version:'Suggested terms'}</h3>
      <div className="refundGrid">
        <label><input name="enabled" type="checkbox" defaultChecked={r.enabled}/>Allow account credit</label>
        <label>Maximum per buyer (LKR)<input required type="number" name="ceiling" min="0" max="100000000" defaultValue={r.ceiling}/></label>
        <label>Net days<input required type="number" name="days" min="1" max="365" defaultValue={r.days}/></label>
        <label><input name="partial" type="checkbox" defaultChecked={r.partial}/>Partial invoice payments</label>
        <label>Reminder days before due<input required type="number" name="reminder" min="0" max="364" defaultValue={r.reminder}/></label>
        <label>Finance review interval (days)<input required type="number" name="review_days" min="1" max="90" defaultValue={r.review_days}/></label>
        <label><input name="overrides" type="checkbox" defaultChecked={r.overrides}/>Single quote exceptions</label>
        <label>Exception hours<input required type="number" name="hours" min="1" max="168" defaultValue={r.hours}/></label>
        <label><input name="writeoffs" type="checkbox" defaultChecked={r.writeoffs}/>Allow overdue write-off proposals</label>
      </div>
      <p>Set the reminder below net days. Zero sends a due-date notice only. The lowest approved limit applies. Overdue invoices block ordinary credit.</p>
      <button disabled={disabled}>Propose wholesale policy</button>
    </form>}
    <details><summary>Recent wholesale approvals</summary>
      {owner&&<button onClick={()=>load(null)}>Load suggested values</button>}
      {history.map(v=><section key={v.id}><Summary row={v}/>{owner&&<button onClick={()=>load(v)}>Load v{v.version} into form</button>}</section>)}
    </details>
  </details>
}


type ReviewProps={accounts:Account[];owner:boolean;finance:boolean;me:string;disabled:boolean;save:(body:object)=>Promise<void>}

export function WholesaleReview({accounts,owner,finance,me,disabled,save}:ReviewProps){
  function proposal(action:string,target:string,amount?:string){
    return <form aria-label={'Propose '+action} onSubmit={e=>{
      e.preventDefault()
      const d=new FormData(e.currentTarget)
      void save({action,target,amount:d.get('amount'),evidence:d.get('evidence'),key:crypto.randomUUID()})
    }}>
      <label>{action==='facility'?'Approved limit (LKR)':'Amount (LKR)'}<input name="amount" type="number" min={action==="facility"?0:0.01} step=".01" required readOnly={!!amount} defaultValue={amount}/></label>
      <label>Evidence reference<input required name="evidence" minLength={3} maxLength={80}/></label>
      <button disabled={disabled}>Propose {action}</button>
    </form>
  }
  return <details id="wholesale-review" className="refundPolicy" open={location.hash==='#wholesale-review'}>
    <summary>Wholesale credit review · {accounts.length} accounts</summary>
    <p>Enter a Decision reason above. Finance checks agreement and payment evidence. The Business Owner approves each decision independently.</p>
    {accounts.map(a=><section key={a.agreement}>
      <h3>{a.name} · Agreement v{a.version}</h3>
      <p>Buyer {a.owner} · Agreement {a.agreement} · Ceiling LKR {a.ceiling}</p>
      <p>Effective limit LKR {a.limit} · Committed {a.committed} · Unpaid {a.outstanding} · Remaining {a.remaining}</p>
      {!a.controlled&&<p>Awaiting first wholesale policy approval</p>}
      {a.blocked&&<strong>Prepayment required for ordinary orders</strong>}
      {a.review_due&&<p role="alert">Overdue · Finance review due</p>}
      <p>{Object.entries(a.totals).map(([k,v])=>k+' · '+v).join(' / ')}</p>
      {finance&&a.controlled&&a.enabled&&<p>Set the limit to zero to suspend new credit for this buyer.</p>}
      {finance&&a.controlled&&a.enabled&&proposal('facility',a.agreement)}
      {a.aging.map(i=><article key={i.invoice}>
        <strong>{i.bucket} · LKR {i.outstanding} due {i.due} · {i.reminder}</strong>
        <p>Invoice {i.invoice}</p>
        {i.notices.map(n=><p key={n}>{n}</p>)}
        {finance&&a.controlled&&i.reminder?.includes('Overdue')&&proposal('writeoff',i.invoice)}
      </article>)}
      {a.controlled&&a.quotes.map(q=><article key={q.id}>
        <p>Quote {q.id} · LKR {q.amount} · Expires {q.due}</p>
        {finance&&proposal('prepay',q.id,q.amount)}
        {finance&&Number(a.limit)>0&&proposal('override',q.id,q.amount)}
      </article>)}
      {a.decisions.map(v=><article key={v.id}>
        <strong>{v.kind.slice(7)} · {v.state} · LKR {v.amount}</strong>
        <p>{v.snapshot.evidence} · {v.snapshot.reason} · Policy v{v.snapshot.policy} · Agreement v{v.snapshot.revision}</p>
        <p>Source {v.parent??a.agreement} · Maker {v.maker} · Reviewer {v.reviewer??'Pending'}</p>
        {owner&&v.state==='pending'&&me!==v.maker&&me!==a.owner&&<>
          <button disabled={disabled} onClick={()=>save({action:'accept',request:v.id,key:crypto.randomUUID()})}>Approve {v.kind.slice(7)}</button>
          <button disabled={disabled} onClick={()=>save({action:'decline',request:v.id,key:crypto.randomUUID()})}>Decline {v.kind.slice(7)}</button>
        </>}
      </article>)}
    </section>)}
  </details>
}
