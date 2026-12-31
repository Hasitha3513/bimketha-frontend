import {useEffect,useState} from 'react'

export type Item={slug:string;sku:string;price:string;units:number;revision:string}
type Summary={lines:string[];due:string}
// Some embedded browsers expose BroadcastChannel but disable it by policy.
function channel(id:string){
  try{return new BroadcastChannel('pos.display.'+id)}catch{return null}
}

function isSummary(value:unknown):value is Summary{
  return !!value&&typeof value==='object'&&'lines' in value&&'due' in value&&
    Array.isArray(value.lines)&&value.lines.length<=1000&&
    value.lines.every(s=>typeof s==='string'&&s.length<=256)&&
    typeof value.due==='string'&&/^\d+\.\d{2}$/.test(value.due)
}


export function DisplayLink({id,items,total}:{id:string;items:Item[];total:number}){
  const [supported,available]=useState(true)
  useEffect(()=>{
    const bus=channel(id)
    if(!bus){available(false);return}
    const send=()=>bus.postMessage({lines:items.map(i=>i.sku+' × '+i.units+' · LKR '+(Number(i.price)*i.units).toFixed(2)),due:total.toFixed(2)})
    bus.onmessage=e=>{if(e.data==='ready')send()}
    const clear=()=>bus.postMessage(null)
    const ping=window.setInterval(send,5000)
    window.addEventListener('pagehide',clear)
    send()
    return ()=>{window.clearInterval(ping);window.removeEventListener('pagehide',clear);clear();bus.close()}
  },[id,items,total])
  if(!supported)return <span>Customer display unavailable. Use two windows in the same supported browser profile.</span>
  return <a target="_blank" rel="noopener" href={'/pos.html?display='+id}>Customer display</a>
}

export function Display({id}:{id:string}){
  const [summary,set]=useState<Summary|null>(null)
  const [supported,available]=useState(true)
  useEffect(()=>{
    const bus=channel(id)
    if(!bus){available(false);return}
    let expiry:number
    bus.onmessage=e=>{
      if(e.data==='ready')return
      clearTimeout(expiry)
      set(isSummary(e.data)?e.data:null)
      expiry=window.setTimeout(()=>set(null),20000)
    }
    bus.postMessage('ready')
    return ()=>{clearTimeout(expiry);bus.close()}
  },[id])
  return <main><h1>BIMKETHA</h1><section aria-live="polite">
    {!supported?<p>Customer display unavailable in this browser. Open POS in a browser that supports BroadcastChannel.</p>:summary?.lines.length?<>{summary.lines.map((line,i)=><p key={i}>{line}</p>)}<h2>Due · LKR {summary.due}</h2></>:<p>Waiting for a sale</p>}
  </section></main>
}

type Pack={sku:string;slug:string;price:string;name:string;available:number;revision:string;codes:string[]}
export function Scanner({packs,add,disabled}:{packs:Pack[];add:(item:Item)=>void;disabled:boolean}){
  const [message,say]=useState('')
  const [tab,allowTab]=useState(false)
  return <form onSubmit={event=>{
    event.preventDefault()
    if(disabled)return
    const input=event.currentTarget.elements.namedItem('barcode') as HTMLInputElement
    const raw=input.value.trim()
    let code=raw
    if(/^https?:/i.test(raw)){
      try{
        const values=new URL(raw).searchParams.getAll('batch')
        code=values.length===1?values[0].trim():''
      }catch{code=''}
    }
    input.focus()
    input.select()
    const matches=code?packs.filter(p=>[p.sku,...p.codes].some(c=>c.trim().toUpperCase()===code.toUpperCase())):[]
    if(matches.length!==1||matches[0].available<=0){say('Unknown, ambiguous or unavailable pack');return}
    const {slug,sku,price,revision}=matches[0]
    add({slug,sku,price,revision,units:0})
    input.value='';say('')
  }}>
    <label>Scan SKU or batch<input autoComplete="off" name="barcode" required disabled={disabled}
      autoCapitalize="none" spellCheck={false} enterKeyHint="go"
      onKeyDown={e=>{
        if(e.nativeEvent.isComposing)return
        if(e.key==='Enter'&&e.repeat)e.preventDefault()
        if(tab&&e.key==='Tab'&&!e.shiftKey&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&e.currentTarget.value.trim()){
          e.preventDefault()
          e.currentTarget.form?.requestSubmit()
        }
      }}/></label>
    <button disabled={disabled}>Add scan</button>
    <label><input type="checkbox" checked={tab} onChange={e=>allowTab(e.target.checked)}/>Scanner ends with Tab</label>{message&&<p role="alert">{message}</p>}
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
