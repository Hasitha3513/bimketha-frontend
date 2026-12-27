import {useEffect,useState} from 'react'

export type Item={slug:string;sku:string;price:string;units:number;revision:string}
type Summary={lines:string[];due:string}
const channel=(id:string)=>new BroadcastChannel('pos.display.'+id)

export function DisplayLink({id,items,total}:{id:string;items:Item[];total:number}){
  useEffect(()=>{
    if(typeof BroadcastChannel==='undefined')return
    const bus=channel(id)
    const send=()=>bus.postMessage({lines:items.map(i=>i.sku+' × '+i.units+' · LKR '+(Number(i.price)*i.units).toFixed(2)),due:total.toFixed(2)})
    bus.onmessage=e=>{if(e.data==='ready')send()}
    const clear=()=>bus.postMessage(null)
    window.addEventListener('pagehide',clear)
    send()
    return ()=>{window.removeEventListener('pagehide',clear);clear();bus.close()}
  },[id,items,total])
  return <a target="_blank" rel="noopener" href={'/pos.html?display='+id}>Customer display</a>
}

export function Display({id}:{id:string}){
  const [summary,set]=useState<Summary|null>(null)
  useEffect(()=>{
    if(typeof BroadcastChannel==='undefined')return
    const bus=channel(id)
    bus.onmessage=e=>{if(e.data!=='ready')set(e.data)}
    bus.postMessage('ready')
    return ()=>bus.close()
  },[id])
  return <main><h1>BIMKETHA</h1><section aria-live="polite">
    {summary?.lines.length?<>{summary.lines.map((line,i)=><p key={i}>{line}</p>)}<h2>Due · LKR {summary.due}</h2></>:<p>Waiting for a sale</p>}
  </section></main>
}

type Pack={sku:string;slug:string;price:string;name:string;available:number;revision:string;codes:string[]}
export function Scanner({packs,add,disabled}:{packs:Pack[];add:(item:Item)=>void;disabled:boolean}){
  const [message,say]=useState('')
  return <form onSubmit={event=>{
    event.preventDefault()
    const input=event.currentTarget.elements.namedItem('barcode') as HTMLInputElement
    let code=input.value.trim()
    try{code=new URL(code).searchParams.get('batch')||''}catch{/* plain barcode */}
    const matches=packs.filter(p=>[p.sku,...p.codes].some(c=>c.toUpperCase()===code.toUpperCase()))
    input.select()
    if(matches.length!==1||!matches[0].available){say('Unknown, ambiguous or unavailable pack');return}
    const {slug,sku,price,revision}=matches[0]
    add({slug,sku,price,revision,units:0})
    input.value='';say('')
  }}>
    <label>Scan SKU or batch<input autoComplete="off" name="barcode" required maxLength={512}/></label>
    <button disabled={disabled}>Add scan</button>{message&&<p role="alert">{message}</p>}
  </form>
}

// No business commands, queue, drawer or receipt history in this component.
export function Training({packs,exit}:{packs:Pack[];exit:()=>void}){
  const [items,set]=useState<Item[]>([])
  const [last,say]=useState('')
  const total=items.reduce((sum,i)=>sum+Math.round(Number(i.price)*100),0)/100
  const add=(i:Item)=>{set([...items,i]);say('')}
  return <main><h1>Training mode</h1><p>Practice only · Nothing is posted or saved</p>
    <Scanner packs={packs} disabled={false} add={add}/>
    <div className="packs">{packs.map(p=><button key={p.slug+p.sku} disabled={!p.available} onClick={()=>add({...p,units:1})}>{p.name} · {p.sku}</button>)}</div>
    <section><h2>{items.length} packs · LKR {total.toFixed(2)}</h2>
      <button disabled={!items.length} onClick={()=>{say('Practice receipt · LKR '+total.toFixed(2));set([])}}>Practice payment</button>
      <p role="status">{last}</p></section>
    <button onClick={exit}>Exit training</button>
  </main>
}
