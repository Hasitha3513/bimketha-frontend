import {useState} from 'react'
import './refundPolicy.css'

type Rate={scope:string;slug:string|null;treatment:string;rate:string;evidence:string}
type Rules={mode:string;jurisdiction:string;registration:string|null;verification:string|null;effective:string|null;rounding:string;disclosure:string;schedule:Rate[]}
type Revision={id:string;version:number;author:string;approved_by:string|null;proposal:{reason:string;rules:Rules}}
export type TaxPanel={current:Revision|null;defaults:Rules;version:number;pending:Revision|null;history:Revision[]}

function Summary({row}:{row:Revision}){
  const r=row.proposal.rules
  return <article>
    <strong>v{row.version} · {r.mode} · {r.jurisdiction} · {r.effective??'On approval'}</strong>
    <p>{row.proposal.reason} · Author {row.author} · Reviewer {row.approved_by??'Pending'}</p>
    <p>Registration {r.registration??'—'} · Review {r.verification??'—'} · {r.rounding.replace('_',' ')} · {r.disclosure}</p>
    {r.schedule.map(x=><p key={x.scope+x.slug}>{x.scope} {x.slug} · {x.treatment} · {x.rate}% · {x.evidence}</p>)}
  </article>
}

function Editor({rules,disabled,submit}:{rules:Rules;disabled:boolean;submit:(rules:Rules)=>void}){
  const [r,set]=useState(rules)
  const enabled=r.mode!=='disabled'
  function change(i:number,patch:Partial<Rate>){
    set({...r,schedule:r.schedule.map((x,j)=>i===j?{...x,...patch}:x)})
  }
  return <form onSubmit={e=>{e.preventDefault();submit(r)}}>
    <h3>Propose a revision</h3>
    <div className="refundGrid">
      <label>Tax mode<select value={r.mode} onChange={e=>set({...r,mode:e.target.value})}>
        <option value="disabled">Disabled</option><option value="inclusive">Included in prices</option><option value="exclusive">Added at checkout</option>
      </select></label>
      <label>Jurisdiction<input required maxLength={160} value={r.jurisdiction} onChange={e=>set({...r,jurisdiction:e.target.value})}/></label>
      <label>Registration reference<input required={enabled} maxLength={160} value={r.registration??''} onChange={e=>set({...r,registration:e.target.value||null})}/></label>
      <label>Accountant review reference<input required={enabled} maxLength={160} value={r.verification??''} onChange={e=>set({...r,verification:e.target.value||null})}/></label>
      <label>Effective date (Colombo)<input required={enabled} type="date" value={r.effective??''} onChange={e=>set({...r,effective:e.target.value||null})}/></label>
      <label>Line rounding<select value={r.rounding} onChange={e=>set({...r,rounding:e.target.value})}><option value="half_up">Half up</option><option value="half_even">Half even</option></select></label>
      <label>Public invoice message<input required maxLength={160} value={r.disclosure} onChange={e=>set({...r,disclosure:e.target.value})}/></label>
    </div>
    <p>Product rules take priority over category rules, then all merchandise. Unmatched products block checkout. Delivery and packaging stay outside the schedule.</p>
    {r.schedule.map((x,i)=><fieldset key={i}><legend>Tax rule {i+1}</legend>
      <div className="refundGrid">
        <label>Scope<select value={x.scope} onChange={e=>change(i,{scope:e.target.value,slug:null})}><option value="all">All merchandise</option><option value="category">Category</option><option value="product">Product</option></select></label>
        {x.scope!=='all'&&<label>Catalog slug<input required maxLength={80} value={x.slug??''} onChange={e=>change(i,{slug:e.target.value})}/></label>}
        <label>Treatment<select value={x.treatment} onChange={e=>change(i,{treatment:e.target.value,rate:'0'})}><option value="taxable">Taxable</option><option value="zero">Zero-rated</option><option value="exempt">Exempt</option></select></label>
        {x.treatment==='taxable'&&<label>Rate (%)<input type="number" min=".01" max="100" step=".01" required value={x.rate} onChange={e=>change(i,{rate:e.target.value})}/></label>}
        <label>Evidence reference<input required maxLength={160} value={x.evidence} onChange={e=>change(i,{evidence:e.target.value})}/></label>
      </div>
      <button type="button" onClick={()=>set({...r,schedule:r.schedule.filter((_,j)=>i!==j)})}>Remove draft rule</button>
    </fieldset>)}
    <button type="button" disabled={r.schedule.length>=250} onClick={()=>set({...r,schedule:[...r.schedule,{scope:'all',slug:null,treatment:'taxable',rate:'',evidence:''}]})}>Add tax rule</button>
    <button disabled={disabled||(enabled&&!r.schedule.length)}>Propose tax policy</button>
  </form>
}

export function TaxPolicy({panel,owner,me,disabled,save}:{panel:TaxPanel;owner:boolean;me:string;disabled:boolean;save:(body:object)=>Promise<void>}){
  const {history,pending,current,version}=panel
  const [source,load]=useState<Revision|null>(pending??history[0]??null)
  return <details className="refundPolicy" id="tax-policy" open={location.hash==='#tax-policy'}>
    <summary>Tax settings · {current?'Active v'+current.version+' · '+current.proposal.rules.mode:'Disabled'}{pending?' · Awaiting review':''}</summary>
    <p>Sandbox only. Enter a Decision reason above. Use test references. Another administrator must approve. Active tax requires online POS. Existing invoices retain their original rates.</p>
    {current&&<Summary row={current}/>}
    {pending&&<section><h3>Awaiting tax policy review</h3><Summary row={pending}/>
      {pending.author!==me&&<button disabled={disabled} onClick={()=>save({action:'approve',revision:pending.id})}>Approve tax revision {pending.version}</button>}
    </section>}
    {owner&&<Editor key={source?.id??'defaults'} rules={source?.proposal.rules??panel.defaults} disabled={disabled} submit={rules=>void save({version,action:'propose',rules})}/>}
    <details><summary>Recent tax approvals</summary>
      {owner&&<button onClick={()=>load(null)}>Load disabled defaults</button>}
      {history.map(v=><section key={v.id}><Summary row={v}/>{owner&&<button onClick={()=>load(v)}>Load v{v.version} into form</button>}</section>)}
    </details>
  </details>
}
