import {useState} from 'react'
import {journal,pack} from '../inventory/stock'
import {Grid} from '../admin/ui'
export function Packaging(){
 const items=window.BimContent.products
 const [message,notify]=useState(''),[sku,choose]=useState(0)
 const [weight,weigh]=useState(10000),[count,change]=useState(20),[size,resize]=useState(100),[loss,waste]=useState(0)
 const left=weight-count*size-loss
 const batches=journal().filter(m=>m.batch)
 return <>
   <form className="panel" onSubmit={e=>{
     e.preventDefault()
     const f=new FormData(e.currentTarget)
     try{const m=pack(items.length,sku,String(f.get('from')).trim(),String(f.get('to')).trim(),weight,size,count,loss)
       notify(m.note+' · '+count+' units received')
       e.currentTarget.reset()
     }catch(err){notify(String(err))}
   }}>
     <h2>Convert bulk stock to finished packs</h2>
     <div className="form"><label>Product<select value={sku} onChange={e=>{choose(+e.target.value);resize(parseInt(items[+e.target.value].size)||100)}}>{items.map((p,i)=><option key={i} value={i}>{p.name[0]} · {p.size}</option>)}</select></label>
       <label>Source batch<input name="from" required maxLength={48}/></label>
       <label>Output batch<input name="to" required maxLength={48}/></label>
       <label>Input weight (g)<input type="number" value={weight} onChange={e=>weigh(+e.target.value)} min={1} required/></label>
       <label>Grams per pack<input type="number" value={size} onChange={e=>resize(+e.target.value)} min={1} required/></label>
       <label>Finished packs<input type="number" value={count} onChange={e=>change(+e.target.value)} min={1} required/></label>
       <label>Waste (g)<input type="number" value={loss} onChange={e=>waste(+e.target.value)} min={0} required/></label>
     </div>
     <div className="line"><b>{left<0?'Reduce output by '+(-left)+' g':left+' g remaining'}</b><button className="primary" disabled={left<0}>Record conversion</button></div>
     <p role="status">{message}</p>
   </form>
   <Grid head={['Source','Output batch','Input','Finished','Waste','Balance']}>{batches.map(({batch:b,id,units})=>{
     const n=Object.values(units)[0]
     return <tr key={id}><td>{b!.source}</td><td>{b!.output}</td><td>{b!.weight} g</td><td>{n} × {b!.size} g</td><td>{b!.loss} g</td><td>{b!.weight-n*b!.size-b!.loss} g</td></tr>
   })}</Grid>
 </>
}
