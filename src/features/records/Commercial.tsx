import { useEffect, useState, type FormEvent } from 'react'
import { request } from '../catalog/published'
import recommendations from './recommendations.json'
import './commercial.css'

type Sample = { base:string; refund:string; day:string }
type Result = { original:string; amount:string; change:string; net:string; total:string }
type Plan = {
  decision:string; name:string; reference:string; starts:string; ends:string
  terms:Record<string,string>; mode:string; scope:string; target?:string
  rate?:string; fixed?:string; minimum?:string; cap?:string; threshold?:string
  bands?:{start:string; rate:string}[]
}
type EventRow = {
  id:string; revision:string; action:string; version:number; actor:string; at:string
  reason:string; evidence?:string; plan:Plan; calculation?:Result
  snapshot?:{sample:Sample; subject:string; period_start:string}
}
type Desk = {
  sandbox:boolean; live_enabled:boolean
  as_of:string; effective_guidance:string|null
  title:string; actor:string; role:string; fields:string[]; modes:string[]; scopes:string[]; events:EventRow[]
}
type Statement = {revision:string; name:string; start:string; end:string; result:Result}
const titles=['Agent bonus','Franchise royalty','Tax','Commission payout','Settlement','Delivery and returns',
  'Batch provenance','Refunds','Loyalty','Access','Offline exposure','Collection','Referrals','Wholesale credit']
const path=(outlet:string,id:string)=>'outlets/'+encodeURIComponent(outlet)+'/commercial/'+id
const read=(form:FormData,key:string)=>String(form.get(key)||'').trim()
const sample=(data:FormData):Sample=>({base:read(data,'base'),refund:read(data,'refund')||'0',day:read(data,'day')})

function Amounts({value}:{value:Result}){
  return <p className="amounts">LKR · Original {value.original} · Amount {value.amount} · Change {value.change} · Net {value.net} · Total {value.total}</p>
}

export function PartnerStatements({outlet}:{outlet:string}){
  const [rows,set]=useState<Statement[]>([])
  const [message,say]=useState('')
  async function show(id:string){
    set([]); say('Loading…')
    try{
      const result=await request<Statement[]>(path(outlet,id)+'/mine')
      set(result); say(result.length?'Sandbox calculations only':'No saved calculations')
    }catch{say('Check your active agreement and connection.')}
  }
  return <details><summary>My saved bonus and royalty previews</summary>
    <button onClick={()=>show('D01')}>Agent bonus</button>{' '}
    <button onClick={()=>show('D02')}>Franchise royalty</button>
    <p>{message}</p>
    {rows.map(row=><div key={row.revision+row.start}>{row.name} · {row.start} – {row.end}<Amounts value={row.result}/></div>)}
  </details>
}

function numberField(name:string,label:string,value?:string){
  return <label>{label}<input type="number" min="0" step=".01" required name={name} defaultValue={value||'0'}/></label>
}
function inputs(){
  return <><label>Calculation date<input name="day" type="date" required/></label>
    {numberField('base','Sample basis LKR')}{numberField('refund','Sample refund LKR')}</>
}

