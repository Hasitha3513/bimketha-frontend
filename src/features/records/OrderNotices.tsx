import {OrderMail} from './OrderMail'
import {useEffect, useState} from 'react'
import {request} from '../catalog/published'
import './notices.css'

type Notice = {
  id:string
  order_id:string
  state:string
  created:string
  read_at?:string|null
  failure?:string
  can_retry?:boolean
  attempts?:number
  cycle?:number
}

export function OrderNotices({outlet,staff}:{outlet:string;staff:boolean}) {
  const scope='?outlet='+encodeURIComponent(outlet)+(staff?'&staff=1':'')
  const base='outlets/'+encodeURIComponent(outlet)+'/order-notices'
  const [page,move]=useState(0)
  const [reload,refresh]=useState(0)
  const [rows,setRows]=useState<Notice[]>()
  const [busy,setBusy]=useState(false)
  const [message,say]=useState('')
  const [pending,save]=useState<{path:string;data:object}>()
  useEffect(()=>{
    const ctrl=new AbortController()
    request<Notice[]>(base+(staff?'/failed':'')+'?page='+page,undefined,ctrl.signal)
      .then(list=>{if(!ctrl.signal.aborted)setRows(list)})
      .catch(()=>{if(!ctrl.signal.aborted)say('Unable to load. Check access and refresh.')})
    return ()=>ctrl.abort()
  },[base,staff,page,reload])
  function load(index:number,text=''){
    save(undefined)
    say(text)
    setRows(undefined)
    move(index)
    refresh(n=>n+1)
  }
  async function submit(path:string,data:object){
    setBusy(true)
    save({path,data})
    try{
      await request(path,data)
      load(staff?0:page,staff?'Queued for delivery':'Marked as read')
    }catch{
      say('Request unconfirmed. Retry the same request or refresh to check the current state.')
    }finally{setBusy(false)}
  }
  return <main className="notices">
    <a href={scope}>Back to controls</a>
    <h1>{staff?'Failed order notifications':'Order inbox'}</h1>
    {!staff&&<OrderMail base={base+"/email"}/>}
    <p>Sandbox · {outlet} · Page {page+1}</p>
    <p role="status">{message||(!rows?'Loading…':rows.length?'':'No notifications on this page.')}</p>
    <nav>
      <button disabled={busy} onClick={()=>load(page)}>Refresh</button>
      <button disabled={busy||page===0} onClick={()=>load(page-1)}>Previous</button>
      <button disabled={busy||rows?.length!==25} onClick={()=>load(page+1)}>Next</button>
      {pending&&!busy&&<button onClick={()=>submit(pending.path,pending.data)}>Retry original request</button>}
    </nav>
    {rows?.map(row=><article key={row.id}>
      <h2>Order {row.state}</h2>
      <p>{row.order_id}</p>
      <time dateTime={row.created}>{new Date(row.created).toLocaleString()}</time>
      {staff?<form onSubmit={e=>{
        e.preventDefault()
        const reason=String(new FormData(e.currentTarget).get('reason')||'').trim()
        if(reason)void submit(base+'/'+row.id+'/retry',{key:crypto.randomUUID(),cycle:row.cycle,reason})
      }}>
        <p>{row.failure} · {row.attempts} attempts · Retry cycle {row.cycle}</p>
        {row.can_retry?<>
        <label>Review reason<input required maxLength={80} name="reason"/></label>
        <button disabled={busy||!!pending}>Requeue as manager</button></>:<p>Manager access required to requeue.</p>}
      </form>:row.read_at?<p>Read</p>:<button disabled={busy||!!pending}
        onClick={()=>submit(base+'/'+row.id+'/read',{})}>Mark as read</button>}
    </article>)}
  </main>
}
