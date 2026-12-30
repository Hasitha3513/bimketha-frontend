import { problem } from './problem'
import { useEffect, useState, type FormEvent } from 'react'
import { ApiError, request } from '../../shared/api'
import { Security } from './Security'
import './identity.css'

export type Profile = {id:string; name:string; email:string; version:number; memberships:{outlet:string;role:string;assigned?:string[];access?:Record<string,string>;expires:string}[]}
const locale = new URLSearchParams(location.search).get('locale')
const t = (en:string,si:string,ta:string) => locale==='si'?si:locale==='ta'?ta:en
const labels = {
  login:t('Sign in','පිවිසෙන්න','உள்நுழை'),
  register:t('Register','ලියාපදිංචි වන්න','பதிவு'),
  recover:t('Recover account','ගිණුම යළි ලබාගන්න','கணக்கை மீட்கவும்'),
}
type Purpose = keyof typeof labels
export function Login({refresh,identify}:{refresh:()=>void;identify:(id:string)=>void}) {
  const [user,setUser]=useState<Profile>()
  const [purpose,choose]=useState<Purpose>('login')
  const [email,setEmail]=useState('')
  const [error,fail]=useState('')
  const [busy,wait]=useState(true)
  useEffect(()=>{
    const controller=new AbortController()
    request<Profile>('auth/me',undefined,controller.signal).then(p=>{setUser(p);identify(p.id)})
      .catch(e=>{if(!controller.signal.aborted){if(e.status===401)identify('');else fail(problem(e))}})
      .finally(()=>{if(!controller.signal.aborted)wait(false)})
    return ()=>controller.abort()
  },[])
  useEffect(()=>{
    if(!user)return
    const active=user.id
    const check=async()=>{
      if(document.hidden)return
      try{
        const current=await request<Profile>('auth/me')
        if(current.id!==active)location.reload()
      }catch(err){
        if(err instanceof ApiError&&err.status===401)location.reload()
      }
    }
    document.addEventListener('visibilitychange',check)
    return ()=>document.removeEventListener('visibilitychange',check)
  },[user])
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(busy)return
    const values=Object.fromEntries(new FormData(e.currentTarget))
    wait(true);fail('')
    try{
      if(email){
        const profile=await request<Profile>('auth/verify',{email,code:values.code})
        setUser(profile);identify(profile.id);setEmail('');refresh()
      }else{
        await request('auth/challenge',{purpose,...values})
        setEmail(String(values.email))
      }
    }catch(err){
      fail(err instanceof ApiError&&err.status===401?'Invalid or expired code. Request a new one.':problem(err))
    }finally{wait(false)}
  }
  async function leave(switching:boolean){
    wait(true);fail('')
    try{
      await request('auth/logout',{})
    }catch(err){
      if(!(err instanceof ApiError&&err.status===401)){fail(problem(err));wait(false);return}
    }
    // Discard mounted account state before another account can authenticate.
    document.getElementById('root')!.hidden=true
    const query=new URLSearchParams(location.search)
    const next=new URL(location.pathname,location.origin)
    for(const key of ['outlet','locale'])if(query.has(key))next.searchParams.set(key,query.get(key)!)
    if(switching)next.searchParams.set('switch','1')
    location.replace(next)
  }
  return <div className="identity">
    {user?<><nav>{user.name}
      <button disabled={busy} onClick={()=>leave(true)}>Switch account</button>
      <button disabled={busy} onClick={()=>leave(false)}>{t('Sign out','ඉවත් වන්න','வெளியேறு')}</button></nav>
      <Security profile={user} update={setUser}/></>:
      <form onSubmit={submit} key={purpose+email}>
        {email?<><span>Code sent to {email}</span><input name="code" autoComplete="one-time-code" required placeholder={t('Email code','ඊමේල් කේතය','மின்னஞ்சல் குறியீடு')}/></>:<>
          <select aria-label="Account action" value={purpose} disabled={busy} onChange={e=>{choose(e.target.value as Purpose);fail('')}}>
            {Object.entries(labels).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select>
          {purpose==='register'&&<input name="name" aria-label="Full name" placeholder="Full name" required maxLength={80}/>}
          {purpose==='recover'&&<small>Verification signs out every previous session.</small>}
          <input name="email" type="email" autoComplete="email" required placeholder={t('Email','ඊමේල්','மின்னஞ்சல்')}/></>}
        <button disabled={busy}>{email?t('Verify','තහවුරු කරන්න','சரிபார்'):labels[purpose]}</button>
        {email&&<button disabled={busy} type="button" onClick={()=>{setEmail('');fail('')}}>Cancel</button>}
      </form>}
    {error&&<p role="alert">{error}</p>}
  </div>
}
