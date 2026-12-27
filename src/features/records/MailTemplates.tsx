import {useState,useEffect} from 'react'
import {request} from '../catalog/published'
import './notices.css'

const languages={en:'English',si:'සිංහල',ta:'தமிழ்'}
type Locale=keyof typeof languages
type Copy={subject:string;body:string}
type Content=Record<Locale,Copy>
type Entry={id:string;actor:string;draft_id:string;version:number;action:string;content:Content;reason:string;at:string}
type Desk={actor:string;role:string;defaults:Content;published:Entry|null;history:Entry[]}
const locales=Object.keys(languages) as Locale[]

export function MailTemplates({outlet}:{outlet:string}){
  const path='outlets/'+encodeURIComponent(outlet)+'/order-notices/email/templates'
  const [desk,setDesk]=useState<Desk>()
  const [copy,edit]=useState<Content>()
  const [reason,explain]=useState('')
  const [note,say]=useState('Loading…')
  const [preview,show]=useState<Copy>()
  const [locale,language]=useState<Locale>('en')
  const [state,choose]=useState('paid')
  const [busy,wait]=useState(false)
  const [pending,save]=useState<object>()
  const [page,move]=useState(0)
  useEffect(()=>{
    const ctrl=new AbortController()
    request<Desk>(path+'?page='+page,undefined,ctrl.signal).then(d=>{
      if(ctrl.signal.aborted)return
      setDesk(d);edit(d.history[0]?.content||d.defaults);say('Ready')
    }).catch(()=>{if(!ctrl.signal.aborted)say('Cannot load templates. Check staff access and reload.')})
    return ()=>ctrl.abort()
  },[path,page])
  if(!copy||!desk)return <main><p role="status">{note}</p></main>
  const top=desk.history[0]
  const manager=desk.role==='manager'
  const maker=desk.history.find(row=>row.id===top?.draft_id)?.actor===desk.actor
  const draftable=manager&&(!top||['publish','withdraw','reject','draft'].includes(top.action))
  async function submit(data:object){
    wait(true);save(data)
    try{
      const row=await request<Entry>(path,data)
      const next=await request<Desk>(path)
      setDesk(next);edit(next.history[0].content);save(undefined);explain('');show(undefined);say('Saved · '+row.action)
    }catch{say('Request unconfirmed. Retry or reload to check the latest revision.')}
    finally{wait(false)}
  }
  function action(name:string,text:string){
    return <button disabled={!reason.trim()} onClick={()=>submit({key:crypto.randomUUID(),action:name,
      version:top?.version||0,reason:reason.trim(),...(name==='draft'?{content:copy}:{})})}>{text}</button>
  }
  async function trial(){
    wait(true);show(undefined)
    try{show(await request<Copy>(path+'/preview',{content:copy,locale,state}));say('Preview ready')}
    catch{say('Preview unavailable. Check all three subjects and body placeholders.')}
    finally{wait(false)}
  }
  function go(index:number){setDesk(undefined);move(index);say('Loading…');show(undefined);explain('')}
  return <main className="notices templates">
    <a href={'?outlet='+encodeURIComponent(outlet)+'&staff=1'}>Staff controls</a>
    <h1>Order email templates</h1>
    <p>Sandbox · {outlet} · {desk.role} · Published {desk.published?'#'+desk.published.version:'default'}</p>
    <p role="status">{note}</p>
    {pending&&<button disabled={busy} onClick={()=>submit(pending)}>Retry original request</button>}
    <fieldset disabled={busy||!!pending}>
    {page===0&&<>
      <h2>{top?'Latest #'+top.version+' · '+top.action:'New template'}</h2>
      {top&&<p>{top.reason} · {top.actor}</p>}
      <p>Include {'{order_id}'} and {'{state}'} once each in every body. Use plain subjects. Saving a new revision affects future orders only after publication.</p>
      {locales.map(l=><section key={l}>
        <h3>{languages[l]}</h3>
        <label>Subject ({l})<input maxLength={80} readOnly={!draftable} value={copy[l].subject}
          onChange={e=>{edit({...copy,[l]:{...copy[l],subject:e.target.value}});show(undefined)}}/></label>
        <label>Body ({l})<textarea rows={3} maxLength={1200} readOnly={!draftable} value={copy[l].body}
          onChange={e=>{edit({...copy,[l]:{...copy[l],body:e.target.value}});show(undefined)}}/></label>
      </section>)}
      <nav><label>Preview language<select value={locale} onChange={e=>{language(e.target.value as Locale);show(undefined)}}>
        {locales.map(l=><option key={l} value={l}>{languages[l]}</option>)}</select></label>
      <label>Order state<select value={state} onChange={e=>{choose(e.target.value);show(undefined)}}>
        {['pending','paid','cancelled','expired','refunded'].map(s=><option key={s}>{s}</option>)}</select></label>
      <button onClick={trial}>Preview email</button></nav>
      {preview&&<article><strong>{preview.subject}</strong><pre>{preview.body}</pre></article>}
      <label>Template reason<input maxLength={80} value={reason} onChange={e=>explain(e.target.value)}/></label>
      <nav>
        {draftable&&action('draft','Save draft')}
        {draftable&&<button onClick={()=>{edit(desk.defaults);show(undefined)}}>Load defaults</button>}
        {manager&&maker&&top?.action==='draft'&&JSON.stringify(top.content)===JSON.stringify(copy)&&action('submit','Submit for review')}
        {top?.action==='submit'&&!maker&&<>{action('approve','Approve template')}{action('reject','Reject template')}</>}
        {manager&&top?.action==='approve'&&top.actor!==desk.actor&&action('publish','Publish to sandbox')}
        {manager&&['draft','submit','approve'].includes(top?.action)&&action('withdraw','Withdraw pending revision')}
      </nav>
    </>}
    <h2>Version history · Page {page+1}</h2>
    {desk.history.map(row=><details key={row.id}><summary>#{row.version} · {row.action} · {row.reason}</summary>
      <p>{row.at} · {row.actor}</p>
      {locales.map(l=><pre key={l}>{languages[l]} · {row.content[l].subject}{'\n'}{row.content[l].body}</pre>)}
      {!page&&draftable&&<button onClick={()=>{edit(row.content);show(undefined)}}>Load revision #{row.version}</button>}
    </details>)}
    <nav><button disabled={!page} onClick={()=>go(page-1)}>Previous</button>
      <button disabled={desk.history.length<25} onClick={()=>go(page+1)}>Next</button></nav>
    </fieldset>
  </main>
}
