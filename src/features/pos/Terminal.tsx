import {useState} from 'react'
import { read, save } from '../../shared/storage'
import {availableUnits,journal,sell} from '../inventory/stock'
import {money,photo,useSearch} from '../admin/ui'
export function Terminal(){
 const content=window.BimContent,items=content.products,stock=availableUnits(content)
 const shift=read('shift',0),held=read<Record<string,number>|null>('held',null)
 const {input,matches}=useSearch('Search name or batch')
 const [cart,update]=useState<Record<string,number>>(()=>read('terminal',{})),[cash,set]=useState(''),[message,notify]=useState('')
 const rows=Object.entries(cart),last=journal().find(t=>t.sale)
 const total=rows.reduce((t,[key,n])=>t+n*(items[+key]?.price||0),0)
 function replace(next:Record<string,number>){update(next);save('terminal',next)}
 function change(i:number,n:number){
   if(n>stock[i]&&n>(cart[i]||0)){notify('Insufficient stock.');return}
   const next={...cart};if(n<1)delete next[i];else next[i]=n
   notify('');replace(next)
 }
 function charge(){
   try{const entry=sell(content,cart,+cash);replace({});set('');notify('Receipt '+entry.id+' · Change '+money(+cash-total))}
   catch(e){notify(String(e))}
 }
 return <>
   <div className="tools">{input}<button disabled={!!shift&&!!(rows.length||held)} onClick={()=>save('shift',shift?0:Date.now())}>{shift?'Close shift':'Open shift'}</button>
   <span className="tag">{shift?'Shift open':'Shift closed'}</span></div>
   <div className="split"><div className="tiles">{items.map((p,i)=>p.hidden||!matches(p.name.join(' ')+(content.club.lots[i]?.code||''))?null:
    <button key={i} disabled={!shift||stock[i]<=0||content.club.lots[i]?.status==='hold'} onClick={()=>change(i,(cart[i]||0)+1)}>
    <img src={photo(p.img)} alt=""/>{p.name[0]}<small>{money(p.price)} · {stock[i]} in stock</small></button>)}</div>
   <div><section className="panel"><h2>Counter sale</h2><p className="muted">Catalog prices · simulated cash</p>
   {rows.map(([key,n])=><div className="line" key={key}>{items[+key]?.name[0]||'Unavailable product'}
     <div className="actions"><button onClick={()=>change(+key,n-1)}>−</button>{n}<button onClick={()=>change(+key,n+1)}>+</button></div></div>)}
   <div className="line"><b>Total</b><b>{money(total)}</b></div>
   <label>Cash received<input type="number" min={0} value={cash} onChange={e=>set(e.target.value)}/></label>
   <div className="actions">
    <button disabled={!shift||!rows.length} onClick={()=>replace({})}>Clear</button>
    <button disabled={!shift||(held?!!rows.length:!rows.length)} onClick={()=>{save('held',held?null:cart);replace(held||{})}}>{held?'Resume bill':'Hold'}</button>
    <button className="primary" disabled={!shift||!rows.length||+cash<total} onClick={charge}>Complete sale</button>
   </div><p role="status">{message}</p></section>
   {last&&<article className="panel receipt"><h2>Receipt · {last.id}</h2>
     {Object.entries(last.units).map(([i,n])=><p key={i}>{items[+i]?.name[0]||'SKU '+(+i+1)} × {-n} · {money(-n*(last.prices?.[i]||0))}</p>)}
     <b>{money(last.sale!)}</b><p>Cash {money(last.paid!)} · Change {money(last.paid!-last.sale!)}</p><button onClick={()=>print()}>Print receipt</button></article>}</div></div>
 </>
}
