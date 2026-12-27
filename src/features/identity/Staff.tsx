import { createRoot } from 'react-dom/client'
import { useState, useEffect, type FormEvent } from 'react'
import { request } from '../../shared/api'
import type { Profile } from './Login'
import { problem } from './problem'
import type { Ticket } from './Security'
import '../pos/register.css'
import '../records/operations.css'

type Staff={id:string;account:string;role:string;name:string;expires:string}
type Event={id:string;actor:string;target:string;action:string;reason:string;at:string}
type Revision={id:string;author:string;version:number;content:string;reviewer:string|null;approved_by:string|null;deadline:string|null}
type View={user:Profile;role:string;team:Staff[];events:Event[];history:Revision[];cases:Ticket[]}
const params=new URLSearchParams(location.search)
const outlet=params.get('outlet')||'hq'
const key=params.get('policy')||'access'
const base='outlets/'+encodeURIComponent(outlet)+'/'
const policy=base+'policies/'+encodeURIComponent(key)
const queue='auth/reviews/'+encodeURIComponent(outlet)
async function load():Promise<View>{
  const user=await request<Profile>('auth/me')
  const role=user.memberships.find(m=>m.outlet===outlet)?.role||''
  const manager=role==='manager'
  const [history,team,events,cases]=await Promise.all([
    request<Revision[]>(policy),manager?request<Staff[]>(base+'staff'):[],
    manager?request<Event[]>(base+'audit'):[],manager||role==='reviewer'?request<Ticket[]>(queue):[],
  ])
  return {user,role,team,events,history,cases}
}
function StaffAccess(){
  const [view,setView]=useState<View>()
  const [reason,edit]=useState('')
  const [message,show]=useState('Loading…')
  const [busy,wait]=useState(true)
  useEffect(()=>{load().then(v=>{setView(v);show('Ready')}).catch(e=>show(problem(e))).finally(()=>wait(false))},[])
  const manager=view?.role==='manager'
  const latest=view?.history[0]
  async function save(path:string,data:object){
    if(!reason.trim()||busy)return
    wait(true)
    try{
      await request(path,{...data,reason})
      setView(await load());edit('');show('Confirmed by server')
    }catch(e){
      show(problem(e))
      try{setView(await load())}catch{setView(undefined)}
    }finally{wait(false)}
  }
  const form=(path:string,extra:object={})=>(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault()
    const data=Object.fromEntries(new FormData(e.currentTarget))
    for(const field of ['deadline','expires'])if(data[field])data[field]=new Date(String(data[field])).toISOString()
    void save(path,{...data,...extra})
  }
  return <main className="operations">
    <header><h1>Staff &amp; approvals</h1><span>{outlet} · {view?.role}</span>
      <a href={'/admin.html?outlet='+encodeURIComponent(outlet)}>Workspaces</a>
      <a href={'/?outlet='+encodeURIComponent(outlet)}>Store &amp; sign-in</a></header>
    <p role="status">{message}</p>
    <button onClick={()=>location.reload()}>Reload access</button>
    {view&&<>
      <form method="get" action="/admin.html"><input type="hidden" name="access" value="1"/><input type="hidden" name="outlet" value={outlet}/>
        <label>Policy key<input name="policy" pattern="[a-zA-Z0-9_\-]{1,64}" required defaultValue={key}/></label><button>Open policy</button></form>
      <label>Decision reason<input value={reason} maxLength={80} onChange={e=>edit(e.target.value)} placeholder="Required for every change"/></label>
      <fieldset disabled={busy||!reason.trim()}>
        {manager&&<section><h2>Outlet access</h2>
          <form onSubmit={form(base+'staff')}>
            <label>Account UUID<input name="account" required/></label>
            <label>Staff role<select name="role">{['cashier','reviewer','editor','warehouse','driver'].map(r=><option key={r}>{r}</option>)}</select></label>
            <label>Grant expires<input type="datetime-local" name="expires" required/></label>
            <button>Grant access</button></form>
          {view.team.map(m=><p key={m.id}>{m.name} · {m.role} · {m.account} · {new Date(m.expires).toLocaleString()} {m.role!=='manager'&&
            <button onClick={()=>save(base+'staff/'+m.id+'/revoke',{})}>Revoke {m.name}</button>}</p>)}</section>}
        <section><h2>Policy · {key}</h2>
          {(manager||view.role==='editor')&&<form key={latest?.id} onSubmit={form(policy,{version:latest?.version||0})}>
            <label>Policy text<textarea name="content" required maxLength={10000}/></label><button>Save revision</button></form>}
          {latest&&!latest.approved_by&&<>
            {manager&&<form onSubmit={form(policy+'/'+latest.id+'/delegate')}>
              <label>Delegate to<select name="reviewer" required>{view.team.filter(s=>s.role==='reviewer'&&s.account!==latest.author).map(m=><option key={m.id} value={m.account}>{m.name} · {m.account}</option>)}</select></label>
              <label>Decision deadline<input name="deadline" type="datetime-local" required/></label><button>Delegate review</button></form>}
            {view.role!=='editor'&&latest.author!==view.user.id&&(!latest.reviewer||latest.reviewer===view.user.id)&&
              <button onClick={()=>save(policy+'/'+latest.id+'/approve',{})}>Approve policy</button>}
          </>}
          {view.history.map(r=><p key={r.id}>v{r.version} · {r.content} · {r.approved_by?'Approved by '+r.approved_by:r.reviewer?'Assigned to '+r.reviewer+' until '+r.deadline:'Pending'}</p>)}
        </section>
        {view.role!=='editor'&&<section><h2>Identity &amp; privacy review</h2>
          {view.cases.map(c=><p key={c.id}>{c.kind} · {c.account} · {c.reference} · {c.state}
            {c.state==='pending'&&c.account!==view.user.id&&['approve','reject'].map(decision=>
              <button key={decision} onClick={()=>save(queue+'/'+c.id,{decision})}>{decision} request</button>)}</p>)}</section>}
      </fieldset>
      {manager&&<section><h2>Outlet audit</h2>{view.events.map(e=><p key={e.id}>{new Date(e.at).toLocaleString()} · {e.action} · {e.actor} → {e.target} · {e.reason}</p>)}</section>}
    </>}
  </main>
}
createRoot(document.getElementById('root')!).render(<StaffAccess/>)
