import {BonusReview} from "../finance/BonusReview"
import {RoyaltyReview} from "../finance/RoyaltyReview"
import {PayoutReview} from "../finance/PayoutReview"
import {SettlementReview} from "../finance/SettlementReview"
import {ObservationLookup} from './ObservationLookup'
import {SimulationPolicy} from './SimulationPolicy'
import {Registration,RestrictedLookup,registration} from './Evidence'
import {PeriodReview,type Selection} from './PeriodReview'
import {OutcomeActions} from './OutcomeActions'
import {ModulePicker} from './ModulePicker'
import {DeliveryDesk} from '../delivery/DeliveryDesk'
import {SupplyDesk} from "../supply/SupplyDesk"
import {FinanceDesk} from "../finance/ApiFinanceDesk"
import {OrderCenter} from '../orders/OrderCenter'
import Dispatch from './Dispatch'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { ApiError, apiUrl, request } from '../../shared/api'
import { logo } from '../../shared/brand'
import '../pos/register.css'
import './operations.css'

type Fields = Record<string,string>
type Staff = {account:string;name:string;role:string}
type Spec = {readings?:string[]|null;assumptions?:Fields|null;terms?:string[]|null;registry?:string|null;period?:"report"|"reconcile"|null;preview?:boolean;assistance?:string|null;execution_hint?:string;group:string;desk:string;reference:string|null;reversal:string|null;code:string; title:string; task:string; proof:string; lookup:string|null; action:boolean;
  fields:{label:string; kind:string; options?:string[]; required:boolean}[]; options:string[]}
type Source = {id:string;label:string;fields:Fields;version:string}
type Row = {id:string;reviewer:string|null;state:string;maker:string;version:number;source:Source|null;assignee:string;
  fields:Fields;options:Fields;evidence:string;due:string;assessment:{summary:string;allowed:boolean;execution?:string;signoff?:{prepared:boolean;scope:string;proof:string;submitted_version:number;follow_up:string}};result:string|null}
type Item = {id:string;kind:string;reference:string;state:string;maker:string;version:number;details:Fields;amount:string;remaining:string}
type Event = {actor:string;action:string;reason:string;at:string;snapshot:Row}
const params = new URLSearchParams(location.search)
const outlet = params.get('outlet') || 'hq'
const base = 'outlets/'+encodeURIComponent(outlet)+'/'

const moduleCode=()=>new URLSearchParams(location.hash.split('?')[1]).get('module')||(location.hash==='#people'?'UX-06-009':params.get('code'))||'UX-05-001'
const command = (reason:string) => ({reason,key:crypto.randomUUID()})
const choices:Record<string,string[]> = {
  employee:['hire','exit'], shift:['present','absent'], leave:['approve','deny'],
  depreciation:['approve','deny','post'],charge_offset:['approve','deny','post'],
  journal:['approve','deny','post'],asset:['approve','deny','post'],allocation:['approve','deny','post'],
  payroll:['approve','deny','post'],invoice:['approve','deny','post'],bill:['approve','deny','post']
}
const tasks:Record<string,string[]> = {
  document:['employee','category','evidence'],ticket:['subject','message'],shift:['employee','day'],leave:['employee','day'],
  payroll:['employee','month','extra','deductions'],invoice:['reference','party','amount'],bill:['reference','party','amount']
}
function List({values}:{values:Fields}){
  return <dl>{Object.entries(values).map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value||'—'}</dd></div>)}</dl>
}
function snapshotMatches(saved:Source,current:Source[]){
  return current.some(s=>s.id===saved.id&&s.version===saved.version&&s.label===saved.label&&
    Object.keys(s.fields).length===Object.keys(saved.fields).length&&
    Object.entries(s.fields).every(([key,value])=>saved.fields[key]===value))
}
function Decision({row}:{row:Row}){
  const receipt=row.assessment.signoff
  if(!receipt)return null
  return <section data-decision={row.id}>
    <h3>{receipt.scope} · reviewed v{receipt.submitted_version}</h3>
    <List values={{[receipt.proof]:row.evidence,'Verified outcome':row.assessment.summary,Reviewer:row.reviewer||'—'}}/>
    {row.assessment.execution?<p data-executed={row.id}>{row.assessment.execution} · {row.result}</p>:<p>{receipt.follow_up}</p>}
    {!row.assessment.execution&&receipt.scope==='Proposal'&&!receipt.prepared&&<p>Review only. Create a new proposal with the action details to execute it.</p>}
  </section>
}
type Estimate = {source?:Source;summary:string;allowed:boolean;verified_fields:string[];supplied_fields:string[]}

