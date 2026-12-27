import {useEffect,useState} from 'react'
import {request} from '../../shared/api'
import './center.css'

type Activity={id:string;outlet:string;state:string;total:string;payment:string;fulfillment:string;refund:string|null;history:{at:string;source:string;state:string}[]}
type Row=Activity & {context:string;issues:string[];notes:{version:number;reason:string;action:string;at:string}[];review:string;units:number;gift:boolean}

function Timeline({item}:{item:Activity}){
  return <div className="orderActivity">
    <p>Order {item.id} · {item.outlet} · LKR {item.total}</p>
    <strong>{item.state} · Payment {item.payment} · Fulfillment {item.fulfillment}{item.refund?' · Refund '+item.refund:''}</strong>
    <ol>{item.history.map((h,i)=><li key={i}>{new Date(h.at).toLocaleString()} · {h.source} · {h.state}</li>)}</ol>
  </div>
}

export function OrderActivity({id}:{id:string}){
  const [item,show]=useState<Activity>()
  const [failed,fail]=useState(false)
  const [open,toggle]=useState(false)
  useEffect(()=>{
    if(!open)return
    const ctrl=new AbortController()
    show(undefined);fail(false)
    request<Activity>('orders/'+id+'/activity',undefined,ctrl.signal).then(show).catch(()=>{if(!ctrl.signal.aborted)fail(true)})
    return ()=>ctrl.abort()
  },[open,id])
  return <details onToggle={e=>toggle(e.currentTarget.open)}><summary>Order timeline</summary>
    {failed?'Close and reopen to retry.':item?<Timeline item={item}/>: 'Loading…'}
  </details>
}

export function OrderCenter({outlet}:{outlet:string}){
  const path='outlets/'+encodeURIComponent(outlet)+'/order-center'
  const [rows,display]=useState<Row[]>()
  const [kind,filter]=useState('all')
  const [page,move]=useState(0)
  const [order,search]=useState('')
  const [revision,refresh]=useState(0)
  const [busy,wait]=useState(false)
  const [error,warn]=useState('')
  useEffect(()=>{
    const ctrl=new AbortController()
    display(undefined);warn('')
    const q=new URLSearchParams({kind,page:String(page)})
    if(order)q.set('order_id',order)
    request<Row[]>(path+'?'+q,undefined,ctrl.signal).then(display)
      .catch(()=>{if(!ctrl.signal.aborted)warn('Cannot load orders. Check the ID and outlet access.')})
    return ()=>ctrl.abort()
  },[path,page,kind,order,revision])
  async function decide(row:Row,action:string,reason:string){
    if(busy)return
    wait(true);warn('')
    try{
      await request(path+'/'+row.id,{action,key:crypto.randomUUID(),version:row.notes.length,context:row.context,reason})
      refresh(n=>n+1)
    }catch{warn('Review not confirmed. Refresh to check the order and permissions.')}
    finally{wait(false)}
  }
  return <div className="orderCenter">
    <h1>Order command center</h1>
    <p>{outlet} · Review notes do not change payment, inventory or delivery.</p>
    <form onSubmit={e=>{e.preventDefault();search(String(new FormData(e.currentTarget).get('order')).trim());move(0);refresh(n=>n+1)}}>
      <label>Queue<select value={kind} onChange={e=>{filter(e.target.value);move(0)}}>
        {['all','pending','paid','closed','exceptions'].map(k=><option key={k}>{k}</option>)}
      </select></label>
      <label>Order ID<input name="order" placeholder="All orders"/></label><button>Find orders</button>
    </form>
    {error&&<p role="alert">{error}</p>}
    {rows?.length===0&&<p>No matching orders.</p>}
    {rows?.map(r=>{
      const action=r.review==='open'?'acknowledge':r.review==='acknowledged'?'resolve':'flag'
      return <article key={r.id}>
        <p>{r.units} units {r.gift?'· Gift':''} · Review {r.review} {r.issues.join(', ')}</p>
        <Timeline item={r}/>
        {r.notes.map(n=><p key={n.version}>{new Date(n.at).toLocaleString()} · {n.action} · {n.reason}</p>)}
        <form key={r.notes.length} onSubmit={e=>{e.preventDefault();void decide(r,action,String(new FormData(e.currentTarget).get('reason')) )}}>
          <label>Review reason<input name="reason" required maxLength={80}/></label>
          <button disabled={busy}>{action}</button>
        </form>
      </article>
    })}
    <button disabled={!page} onClick={()=>move(page-1)}>Previous</button> Page {page+1} <button disabled={rows?.length!==25} onClick={()=>move(page+1)}>Next</button>
  </div>
}
