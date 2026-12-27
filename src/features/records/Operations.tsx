import {DeliveryDesk} from '../delivery/DeliveryDesk'
import {SupplyDesk} from "../supply/SupplyDesk"
import {FinanceDesk} from "../finance/ApiFinanceDesk"
import {OrderCenter} from '../orders/OrderCenter'
import Dispatch from './Dispatch'
import { useEffect, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { ApiError, apiUrl, request } from '../../shared/api'
import { logo } from '../../shared/brand'
import '../pos/register.css'
import './operations.css'

type Fields = Record<string,string>
type Staff = {account:string;name:string;role:string}
type Spec = {code:string; title:string; task:string; proof:string; lookup:string|null; action:boolean;
  fields:{label:string; kind:string; options?:string[]; required:boolean}[]; options:string[]}
type Source = {id:string;label:string;fields:Fields;version:string}
type Row = {id:string;reviewer:string|null;state:string;maker:string;version:number;source:Source|null;assignee:string;
  fields:Fields;options:Fields;evidence:string;due:string;assessment:{summary:string;allowed:boolean};result:string|null}
type Item = {id:string;kind:string;reference:string;state:string;maker:string;version:number;details:Fields;amount:string;remaining:string}
type Event = {actor:string;action:string;reason:string;at:string;snapshot:Row}
const params = new URLSearchParams(location.search)
const outlet = params.get('outlet') || 'hq'
const base = 'outlets/'+encodeURIComponent(outlet)+'/'

const command = (reason:string) => ({reason,key:crypto.randomUUID()})
const choices:Record<string,string[]> = {
  employee:['hire','exit'], shift:['present','absent'], leave:['approve','deny'],
  journal:['approve','deny','post'],asset:['approve','deny','post'],allocation:['approve','deny','post'],
  payroll:['approve','deny','post'],invoice:['approve','deny','post'],bill:['approve','deny','post']
}
const tasks:Record<string,string[]> = {
  ticket:['subject','message'],shift:['employee','day'],leave:['employee','day'],
  payroll:['employee','month','extra','deductions'],invoice:['reference','party','amount'],bill:['reference','party','amount']
}
function List({values}:{values:Fields}){
  return <dl>{Object.entries(values).map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value||'—'}</dd></div>)}</dl>
}
function Operations(){
  const [specs,setSpecs]=useState<Spec[]>([])
  const [code,setCode]=useState(params.get('code')||'UX-05-001')
  const [team,setTeam]=useState<Staff[]>([])
  const [role,setRole]=useState('')
  const [me,setMe]=useState('')
  const [rows,setRows]=useState<Row[]>([])
  const [sources,setSources]=useState<Source[]>([])
  const [source,setSource]=useState('')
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
  const linked=sources.find(s=>s.id===source)
  const manager=role==='manager'
  useEffect(()=>{
    let current=true
    async function load(){
      const profile=await request<{id:string;memberships:{outlet:string;role:string}[]}>('auth/me')
      const access=profile.memberships.find(m=>m.outlet===outlet)?.role||''
      const staff=['manager','reviewer'].includes(access)
      const [directory,mine,work,members]=await Promise.all([
        staff?request<Spec[]>(base+'workspaces'):[],request<Item[]>(base+'tickets'),
        staff?request<Item[]>(base+'operations'):[], access==='manager'?request<Staff[]>(base+'staff'):[]
      ])
      const active=directory.find(s=>s.code===code)
      const [records,links]=await Promise.all([
        active?request<Row[]>(base+'records?code='+code):[],
        active?.lookup?request<Source[]>(base+'workspaces/'+code+'/sources'):[]
      ])
      if(!current)return
      setMe(profile.id);setRole(access);setSpecs(directory);setTickets(mine);setItems(work)
      setTeam(members.filter(m=>['manager','reviewer'].includes(m.role)));setRows(records);setSources(links)
      setMessage(m=>m==='Loading…'?'Ready':m)
    }
    load().catch(error=>{
      if(!current)return
      setSpecs([]);setRole('');setRows([]);setItems([]);setTickets([]);setTeam([]);setSources([]);setHistory([]);setEdit(undefined)
      setMessage(error instanceof ApiError ? error.message : 'Unable to load. Check sign-in and outlet access.')
    })
    return ()=>{current=false}
  },[code,refresh])
  async function run(path:string,body:object){
    if(busy)return
    setBusy(true)
    try{
      const result=await request<{state:string}>(path,body)
      setMessage('Saved · '+result.state);setEdit(undefined);setSource('');setReason('');setHistory([]);reload(n=>n+1)
    }catch(e){
      setMessage(e instanceof ApiError ? e.message : 'Check the entered values and try again.')
    }finally{setBusy(false)}
  }
  function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(!spec)return
    const data=new FormData(e.currentTarget)
    const read=(k:string)=>String(data.get(k)||'')
    const fields=Object.fromEntries(spec.fields.map(({label})=>[label,read('value-'+label)]))
    const options=Object.fromEntries(spec.options.filter(k=>read('option-'+k)).map(k=>[k,read('option-'+k)]))
    void run(edit?'records/'+edit.id+'/edit':base+'records',{...command(reason),code,fields,options,
      due:read('due'),assignee:read('owner')||null,evidence:read('proof'),source:linked,version:edit?.version})
  }
  function work(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    void run(base+(task==='ticket'?'tickets':'operations'),{...Object.fromEntries(new FormData(e.currentTarget)),...command(task),action:task})
  }
  if(params.has("delivery"))return <main className="operations"><a href={"/operations.html?outlet="+encodeURIComponent(outlet)}>Operations</a><DeliveryDesk outlet={outlet}/></main>
  if(params.has("supply"))return <main className="operations"><a href={"/operations.html?outlet="+encodeURIComponent(outlet)}>Operations</a><SupplyDesk outlet={outlet}/></main>
  if(params.has("finance"))return <main className="operations"><a href={"/operations.html?outlet="+encodeURIComponent(outlet)}>Operations</a><FinanceDesk outlet={outlet}/></main>
  if(params.has("orders"))return <main className="operations"><a href={"/operations.html?outlet="+encodeURIComponent(outlet)}>Operations</a><OrderCenter outlet={outlet}/></main>
  return <main className="operations">
    <header><img src={logo} alt="Bimketha" width="52"/><div><b>Operations</b><small>Sandbox · {outlet} · {role||'Member'}</small></div>
      <span><a href={'/catalog.html?outlet='+encodeURIComponent(outlet)}>Store & sign-in</a></span></header>
    <p role="status">{message}</p>
    {["manager","reviewer"].includes(role)&&<p><a href={"/partners.html?staff=1&outlet="+encodeURIComponent(outlet)}>Partner operations</a></p>
    }
    {["manager","reviewer","cashier"].includes(role)&&<p><a href={"/admin.html?pos&outlet="+encodeURIComponent(outlet)}>Point of sale</a></p>}
    {["manager","warehouse","reviewer","driver","cashier"].includes(role)&&<p><a href={"/operations.html?delivery&outlet="+encodeURIComponent(outlet)}>Delivery desk</a></p>}
    {["manager","warehouse","reviewer"].includes(role)&&<p><a href={"/operations.html?supply&outlet="+encodeURIComponent(outlet)}>Supply desk</a></p>}
    {import.meta.env.MODE==="api"&&["manager","editor"].includes(role)&&<p><a href={"/admin.html?catalog&outlet="+encodeURIComponent(outlet)}>Catalog editor</a></p>}
    {import.meta.env.MODE==="api"&&["manager","editor","reviewer"].includes(role)&&<a href={"/admin.html?access&outlet="+encodeURIComponent(outlet)}>Staff &amp; approvals</a>}
    {specs.length>0&&<>
      <h1>Workspace records</h1>
      <p><a href={"/operations.html?orders&outlet="+encodeURIComponent(outlet)}>Order command center</a></p>
      <p><a href={"/operations.html?finance&outlet="+encodeURIComponent(outlet)}>Finance desk</a></p>
      {import.meta.env.MODE==='api'&&<a href={'/?account&memberStaff&outlet='+encodeURIComponent(outlet)}>Membership review</a>}
      {import.meta.env.MODE==='api'&&<a href={'/admin.html?studio&outlet='+encodeURIComponent(outlet)}>Content editor</a>}
      <label>Workspace<select value={code} onChange={e=>{setCode(e.target.value);setSource('');setRows([]);setSources([]);setEdit(undefined);setHistory([]);setReason('')}}>
        {specs.map(s=><option key={s.code} value={s.code}>{s.code} · {s.title}</option>)}</select></label>
      <div className="bar"><button onClick={()=>reload(n=>n+1)}>Refresh</button>
        {manager&&spec&&<a href={apiUrl(base+'records.csv?code='+code).href}>Export CSV</a>}
        <label>Reason<input value={reason} maxLength={80} onChange={e=>setReason(e.target.value)}/></label>
      </div>
    </>}
    <fieldset disabled={busy}>
    {spec&&<div className={manager?'columns':''}>
      {manager&&<section><h2>{edit?'Revise draft':'New record'}</h2><p>{spec.task}</p>
        {spec.lookup&&<label>Source<select value={source} onChange={e=>setSource(e.target.value)}>
          <option value="">Manual entry</option>{sources.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label>}
        <form key={[code,source,edit?.id,refresh].join('/')} onSubmit={save}>
          {spec.fields.map(({label,options,kind,required})=><label key={label}>{label}
            {options?<select name={'value-'+label} required={required} defaultValue={edit?.fields[label]||''}><option value="">Select</option>{options.map(o=><option key={o}>{o}</option>)}</select>:
            <input name={'value-'+label} required={required} maxLength={180} readOnly={linked?.fields[label]!=null}
              defaultValue={linked?.fields[label]??edit?.fields[label]??''} type={['date','time'].includes(kind)?kind:'text'} placeholder={kind}/>}</label>)}
          {spec.options.map(k=><label key={k}>{k}<input name={'option-'+k} defaultValue={edit?.options[k]} placeholder={k==='consent'?'Confirmed':k}/></label>)}
          <label>Assigned to<select name="owner" defaultValue={edit?.assignee||me}>{team.map(t=><option key={t.account} value={t.account}>{t.name} · {t.role}</option>)}</select></label>
          <label>Due date<input required type="date" name="due" defaultValue={edit?.due}/></label>
          <label>Evidence · {spec.proof}<input name="proof" defaultValue={edit?.evidence}/></label>
          <button className="solid" disabled={!reason.trim()}>Save draft</button>
          {edit&&<button type="button" onClick={()=>{setEdit(undefined);setSource('')}}>Cancel edit</button>}
        </form>
      </section>}
      <section><h2>Review queue</h2>{!rows.length&&<p>No records for this workspace.</p>}
      {rows.map(r=>{
        const own=r.maker===me
        const actions=own&&r.state==='draft'?['submit','archive']:r.state==='submitted'&&!own&&[r.maker,me].includes(r.assignee)?['approve','reject']:
          r.state==='approved'&&spec.action&&(code==='UX-09-008'?me===r.reviewer:own)?['apply',...(own?['archive']:[])]:
          own? r.state==='archived'?['restore']:r.state==='submitted'?['withdraw']:['archive']:[]
        return <details key={r.id}><summary>{r.state} · v{r.version} · {r.due}</summary>
          <small>{r.id} · Assigned to {r.assignee}</small><p>{r.assessment.summary}</p>
          <List values={{...r.fields,...r.options,Evidence:r.evidence,Source:r.source?.label||'Manual',Result:r.result||'—'}}/>
          <div className="bar">
            {own&&['draft','rejected'].includes(r.state)&&<button onClick={()=>{setEdit(r);setSource(r.source?.id||'')}}>Edit</button>}
            {actions.map(a=>{
              const review=['approve','reject'].includes(a)
              return <button key={a} disabled={!reason.trim()||(a==='submit'&&!r.assessment.allowed)}
                onClick={()=>run('records/'+r.id+'/'+(review?'review':a),{...command(reason),version:r.version,decision:review?a:undefined})}>{a}</button>})}
            <button onClick={()=>request<Event[]>('records/'+r.id+'/history').then(setHistory).catch(()=>setMessage('History unavailable'))}>History</button>
          </div>
          {history.filter(h=>h.snapshot.id===r.id).map(h=><details key={h.at}><summary>{h.action} · {h.reason}</summary><small>{h.at} · {h.actor}</small><List values={{...h.snapshot.fields,...h.snapshot.options,Evidence:h.snapshot.evidence}}/></details>)}
        </details>})}</section>
    </div>}
    {manager&&<Dispatch key={refresh} base={base}/>}
    {me&&<section id="support"><h2>Support{manager?' & operations':''}</h2>
      <form onSubmit={work} key={task+refresh}>
        {manager&&<label>Task<select value={task} onChange={e=>setTask(e.target.value)}>{Object.keys(tasks).map(k=><option key={k}>{k}</option>)}</select></label>}
        {tasks[task].map(k=><label key={k}>{k}{k==='employee'?<select required name={k}>{items.filter(i=>i.kind==='employee'&&i.state==='active').map(i=><option key={i.id} value={i.id}>{i.reference}</option>)}</select>:
          <input required name={k} type={k==='day'?'date':k==='month'?'month':'text'}/>}</label>)}
        <button className="solid">Create {task}</button>
      </form>
      {tickets.map(t=><p key={t.id}>{t.details.subject} · {t.details.response||t.state}</p>)}
      {items.map(i=><details key={i.id}><summary>{i.kind} · {i.reference} · {i.state}</summary>
        <List values={{...i.details,'Amount (LKR)':i.amount,Remaining:i.remaining}}/>
        {(choices[i.kind]||[]).filter(a=>['approve','deny'].includes(a)?i.state==='pending'&&i.maker!==me:
          manager&&i.state===({hire:'pending',exit:'active',post:'approved'} as Fields)[a]||
          manager&&['present','absent'].includes(a)&&i.state==='planned').map(a=>
          <button key={a} disabled={!reason.trim()} onClick={()=>run(base+'operations',{...command(reason),action:a,item:i.id,version:i.version})}>{a}</button>)}
      </details>)}
    </section>}
    </fieldset>
  </main>
}
createRoot(document.getElementById('root')!).render(<Operations/>)