function worksheetFields(spec:Spec, data:FormData, linked?:Source):Fields{
  return Object.fromEntries(spec.fields.map(({label})=>[label,linked?.fields[label]??String(data.get('value-'+label)||'')]))
}

function WorksheetCheck({spec,linked,statement,bind}:{bind:(s?:Source)=>void;spec:Spec;linked?:Source;statement?:string}){
  const [result,show]=useState<Estimate>()
  const [error,report]=useState('')
  const [checking,wait]=useState(false)
  const button=useRef<HTMLButtonElement>(null)
  const sequence=useRef(0)
  useEffect(()=>{
    const form=button.current?.form
    const reset=()=>{bind();sequence.current++;show(undefined);report('');wait(false)}
    form?.addEventListener('input',reset)
    return ()=>{sequence.current++;form?.removeEventListener('input',reset)}
  },[bind])
  async function preview(){
    const form=button.current?.form
    if(!form||checking)return
    const fields=worksheetFields(spec,new FormData(form),linked)
    const current=++sequence.current
    bind();wait(true);show(undefined);report('')
    try{
      const response=await request<Estimate>(base+'workspaces/'+spec.code+(linked&&(spec.terms||spec.assumptions)?'/scenario':'/preview'),{fields,source:linked,statement})
      if(sequence.current===current){show(response);if(response.allowed)bind(response.source)}
    }catch(e){
      if(sequence.current===current)report(e instanceof ApiError&&e.status===409?
        'Source changed. Refresh and check the latest values.':spec.assumptions&&linked?'Change a numeric assumption and check its units.':e instanceof ApiError?e.message:'Check unavailable.')
    }finally{if(sequence.current===current)wait(false)}
  }
  return <div className="worksheetCheck">
    <button ref={button} type="button" disabled={checking} onClick={preview}>{checking?'Checking…':'Check worksheet'}</button>
    {error&&<p role="alert">{error}</p>}
    {result&&<div aria-live="polite" data-preview={spec.code}>
      <strong>{result.allowed?'Ready for review':'On hold'} · {result.summary}</strong>
      {result.source&&<p>{result.source.label}</p>}
      <p>From outlet records · {result.verified_fields.join(', ')||'None'}</p>
      <p>Staff supplied · {result.supplied_fields.join(', ')||'None'}</p>
      <small>Preview only. Saving and independent approval remain separate.</small>
    </div>}
  </div>
}

