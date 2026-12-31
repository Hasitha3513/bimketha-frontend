import {useEffect, useRef, useState} from 'react'
import {request} from '../../shared/api'

type Line = {
  source:{id:string;label:string;fields:Record<string,string>;version:string}
  closing:string|null
  unit:string|null
}
export type Selection = {line:Line;statement?:string}

function cents(value:string) {
  const [whole,fraction='']=value.replace('-','').split('.')
  return BigInt(whole+fraction.padEnd(2,'0')) * (value.startsWith('-')?-1n:1n)
}

export function PeriodReview({peers,path,code,reconcile,select,previous}:{
  peers:string[];path:string;code:string;reconcile:boolean;select:(value:Selection|null|undefined)=>void;previous?:string
}){
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Colombo'}).format(new Date())
  const [from,setFrom]=useState(previous?.split('/')[0]||today)
  const [end,setEnd]=useState(previous?.split('/')[1]||today)
  const [lines,setLines]=useState<Line[]>([])
  const [current,choose]=useState('')
  const [amount,enter]=useState('')
  const [note,say]=useState('')
  const [peer,setPeer]=useState('')
  const [comparison,show]=useState<Line>()
  const seq=useRef(0)
  useEffect(()=>()=>{seq.current++},[])
  function reset(manual=false){
    seq.current++;show(undefined);setPeer('');setLines([]);choose('');enter('');say('');select(manual?undefined:null)
  }
  const line=lines.find(l=>l.source.id===current)
  const valid=/^-?[0-9]{1,16}(\.[0-9]{1,2})?$/.test(amount)
  const diff=line?.closing!=null&&valid?cents(amount)-cents(line.closing):undefined
  async function compare(other:string){
    const id=++seq.current
    setPeer(other);show(undefined);say('')
    if(!other)return
    try{
      const data=await request<Line[]>('outlets/'+encodeURIComponent(other)+'/workspaces/'+code+'/period?'+new URLSearchParams({start:from,end}))
      if(seq.current===id)show(data[0])
    }catch{
      if(seq.current===id)say('Cannot compare this outlet. Check manager access.')
    }
  }
  async function load(){
    reset()
    const id=seq.current
    say('Loading outlet records…')
    try{
      const data=await request<Line[]>(path+'?'+new URLSearchParams({start:from,end}))
      if(seq.current!==id)return
      setLines(data);say(data.length?'':'No matching records for these dates.')
    }catch{
      if(seq.current===id)say('Unable to load. Check access and dates. Resolve duplicate daily statements before retrying.')
    }
  }
  return <details className="periodReview" open={!!previous}>
    <summary>{reconcile?'Reconcile statement':'Run period report'}</summary>
    <p>Colombo dates · up to 366 days. Load before entering data. Changing the source resets the form.</p>
    {['UX-13-011','UX-14-009'].includes(code)&&<p>Use independently approved manual entries with evidence “Daily YYYY-MM-DD reference”. Only one per day. Totals cover recorded days only.</p>}
    <div className="bar">
      <label>From<input type="date" value={from} max={end} onChange={e=>{reset();setFrom(e.target.value)}}/></label>
      <label>Through<input type="date" value={end} min={from} max={today} onChange={e=>{reset();setEnd(e.target.value)}}/></label>
    </div>
    <button type="button" disabled={!from||!end||from>end||end>today} onClick={load}>Load period</button>
    <button type="button" onClick={()=>reset(true)}>Use manual evidence</button>
    {note&&<p aria-live="polite">{note}</p>}
    {lines.length>0&&<label>Period source<select name="period" value={current} onChange={e=>{
      const id=e.target.value
      choose(id);enter('')
      const selected=lines.find(item=>item.source.id===id)
      select(selected&&!reconcile?{line:selected}:null)
    }}>
      <option value="">Choose a source</option>
      {lines.map(l=><option key={l.source.id} value={l.source.id}>{l.source.label}</option>)}
    </select></label>}
    {line&&<>
      <p>{line.source.label}</p>
      <dl>{Object.entries(line.source.fields).map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
      {code==='UX-06-045'&&<>
        <p>Stock in units. Only the current outlet is saved. Compare other outlets with manager access here.</p>
        <label>Compare outlet<select value={peer} onChange={e=>compare(e.target.value)}>
          <option value="">Current outlet only</option>
          {peers.map(id=><option key={id} value={id}>{id}</option>)}
        </select></label>
        {comparison&&<aside><p>{comparison.source.label}</p>
          <dl>{Object.entries(comparison.source.fields).map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
        </aside>}
      </>}
      {line.closing!=null&&<>
        <small>Opening + increases − decreases = closing. Compare with independent evidence in {line.unit}.</small>
        <label>Statement total<input name="statement" value={amount} onChange={e=>{
          const value=e.target.value
          enter(value)
          select(line.closing!=null&&/^-?[0-9]{1,16}(\.[0-9]{1,2})?$/.test(value)&&cents(value)===cents(line.closing)?{line,statement:value}:null)
        }}/></label>
        <p aria-live="polite">{diff===0n?'Matched · attach the statement reference below':diff===undefined?'Enter the statement total to continue.':'On hold · difference '+(diff<0n?'-':'')+String(diff<0n?-diff:diff).padStart(3,'0').replace(/(..)$/,'.$1')+' '+line.unit}</p>
      </>}
    </>}
  </details>
}