function Policy({id,outlet}:{id:string;outlet:string}){
  const endpoint=path(outlet,id)
  const [asOf,selectDate]=useState('')
  const readURL=endpoint+(asOf?'?as_of='+encodeURIComponent(asOf):'')
  const [desk,set]=useState<Desk>()
  const [notice,say]=useState('Loading…')
  const [busy,wait]=useState(false)
  const [reason,explain]=useState('')
  const [evidence,cite]=useState('')
  const [trial,display]=useState<Result>()
  const [copy,edit]=useState<Pick<EventRow,'id'|'plan'>>()
  const [dirty,mark]=useState(false)
  const [mode,choose]=useState('disabled')
  const [scope,assign]=useState('all')
  const [retry,saveRetry]=useState<object>()
  const numeric=['D01','D02','D03'].includes(id)
  const tax=id==='D03'
  useEffect(()=>{
    const ctrl=new AbortController()
    request<Desk>(readURL,undefined,ctrl.signal).then(d=>{
      if(ctrl.signal.aborted)return
      set(d); choose(d.modes[0]); say('Ready')
    }).catch(()=>{if(!ctrl.signal.aborted)say('Check your manager or reviewer access and connection.')})
    return ()=>ctrl.abort()
  },[readURL])
  async function execute(data:object,route=''){
    wait(true)
    display(undefined)
    try{
      if(route){
        display(await request<Result>(endpoint+route,data)); say('Preview calculated')
      }else{
        const row=await request<EventRow>(endpoint,data)
        set(await request<Desk>(readURL))
        saveRetry(undefined)
        say('Saved · '+row.action)
        if(row.action==='draft')mark(false)
      }
    }catch(error){
      const status=(error as {status?:number}).status
      if(!route && (!status||status>=500)){saveRetry(data);say('Confirmation unavailable. Retry the original request.')}
      else {
        saveRetry(undefined)
        say(status===409?'Conflict. Check dates, assignment priority, duplicate periods and revision. Reload for the latest history.':
          status===403?'Check your role and reviewer independence.':'Check inputs, required terms and account references.')
      }
    }finally{wait(false)}
  }
  if(!desk)return <p role="status">{notice}</p>
  if(desk.sandbox!==true||desk.live_enabled!==false)return <p role="alert">Unable to confirm sandbox status. Policy editing is unavailable.</p>
  const version=desk.events[0]?.version||0
  const guidance=desk.events.find(r=>r.id===desk.effective_guidance)
  const current=desk.events.find(r=>r.action!=='freeze')
  const manager=desk.role==='manager'
  const plan=copy?.plan
  const fields=desk.fields
  function loadPlan(source:string,next:Plan){
    if(dirty&&!window.confirm('Replace unsaved editor changes? Saved revisions will stay in history.'))return
    edit({id:source+'-'+crypto.randomUUID(),plan:next})
    choose(next.mode)
    assign(next.scope)
    mark(false)
    display(undefined)
    say('Editor ready · Check the terms and dates before saving.')
  }
  const preset:Partial<Plan>=recommendations[id as keyof typeof recommendations]
  const supported=preset?.terms && fields.every(k=>preset.terms?.[k]) && desk.modes.includes(preset.mode??'guidance')
  function write(action:string,data:object){
    if(!reason.trim()){say('Enter a reason.');return}
    const review=!['draft','freeze'].includes(action)
    if(review&&!evidence.trim()){say('Enter evidence for the decision.');return}
    void execute({key:crypto.randomUUID(),version,action,reason,...(review?{evidence}:{}),...data})
  }
  function draft(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    const data=new FormData(e.currentTarget)
    const proposal:Plan={decision:id,name:read(data,'name'),reference:read(data,'reference'),starts:read(data,'starts'),
      ends:read(data,'ends'),mode,scope,target:read(data,'target')||undefined,
      terms:Object.fromEntries(fields.map(field=>[field,read(data,field)]))}
    for(const field of ['fixed','minimum','threshold','cap','rate'] as const)
      if(data.has(field))proposal[field]=read(data,field)
    if(data.has('bands')){
      const lines=read(data,'bands').split(/\n/)
      if(lines.some(line=>line.split(',').length!==2)){say('Enter one start and rate per line, separated by a comma.');return}
      proposal.bands=lines.map(line=>{const [start,rate]=line.split(',');return {start:start.trim(),rate:rate.trim()}})
    }
    if((e.nativeEvent as SubmitEvent).submitter?.getAttribute('value')==='preview')
      void execute({plan:proposal,sample:sample(data)},'/preview')
    else write('draft',{plan:proposal})
  }
  const button=(action:string,label:string,row:EventRow)=><button type="button" onClick={()=>write(action,{target:row.id})}>{label}</button>
  return <div className="commercial">
    <h2>{id} · {desk.title}</h2>
    <section className="ownerReview" aria-label="Production decision">
      <h3>{id} · Live policy disabled</h3>
      <p>Outlet {outlet} · Scope options · {desk.scopes.join(', ')}</p>
      <p>Required evidence · {desk.fields.join(' · ')}</p>
      <p>Owner approval pending. Approver, evidence reference, effective date and policy revision have not been issued here.</p>
      <small>Only the simulation history changes when you approve or apply below.</small>
    </section>
    <p>Signed in as {desk.role} · Revision history {version}</p>
    <p role="status">{notice}</p>
    {trial&&<Amounts value={trial}/>}
    {retry&&<button disabled={busy} onClick={()=>execute(retry)}>Retry original request</button>}
    {!numeric&&<section>
      <label>Guidance date<input type="date" disabled={busy||!!retry} value={asOf||desk.as_of}
        onChange={e=>selectDate(e.target.value)}/></label>
      <h3>Applied sandbox guidance · {desk.as_of}</h3>
      {guidance?<><p>#{guidance.version} · {guidance.plan.name} · {guidance.revision}</p>
        <pre>{JSON.stringify(guidance.plan.terms,null,2)}</pre></>:<p>No applied guidance for this date.</p>}
    </section>}
    <fieldset disabled={busy||!!retry||!!(asOf&&asOf!==desk.as_of)}>
      <div className="bar">
        <label>Reason<input maxLength={80} value={reason} onChange={e=>explain(e.target.value)}/></label>
        <label>Decision evidence<input maxLength={500} value={evidence} onChange={e=>cite(e.target.value)}/></label>
      </div>
      {current&&<section>
        <h2>{current.plan.name} · {current.action}</h2>
        <p>{current.plan.reference} · {current.plan.starts} – {current.plan.ends} · {current.plan.mode}</p>
        <p>Review the complete terms and evidence in history below.</p>
        {manager&&['draft','restore'].includes(current.action)&&current.actor===desk.actor&&button('submit','Submit for review',current)}
        {current.action==='submit'&&current.actor!==desk.actor&&<>{button('approve','Approve simulation',current)}{button('reject','Reject',current)}</>}
        {manager&&current.action==='approve'&&current.actor!==desk.actor&&button('apply','Apply to sandbox',current)}
        {manager&&['submit','approve'].includes(current.action)&&button('withdraw','Withdraw',current)}
      </section>}
      {manager&&supported&&<section className="ownerReview">
        <h3>Recommended starting terms</h3>
        <p>{numeric?'Editable sample for calculations.':'Editable guidance only. Operational settings are managed separately.'} Loading a sample leaves saved history unchanged. Choose your own review dates.</p>
        {id==='D10'&&<p><a href={'/admin.html?access&outlet='+encodeURIComponent(outlet)}>Manage roles and transaction limits</a></p>}
        <button type="button" onClick={()=>loadPlan('preset',{
          decision:id,name:desk.title+' · sandbox',reference:id+'-sample-v1',
          starts:'',ends:'',scope:'all',mode:'guidance',terms:{},...preset
        })}>Load recommended terms</button>
      </section>}
      {manager&&<details open={!!copy||!current} key={copy?.id||'new'} className="editor">
        <summary>{copy?'Edit copy':'New revision'}</summary>
        <form onSubmit={draft} onChange={()=>{mark(true);display(undefined)}}>
          <label>Plan name<input name="name" required maxLength={80} defaultValue={plan?.name}/></label>
          <label>Reference<input name="reference" required maxLength={80} defaultValue={plan?.reference}/></label>
          <label>Starts<input type="date" required name="starts" defaultValue={plan?.starts}/></label>
          <label>Ends<input type="date" required name="ends" defaultValue={plan?.ends}/></label>
          {fields.map(field=><label key={field}>{field}<textarea aria-label={field} name={field} required maxLength={500} defaultValue={plan?.terms[field]}/></label>)}
          {numeric&&<>
            <label>Calculation mode<select value={mode} onChange={e=>choose(e.target.value)}>{desk.modes.map(m=><option key={m}>{m}</option>)}</select></label>
            <label>Assignment<select value={scope} onChange={e=>assign(e.target.value)}>{desk.scopes.map(s=><option key={s}>{s}</option>)}</select></label>
            {scope!=='all'&&<label>Target ID<input key={scope} name="target" required defaultValue={scope==='outlet'?outlet:plan?.target}/></label>}
            {['percent','combined','inclusive','exclusive'].includes(mode)&&numberField('rate','Rate %',plan?.rate)}
            {['fixed','threshold','monthly_target','combined'].includes(mode)&&numberField('fixed','Fixed LKR',plan?.fixed)}
            {['threshold','monthly_target'].includes(mode)&&numberField('threshold','Threshold LKR',plan?.threshold)}
            {['whole','progressive'].includes(mode)&&<label>Tier start LKR, rate % per line<textarea name="bands" required defaultValue={plan?.bands?.map(b=>b.start+','+b.rate).join('\n')}/></label>}
            {!tax&&!['disabled','free'].includes(mode)&&<>{numberField('minimum',id==='D01'?'Minimum sales':'Minimum fee',plan?.minimum)}{numberField('cap','Cap (0 for none)',plan?.cap)}</>}
            <fieldset className="bar"><legend>Optional calculation</legend>
              <label>Calculation date<input type="date" name="day"/></label>
              {numberField('base','Sample basis LKR')}{numberField('refund','Sample refund LKR')}
              <button value="preview">Calculate preview</button>
            </fieldset>
          </>}
          <button className="solid" value="draft">Save draft</button>
        </form>
      </details>}
      <h2>History</h2>
      {desk.events.map(row=><details key={row.id}>
        <summary>#{row.version} · {row.action} · {row.plan.name} · {row.plan.mode}</summary>
        <p>{row.at} · Actor {row.actor} · Revision {row.revision}</p>
        <p>{row.reason} · {row.evidence}</p>
        <pre>{JSON.stringify(row.plan,null,2)}</pre>
        {manager&&['draft','apply','restore'].includes(row.action)&&<>
          <button onClick={()=>{loadPlan(row.id,row.plan)}}>Edit copy</button>
          {button('restore','Restore as draft',row)}
        </>}
        {manager&&numeric&&row.action==='apply'&&<form onSubmit={e=>{
          e.preventDefault()
          const data=new FormData(e.currentTarget)
          write('freeze',{target:row.id,sample:sample(data),subject:read(data,'subject'),
            period_start:read(data,tax?'day':'period'),category:read(data,'category')||undefined,product:read(data,'product')||undefined})
        }}>
          <label>{tax?'Invoice ID':'Partner account ID'}<input name="subject" required/></label>
          {tax?<><label>Category ID<input name="category"/></label><label>Product ID<input name="product"/></label></>:<label>Period start<input name="period" type="date" required/></label>}
          {inputs()}<button>Save snapshot</button>
        </form>}
        {row.calculation&&row.snapshot&&<>
          <p>{row.snapshot.subject} · {row.snapshot.period_start} – {row.snapshot.sample.day} · Basis {row.snapshot.sample.base}</p>
          <Amounts value={row.calculation}/>
          <form onSubmit={e=>{
            e.preventDefault()
            void execute({...row.snapshot?.sample,refund:read(new FormData(e.currentTarget),'refund')},'/'+row.id+'/adjustment')
          }}>{numberField('refund','Revised refund LKR')}<button>Preview adjustment</button></form>
        </>}
      </details>)}
    </fieldset>
  </div>
}

export function Commercial({outlet}:{outlet:string}){
  const [id,select]=useState('D01')
  return <main>
    <header><a href={'?outlet='+encodeURIComponent(outlet)+'&staff=1'}>Outlet controls</a><span>{outlet} · Sandbox</span></header>
    <h1>Commercial policies</h1>
    <p>Simulation only. Live approvals are open. These terms cannot post payments or change checkout.</p>
    <label>Policy decision<select aria-label="Policy decision" value={id} onChange={e=>select(e.target.value)}>
      {titles.map((title,i)=>{const code='D'+String(i+1).padStart(2,'0');return <option key={code} value={code}>{code} · {title}</option>})}
    </select></label>
    <Policy key={id} id={id} outlet={outlet}/>
  </main>
}