function Operations(){
  const [checked,setChecked]=useState('')
  const [specs,setSpecs]=useState<Spec[]>([])
  const [code,setCode]=useState(moduleCode)
  const [actor,setActor]=useState('')
  const [personal,setPersonal]=useState<Item[]>([])
  const [conflict,setConflict]=useState(false)
  const [loading,setLoading]=useState(true)
  const [team,setTeam]=useState<Staff[]>([])
  const [rights,setRights]=useState<Record<string,string>>({})
  const [position,setPosition]=useState('')
  const [role,setRole]=useState('')
  const [me,setMe]=useState('')
  const [rows,setRows]=useState<Row[]>([])
  const [sources,setSources]=useState<Source[]>([])
  const [source,chooseSource]=useState('')
  const [subject,setSubject]=useState('')
  const [bound,bind]=useState<Source>()
  function setSource(id:string){bind(undefined);chooseSource(id)}
  const [edit,setEdit]=useState<Row>()
  const [history,setHistory]=useState<Event[]>([])
  const [items,setItems]=useState<Item[]>([])
  const [tickets,setTickets]=useState<Item[]>([])
  const [task,setTask]=useState('ticket')
  const [reason,setReason]=useState('')
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('Loading…')
  const [refresh,reload]=useState(0)
  const spec=specs.find(s=>s.code===code)
  const actionChoices:Record<string,string>={'Ticket ID':'ticket','Invoice ID':'invoice','Clearance ID':'clearance','Poster ID':'poster','Drill ID':'restore_drill'}
  const [peers,setPeers]=useState<string[]>([])
  const [period,selectPeriod]=useState<Selection|null>()
  const linked=period?.line.source??sources.find(s=>s.id===source)
  const evidenceRef=['UX-09-012','UX-11-007'].includes(code)?linked?.id:undefined
  const scenario=!!(spec?.assumptions||spec?.terms)
  const original=spec?.assumptions?rows.find(r=>r.id===source):undefined
  const manager=role==='manager'
  const hr=rights.workforce==='manager'
  function switchCode(next:string){
    selectPeriod(undefined);setChecked('');setCode(next);setRows([]);setSource('');setSources([]);setEdit(undefined);setHistory([]);setReason('');setConflict(false);setMessage('Loading…');setLoading(true)
  }
  function visit(next:string){
    if(next===code)return
    window.history.replaceState(null,'','#records?module='+next)
    switchCode(next)
  }
  useEffect(()=>{
    const change=()=>{if(moduleCode()!==code)switchCode(moduleCode())}
    window.addEventListener('hashchange',change)
    return ()=>window.removeEventListener('hashchange',change)
  },[code])
  useEffect(()=>{
    let current=true
    async function load(){
      const profile=await request<{id:string;name:string;memberships:{outlet:string;role:string;access?:Record<string,string>}[]}>('auth/me')
      const member=profile.memberships.find(m=>m.outlet===outlet)
      const position=member?.role||''
      const access=member?.access ? member.access.records||'' : position
      const staff=['manager','reviewer','view'].includes(access)
      const listTeam=['manager','business_owner','super_admin'].includes(position)
      const [directory,mine,work,members,file]=await Promise.all([
        staff?request<Spec[]>(base+'workspaces'):[],request<Item[]>(base+'tickets'),
        (member?.access?member.access.workforce:staff)?request<Item[]>(base+'operations'):[], listTeam?request<Staff[]>(base+'staff'):[],position?request<Item[]>(base+'workforce/mine'):[]
      ])
      const active=directory.find(s=>s.code===code)
      const [records,links]=await Promise.all([
        active?request<Row[]>(base+'records?code='+code):[],
        (active?.lookup||((active?.terms||active?.assumptions||active?.reference||active?.assistance||active?.registry==="Document")&&access==='manager'))?request<Source[]>(base+'workspaces/'+code+'/sources'):[]
      ])
      if(!current)return
      setRights(member?.access||{})
      setPosition(position)
      setPeers(profile.memberships.filter(m=>(m.access?m.access.records:m.role)==="manager"&&m.outlet!==outlet).map(m=>m.outlet))
      setActor(profile.name+" · "+access+" · "+profile.id);setPersonal(file);setMe(profile.id);setRole(access);setSpecs(directory);setTickets(mine);setItems(work)
      bind(undefined);setTeam(members);setRows(records);setSources(links)
      setMessage(m=>m==='Loading…'?'Ready':m)
    }
    load().catch(error=>{
      if(!current)return
      setPersonal([]);setMe('');setSpecs([]);setRole('');setRows([]);setItems([]);setTickets([]);setTeam([]);setSources([]);setHistory([]);setEdit(undefined)
      setMessage(error instanceof ApiError ? error.message : 'Unable to load. Check sign-in and outlet access.')
    }).finally(()=>{if(current)setLoading(false)})
    return ()=>{current=false}
  },[code,refresh])
  async function run(path:string,body:object){
    if(busy)return
    setBusy(true)
    try{
      const result=await request<{state:string}>(path,body)
      selectPeriod(undefined);setLoading(true);setConflict(false);setMessage('Saved · '+result.state);setEdit(undefined);setSource('');setReason('');setHistory([]);reload(n=>n+1)
    }catch(e){
      if(e instanceof ApiError){
        if(e.status===409)setConflict(true)
        if(e.status===401||e.status===403){setRows([]);setSpecs([]);setPersonal([]);setItems([]);setTeam([]);setHistory([]);setEdit(undefined);reload(n=>n+1)}
      }
      setMessage(e instanceof ApiError ? e.message : 'Check the entered values and try again.')
    }finally{setBusy(false)}
  }
  function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(!spec)return
    const data=new FormData(e.currentTarget)
    const read=(k:string)=>String(data.get(k)||'')
    const fields=worksheetFields(spec,data,linked)
    const options=Object.fromEntries(spec.options.filter(k=>read('option-'+k)).map(k=>[k,read('option-'+k)]))
    if(scenario&&source&&(!linked||!bound))return
    if(spec.readings){
      if((source||edit?.source)&&!linked)return
      if(linked){options.Operation=linked.id;options.Subject=subject}
    }
    if(spec.registry&&source&&!linked)return
    if(spec.registry&&!linked)for(const k of registration)if(read('register-'+k))options[k]=read('register-'+k)
    if(spec.period&&period===null)return
    if(period?.statement)options['Statement total']=period.statement
    void run(edit?'records/'+edit.id+'/edit':base+'records',{...command(reason),code,fields,options,
      due:read('due'),assignee:read('owner')||null,evidence:read('proof'),business_id:spec.reference?linked?.id:null,source:scenario?bound:linked,version:edit?.version})
  }
  function work(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    void run(base+(task==='ticket'?'tickets':'operations'),{...Object.fromEntries(new FormData(e.currentTarget)),...command(reason.trim()||task),action:task})
  }
  if(params.has("delivery"))return <main className="operations"><a href={"/operations.html?outlet="+encodeURIComponent(outlet)}>Operations</a><DeliveryDesk outlet={outlet}/></main>
  if(params.has("supply"))return <main className="operations"><a href={"/operations.html?outlet="+encodeURIComponent(outlet)}>Operations</a><SupplyDesk outlet={outlet}/></main>
  if(params.has("bonuses"))return <main className="operations"><a href={"/operations.html?outlet="+encodeURIComponent(outlet)}>Operations</a><BonusReview outlet={outlet}/></main>
  if(params.has("royalties"))return <main className="operations"><a href={"/operations.html?outlet="+encodeURIComponent(outlet)}>Operations</a><RoyaltyReview outlet={outlet}/></main>
  if(params.has("payouts"))return <main className="operations"><a href={"/operations.html?outlet="+encodeURIComponent(outlet)}>Operations</a><PayoutReview outlet={outlet}/></main>
  if(params.has("settlements"))return <main className="operations"><a href={"/operations.html?outlet="+encodeURIComponent(outlet)}>Operations</a><SettlementReview outlet={outlet}/></main>
  if(params.has("finance"))return <main className="operations"><a href={"/operations.html?outlet="+encodeURIComponent(outlet)}>Operations</a><FinanceDesk outlet={outlet}/></main>
  if(params.has("orders"))return <main className="operations"><a href={"/operations.html?outlet="+encodeURIComponent(outlet)}>Operations</a><OrderCenter outlet={outlet}/></main>
  return <main className="operations">
    <header><img src={logo} alt="Bimketha" width="52"/><div><b>Operations</b><small>Sandbox · {outlet} · {position||'Member'}</small></div>
      <span><a href={'/catalog.html?outlet='+encodeURIComponent(outlet)}>Store & sign-in</a></span></header>
    <p role="status">{message}</p>
    {position&&<nav className="bar" aria-label="Outlet tools">
      {(rights.partners==="manager"||rights.finance==="manager")&&<a href={"/operations.html?bonuses&outlet="+encodeURIComponent(outlet)}>Agent bonus review</a>}
      {(rights.partners==="manager"||rights.finance==="manager")&&<a href={"/operations.html?royalties&outlet="+encodeURIComponent(outlet)}>Franchise royalty review</a>}
      {(rights.partners==="manager"||rights.finance==="manager")&&<a href={"/operations.html?payouts&outlet="+encodeURIComponent(outlet)}>Commission payout review</a>}
      {(rights.partners==="manager"||rights.finance==="manager")&&<a href={"/operations.html?settlements&outlet="+encodeURIComponent(outlet)}>Settlement review</a>}
      {rights.partners&&<a href={"/partners.html?staff=1&outlet="+encodeURIComponent(outlet)}>Partner operations</a>}
      {rights.pos&&<a href={"/admin.html?pos&outlet="+encodeURIComponent(outlet)}>Point of sale</a>}
      {rights.delivery&&<a href={"/operations.html?delivery&outlet="+encodeURIComponent(outlet)}>Delivery desk</a>}
      {(rights.warehouse||rights.inventory||rights.packaging)&&<a href={"/operations.html?supply&outlet="+encodeURIComponent(outlet)}>Supply desk</a>}
      {rights.catalog&&<a href={"/admin.html?catalog&outlet="+encodeURIComponent(outlet)}>Catalog editor</a>}
      <a href={"/admin.html?access&outlet="+encodeURIComponent(outlet)}>Staff &amp; approvals</a>
      {rights.orders&&<a href={"/operations.html?orders&outlet="+encodeURIComponent(outlet)}>Order command center</a>}
      {rights.finance&&rights.finance!=='cashier'&&<a href={"/operations.html?finance&outlet="+encodeURIComponent(outlet)}>Finance desk</a>}
      {rights.customers&&<a href={'/?account&memberStaff&outlet='+encodeURIComponent(outlet)}>Membership review</a>}
      {rights.engagement&&<><a href={'/admin.html?studio&outlet='+encodeURIComponent(outlet)}>Content editor</a>
      <a href={'/engagement.html?outlet='+encodeURIComponent(outlet)}>Campaigns, alerts &amp; period reports</a></>}
    </nav>}
    {specs.length>0&&<>
      <h1>Workspace records</h1>
      <ModulePicker specs={specs} code={code} actor={actor} outlet={outlet} visit={visit} disabled={busy}/>
      {conflict&&<div className="conflict" role="alert">The current revision, source or state conflicts with this request. Your entries are still here. Copy any corrections before reloading.
        <button onClick={()=>{setEdit(undefined);setSource('');setConflict(false);setMessage('Loading…');reload(n=>n+1)}}>Reload latest revision</button></div>}
      <div className="bar"><button onClick={()=>reload(n=>n+1)}>Refresh</button>
        {rights.exports&&manager&&spec&&<a href={apiUrl(base+'records.csv?code='+code).href}>Export CSV</a>}
        <label>Action reason<input name="action_reason" value={reason} maxLength={80} onChange={e=>setReason(e.target.value)}/></label>
      </div>
    </>}
    <fieldset disabled={busy||loading}>
    {spec?.terms&&<SimulationPolicy key={code+'/'+refresh} code={code} outlet={outlet} terms={spec.terms} reason={reason} manager={manager}
      onDraft={()=>{setSource('');setEdit(undefined);setMessage('Draft saved · independent approval required');reload(n=>n+1)}}/>}
    {spec&&<div className={manager?'columns':''}>
      {manager&&<section><h2>{edit?'Revise draft':'New record'}</h2><p>{spec.task}</p>
        {spec.readings&&<ObservationLookup key={[code,edit?.id,refresh].join('/')} path={base+'workspaces/'+code+'/observation'}
          previous={edit?.source?edit.options:undefined} select={(s,alias)=>{
            setSources(s?[s]:[]);setSubject(alias);setSource(s?.id||edit?.source?.id||'')
          }}/>}
        {spec.readings&&linked&&<p className="sourceStatus">Signed test event · {Object.keys(linked.fields).join(', ')}. Check other fields independently.</p>}
        {spec.period&&<PeriodReview peers={peers} key={[spec.code,refresh,edit?.id].join('/')} path={base+'workspaces/'+spec.code+'/period'} code={spec.code} reconcile={spec.period==='reconcile'} select={selectPeriod} previous={edit?.source?.id}/>}
        {spec.period&&period&&<p className="sourceStatus">Period record · {period.line.source.label}. Check remaining fields against independent evidence.</p>}
        {spec.reference&&<label>Linked {spec.reference}<select name="business_id" value={source} onChange={e=>setSource(e.target.value)}>
          <option value="">Select an outlet record · draft only until linked</option>
          {sources.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}
        </select></label>}
        {spec.lookup&&<label>Source<select value={source} onChange={e=>setSource(e.target.value)}>
          <option value="">Manual entry · draft only</option>{sources.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label>}
         {spec.registry&&spec.registry!=='Document'&&<>
          <RestrictedLookup key={[code,refresh,edit?.id].join('/')} path={base+'workspaces/'+code+'/evidence'} kind={spec.registry} previous={edit?.source?.id}
            onSelect={s=>{setSources(s?[s]:[]);setSource(s===null?'!':s?.id||'')}}/>
          <small>Use aliases only. For NIC, mobile, QR or bank numbers use REF- followed by letters and up to four final digits. Never enter credentials or unmasked details.</small>
        </>}
        {scenario&&<p>{spec.terms?'Select the approved revision and enter sample inputs. This cannot change a live rule.':'Use an approved original and change at least one assumption. Save a manual worksheet and have it approved to create an original.'}</p>}
        {(scenario||spec.assistance||spec.registry==='Document')&&<label>Use outlet records · {spec.terms?'Simulation policy':spec.assumptions?'Original scenario':spec.assistance||'Approved document'}
          <select value={source} name="assistance" onChange={e=>setSource(e.target.value)}>
            <option value="">External evidence only</option>
            {source&&!linked&&<option value={source} disabled>Source unavailable</option>}
            {sources.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>}
        {(spec.registry||spec.assistance)&&linked&&<p className="sourceStatus">From outlet records · {Object.keys(linked.fields).join(', ')}. Check all remaining fields against your evidence.</p>}
        {period!==null&&!source&&!linked&&!spec.action&&!spec.lookup&&!spec.reference&&<p className="sourceStatus">Manual evidence · Check the original source before approving. Approval alone does not execute transactions.</p>}
        {(spec.lookup||spec.reference)&&!spec.action&&<p className="sourceStatus">{linked?'Source selected · '+linked.label:'Select a live source before submission.'} Approval records a review only.</p>}
        {code==='UX-11-007'&&<small>Use the delivery proof reference. Leave OTP and Photo blank.</small>}
        {code==='UX-09-012'&&<small>Free units refers to availability before transfer reservation.</small>}
        {spec.execution_hint&&<p className="sourceStatus">{spec.execution_hint}</p>}
        {period!==null&&(!(spec.registry||spec.readings)||!source||linked)&&<form data-workspace={code} key={[code,period?.line.source.version,source,edit?.id,edit?.version,refresh].join('/')} onSubmit={save}>
          {!linked&&(spec.registry==='Document'||spec.registry==='Restricted reference')&&<Registration previous={edit?.options}/>}
          {spec.reference&&linked&&<small>Linked fields come from the selected record. Refresh before submitting if it has changed.</small>}
          {spec.fields.map(({label,options,kind,required})=>label==='Manager PIN'?
            <small key={label}>Use the approval reference as evidence. Never enter a manager PIN.<input type="hidden" name={'value-'+label} value=""/></small>:
            <label key={label}>{label}{spec.assumptions?.[label]&&<small> · {spec.assumptions[label]}{original&&' · Original '+original.fields[label]}</small>}
            {options?<select name={'value-'+label} required={required} disabled={linked?.fields[label]!=null} defaultValue={linked?.fields[label]??edit?.fields[label]??original?.fields[label]??''}><option value="">Select</option>{options.map(o=><option key={o}>{o}</option>)}</select>:
            <input name={'value-'+label} required={required} maxLength={180} readOnly={linked?.fields[label]!=null}
              defaultValue={linked?.fields[label]??edit?.fields[label]??original?.fields[label]??''} type={['date','time'].includes(kind)?kind:'text'} placeholder={kind}/>}</label>)}
          {code==='UX-13-004'&&<small>To include an expense in budget actuals, enter both month (YYYY-MM) and cost centre.</small>}
          {code==='UX-13-012'&&<small>Actual is a worksheet estimate. The active budget below uses posted expenses for this month and centre.</small>}
          {code==='UX-06-009'&&<small>Role must match the active staff grant. Manage grants and revocations in Staff &amp; approvals.</small>}
          {!spec.action&&spec.options.length>0&&<p>Action details · Complete all fields below before submitting for execution. Leave them blank for a review only. Use IDs and versions from the owning desk.</p>}
          {spec.options.map(k=><label key={k}>{k}<input name={'option-'+k} list={actionChoices[k]?'pick-'+actionChoices[k]:undefined} type={k==='month'?'month':'text'} defaultValue={edit?.options[k]} placeholder={k==='consent'?'Confirmed':k}/></label>)}
          {spec.options.filter(k=>actionChoices[k]).map(k=><datalist key={k} id={'pick-'+actionChoices[k]}>
            {items.filter(i=>i.kind===actionChoices[k]).map(i=><option key={i.id} value={i.id}>{i.details.subject||i.details['Asset title']||i.reference} · {i.state} · v{i.version}</option>)}
          </datalist>)}
          <label>Assigned to<select name="owner" defaultValue={edit?.assignee||me}>{team.filter(t=>['manager','reviewer','business_owner','super_admin','independent_reviewer'].includes(t.role)).map(t=><option key={t.account} value={t.account}>{t.name} · {t.role}</option>)}</select></label>
          <label>Due date<input required type="date" name="due" defaultValue={edit?.due}/></label>
          <label>Evidence · {spec.proof}<input name="proof" readOnly={!!evidenceRef} defaultValue={evidenceRef??edit?.evidence}/></label>
          {source&&scenario&&<small>Check the worksheet after any change before saving.</small>}
          {spec.preview&&(!source||linked)&&<WorksheetCheck bind={bind} spec={spec} linked={linked} statement={period?.statement}/>}
          <button className="solid" disabled={!reason.trim()||scenario&&!!source&&!bound||!!spec.assistance&&!!source&&!linked}>Save draft</button>
          {edit&&<button type="button" onClick={()=>{selectPeriod(undefined);setEdit(undefined);setSource('')}}>Cancel edit</button>}
        </form>}
      </section>}
      <section><h2>Review queue</h2>{!rows.length&&<p>No records for this workspace.</p>}
      {rows.map(r=>{
        const own=r.maker===me
        const actions=own&&r.state==='draft'?['submit','archive']:r.state==='submitted'&&!own&&[r.maker,me].includes(r.assignee)?['approve','reject']:
          r.state==='approved'&&own&&manager&&r.assessment.signoff?.prepared?['execute','archive']:
          r.state==='approved'&&spec.action&&(code==='UX-09-008'?me===r.reviewer:own)?['apply',...(own?['archive']:[])]:
          r.state==='reversal_requested'?(own?['cancel_reverse']:['approve_reverse','deny_reverse']):
          r.state==='reversal_approved'?(own?['reverse','cancel_reverse']:[]):
          r.state==='reversed'?[]:
          own&&r.state==='applied'&&spec.reversal&&!spec.reversal.startsWith('Final')?['request_reverse','archive']:
          own? r.state==='archived'?r.options['Evidence ID']&&r.assessment.signoff?[]:['restore']:r.state==='submitted'?['withdraw']:['archive']:[]
        const read=(spec.lookup||spec.reference)&&!spec.action
        const manual=!read&&!spec.action
        const revision=r.id+'/'+r.version
        const verified=checked===revision
        const stale=(read||(spec.assistance||spec.registry==="Document")&&manager)&&(!spec.reference||manager)&&r.source&&!snapshotMatches(r.source,sources)
        return <details data-record={r.id} key={r.id}><summary>{r.state} · v{r.version} · {r.due}</summary>
          <small>{r.id} · Assigned to {r.assignee}</small><p>{r.assessment.summary}</p>
          {r.options['Evidence ID']&&r.state==='approved'&&<p>Archiving withdraws this edition permanently. Earlier editions will stay unavailable.</p>}
          {spec.readings&&<p className="sourceStatus">{r.source?r.source.label:'Manual evidence · device or provider result unverified.'}</p>}
          {scenario&&r.source&&<p className="sourceStatus">Scenario only · no live action · {r.source.label}</p>}
          {spec.registry&&r.source&&<p className="sourceStatus">{stale?'Document superseded or withdrawn':'Evidence rechecked at submission and approval'} · {r.source.label}</p>}
          {spec.assistance&&r.source&&<p className="sourceStatus" data-stale={!!stale}>
            {stale?'Source changed · historical values': 'Outlet snapshot'} · {Object.keys(r.source.fields).join(', ')}. Other values require staff verification.
          </p>}
          {manual&&actions.includes('approve')&&<label>
            <input type="checkbox" checked={verified} onChange={e=>setChecked(e.target.checked?revision:'')}/>
            I checked {spec.proof} against the supplied evidence and verified the result.
            {spec.execution_hint&&Object.keys(r.options).length===spec.options.length?' I also checked the action details and authorize the maker to execute this version.':' Approval records this review only.'}
          </label>}
          {spec.execution_hint&&r.state==='submitted'&&<p>{spec.execution_hint}</p>}
          <Decision row={r}/>
          {read&&<p className="sourceStatus" data-stale={!!stale}>{!r.source?'Draft only · select a source':stale?'Source changed or unavailable · historical snapshot':spec.reference&&!manager?'Reference will be rechecked on approval':'Source matches latest refresh'}</p>}
          <List values={{...r.fields,...r.options,Evidence:r.evidence,'Linked source':r.source?.label||'Manual',...(read&&r.source?{'Source ID':r.source.id,'Source version':r.source.version,[spec.proof]:r.evidence,Result:r.state==='approved'?'Reviewed · no posting':r.state}:{Result:r.result||(r.assessment.signoff?'Review recorded':'—')})}}/>
          <div className="bar">
            {own&&['draft','rejected'].includes(r.state)&&<button onClick={()=>{selectPeriod(spec.period&&r.source?null:undefined);setEdit(r);if(spec.readings||spec.registry&&spec.registry!=='Document')setSources([]);setSource(spec.period?'':r.source?.id||'')}}>Edit</button>}
            {actions.map(a=>{
              const review=['approve','reject'].includes(a)
              return <button key={a} disabled={!reason.trim()||(manual&&a==='approve'&&!verified)||(a==='submit'&&(!r.assessment.allowed||!!stale))||(['approve','submit'].includes(a)&&!!read&&(!r.source||!!stale||!r.evidence))}
                onClick={()=>run('records/'+r.id+'/'+(review?'review':a.endsWith('reverse')?'corrections/'+a:a),{...command(reason),version:r.version,decision:review?a:undefined,...(manual&&a==='approve'?{verification:{evidence:r.evidence,summary:r.assessment.summary}}:{})})}>{a.replaceAll('_',' ')}</button>})}
            <button onClick={()=>request<Event[]>('records/'+r.id+'/history').then(setHistory).catch(()=>setMessage('History unavailable'))}>History</button>
          </div>
          {history.filter(h=>h.snapshot.id===r.id).map(h=><details key={h.snapshot.version}><summary>v{h.snapshot.version} · {h.action} · {h.reason}</summary><small>{h.at} · {h.actor}</small><Decision row={h.snapshot}/><List values={{...h.snapshot.fields,...h.snapshot.options,Evidence:h.snapshot.evidence,State:h.snapshot.state,'Linked source':h.snapshot.source?.label||'Manual',Result:h.snapshot.result||(h.snapshot.assessment.signoff?'Review recorded':'—')}}/></details>)}
        </details>})}</section>
    </div>}
    {personal.length>0&&<section><h2>My employee file</h2>{personal.map(i=><details key={i.id}><summary>{i.kind} · {i.state}</summary><List values={{...i.details,Reference:i.reference,Amount:i.amount}}/></details>)}</section>}
    {manager&&<Dispatch key={refresh} base={base}/>}
    {me&&<section id="support"><h2>Support{manager?' & operations':''}</h2>
      {rights.exports&&manager&&<p><a href={apiUrl(base+'workforce.csv').href}>Export workforce CSV</a> · <button onClick={()=>visit('UX-06-009')}>Staff applications</button></p>}
      <form onSubmit={work} key={task+refresh}>
        {(manager||rights.workforce==="manager")&&<label>Task<select aria-label="Task" value={task} onChange={e=>setTask(e.target.value)}>{Object.keys(tasks).filter(k=>k==='ticket'||(['invoice','bill'].includes(k)?manager:hr&&(k!=='payroll'||position==='manager'||rights.enter_payroll))).map(k=><option key={k}>{k}</option>)}</select></label>}
        {tasks[task].map(k=><label key={k}>{k}{k==='employee'?<select required name={k}>{items.filter(i=>i.kind==='employee'&&i.state==='active').map(i=><option key={i.id} value={i.id}>{i.reference}</option>)}</select>:
          k==='category'?<select name={k}><option>contract</option><option>certificate</option><option>notice</option></select>:
          <input required name={k} type={k==='day'?'date':k==='month'?'month':'text'}/>}</label>)}
        <button className="solid">Create {task}</button>
      </form>
      {tickets.map(t=><p key={t.id}>{t.details.subject} · {t.details.response||t.state}</p>)}
      {items.map(i=><details data-operation={i.id} key={i.id}><summary>{i.kind} · {i.reference} · {i.state}</summary>
        <p>Item ID · {i.id} · v{i.version}</p>
        {manager&&i.kind==='employee'&&i.state==='active'&&!i.details.account&&<form onSubmit={e=>{
          e.preventDefault()
          void run(base+'operations',{...command(reason),action:'bind',employee:i.id,version:i.version,account:new FormData(e.currentTarget).get('account')})
        }}>
          <label>Staff account<select name="account" required>{team.filter(t=>t.account!==me&&t.role===i.details.Role.toLowerCase()).map(t=><option key={t.account} value={t.account}>{t.name} · {t.role} · {t.account}</option>)}</select></label>
          <button disabled={!reason.trim()}>Link employee</button>
        </form>}
        {i.kind==='poster'&&i.state==='released'&&i.details.svg&&<a download="bimketha-poster.svg" href={'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(i.details.svg)}>Download released poster</a>}
        <List values={{...Object.fromEntries(Object.entries(i.details).filter(([k])=>k!=='svg')),'Amount (LKR)':i.amount,Remaining:i.remaining}}/>
        <OutcomeActions item={i} manager={manager} me={me} reason={reason} send={data=>void run(base+'operations',{...command(reason),...data})}/>
        {(choices[i.kind]||[]).filter(a=>['approve','deny'].includes(a)?i.state==='pending'&&i.maker!==me:
          (['employee','payroll'].includes(i.kind)?hr:manager)&&i.state===({hire:'pending',exit:'active',post:'approved'} as Fields)[a]||
          hr&&['present','absent'].includes(a)&&i.state==='planned').map(a=>
          <button key={a} disabled={!reason.trim()} onClick={()=>run(base+'operations',{...command(reason),action:a,item:i.id,version:i.version})}>{a}</button>)}
      </details>)}
    </section>}
    </fieldset>
  </main>
}
createRoot(document.getElementById('root')!).render(<Operations/>)
