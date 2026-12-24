import {useState} from 'react'
import { advance, orders } from '../orders/fulfillment.ts'
import { customers } from '../account/profiles.ts'
import {money,Export,useSearch,Empty} from '../admin/ui'

export const stages=['Review payment','Confirmed','Dispatched','Delivered','Rejected']
export function webOrders(){return customers().flatMap(user=>orders(user).map(order=>({user,order})))}
export function Orders(){
 const {input,matches}=useSearch('Search ID or customer')
 const [stage,filter]=useState(-1),[message,notify]=useState('')
 const rows=webOrders().filter(({user,order})=>(stage===-1||stage===order.stage)&&matches([user.name,user.email,order.id].join(' ')))
 function change(ref:string,id:string,from:number,reject=false){
   if(reject&&!confirm('Reject payment for '+id+' and release reserved stock?'))return
   try{advance(ref,id,from,reject);notify(id+' · '+stages[reject?4:from+1])}catch(e){notify(String(e))}
 }
 return <>
   <div className="tools">{input}<select aria-label="Filter orders" value={stage} onChange={e=>filter(+e.target.value)}><option value={-1}>All stages</option>{stages.map((v,i)=><option key={v} value={i}>{v}</option>)}</select>
     <Export name="orders" rows={[[ 'Order','Customer','Stage','LKR' ],...rows.map(({user,order:o})=>[o.id,user.ref,stages[o.stage],o.amount])]}/></div>
   <p role="status">{message}</p>
   {!rows.length&&<Empty text="No matching orders. Complete a checkout in the shop to add an order."/>}
   {rows.map(({order:o,user:u})=><article className="panel" key={u.ref+o.id}>
     <div className="line"><h2>{o.id} · {u.name}</h2><span className="tag">{stages[o.stage]}</span></div>
     <p>{Object.entries(o.items).map(([i,n])=>(o.names?.[i]?.[0]||window.BimContent.products[+i]?.name[0]||'Item')+' × '+n).join(' · ')}</p>
     {o.gift?<p>Gift for {o.gift.recipient.name} · {o.gift.recipient.address} {o.gift.recipient.city}</p>:o.delivery&&<p>{[o.delivery.address,o.delivery.date,o.delivery.slot].filter(Boolean).join(' · ')}</p>}
     <div className="line"><b>{money(o.amount)}</b><div className="actions">{o.stage===0&&<button onClick={()=>change(u.ref,o.id,o.stage,true)}>Reject</button>}
     {o.stage<3&&<button className="primary" onClick={()=>change(u.ref,o.id,o.stage)}>{['Approve payment','Dispatch','Mark delivered'][o.stage]}</button>}</div></div>
   </article>)}
 </>
}
