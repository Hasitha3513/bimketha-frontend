import { useState, type FormEvent } from 'react'
import { ApiError, request } from '../../shared/api'
import type { Profile } from './Login'
import { problem } from './problem'

type Device={id:string;device:string;current:boolean;expires:string}
type Contact={id:string;kind:string;masked:string}
export type Ticket={id:string;account:string;kind:string;reference:string;state:string;outlet:string}
const outlet=new URLSearchParams(location.search).get('outlet')||'hq'

export function Security({profile,update}:{profile:Profile;update:(p:Profile)=>void}){
  const [sessions,devices]=useState<Device[]>([])
  const [contacts,links]=useState<Contact[]>([])
  const [cases,tickets]=useState<Ticket[]>([])
  const [message,show]=useState('')
  const [busy,wait]=useState(false)
  const [sent,challenge]=useState(false)
  async function run(action?:()=>Promise<unknown>){
    if(busy)return
    wait(true);show('')
    try{
      if(action)await action()
      const [me,d,l,c]=await Promise.all([request<Profile>('auth/me'),request<Device[]>('auth/sessions'),request<Contact[]>('auth/links'),request<Ticket[]>('auth/requests')])
      if(me.id!==profile.id){location.reload();return}
      update(me);devices(d);links(l);tickets(c)
      if(action)show('Confirmed by server')
    }catch(e){
      devices([]);links([]);tickets([])
      show(e instanceof ApiError&&e.status===401?'Invalid code or expired session.':problem(e))
    }finally{wait(false)}
  }
  function submit(fn:(data:Record<string,FormDataEntryValue>)=>Promise<unknown>){
    return (e:FormEvent<HTMLFormElement>)=>{
      e.preventDefault()
      const values=Object.fromEntries(new FormData(e.currentTarget))
      void run(()=>fn(values))
    }
  }
  return <details onToggle={e=>{if(e.currentTarget.open)void run()}}>
    <summary>Profile &amp; security</summary>
    <p>{profile.email} · {profile.id}</p>
    {profile.memberships.map(m=><p key={m.outlet}>{m.outlet} · {m.role} · {new Date(m.expires).toLocaleString()}</p>)}
    <p role="status">{message}</p>
    <fieldset disabled={busy}>
      <form key={profile.version} onSubmit={submit(data=>request('auth/me',{...data,version:profile.version},undefined,'PATCH'))}>
        <label>Display name<input name="name" defaultValue={profile.name} maxLength={80} required/></label>
        <button>Save profile</button></form>
      <h3>Signed-in devices</h3>
      {sessions.map(s=><p key={s.id}>{s.device} · expires {new Date(s.expires).toLocaleString()} {s.current?'Current session':
        <button onClick={()=>run(()=>request('auth/sessions/'+s.id,undefined,undefined,'DELETE'))}>Revoke session</button>}</p>)}
      <h3>Linked email &amp; mobile</h3>
      <small>Verify ownership only. Sign in with your primary email.</small>
      {contacts.map(l=><p key={l.id}>{l.kind} · {l.masked} <button onClick={()=>run(()=>request('auth/links/'+l.id,undefined,undefined,'DELETE'))}>Unlink {l.kind}</button></p>)}
      {sent?<form onSubmit={submit(async data=>{await request('auth/links/verify',data);challenge(false)})}>
        <label>Contact code<input required name="code" inputMode="numeric" pattern="[0-9]{10}" autoComplete="one-time-code"/></label>
        <button>Verify contact</button><button type="button" onClick={()=>challenge(false)}>Cancel</button>
      </form>:<form onSubmit={submit(async data=>{await request('auth/links/challenge',data);challenge(true)})}>
        <label>Secondary email or mobile<input required name="destination" placeholder="+94… or email"/></label><button>Send contact code</button></form>}
      <h3>Verification &amp; privacy requests</h3>
      <small>Submit an evidence reference only. Review does not erase or export data.</small>
      <form onSubmit={submit(data=>request('auth/requests',{...data,outlet}))}>
        <select name="kind" aria-label="Request type"><option value="verification">Identity verification</option>
          <option value="privacy-access">Data access</option><option value="privacy-correction">Correction</option><option value="privacy-erasure">Erasure review</option></select>
        <label>Reference UUID<input required name="reference" maxLength={36}/></label><button>Submit request</button>
      </form>
      {cases.map(c=><p key={c.id}>{c.outlet} · {c.kind} · {c.reference} · {c.state}</p>)}
      <button onClick={()=>run()}>Refresh profile</button>
    </fieldset>
  </details>
}
