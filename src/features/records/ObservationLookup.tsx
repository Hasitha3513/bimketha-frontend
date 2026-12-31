import {useEffect,useRef,useState} from 'react'
import {request} from '../../shared/api'

type Source={id:string;label:string;version:string;fields:Record<string,string>}
type Reading={status:'recorded'|'delayed'|'missing';source:Source|null}

export function ObservationLookup({path,previous,select}:{
  path:string;previous?:Record<string,string>;select:(value:Source|undefined,subject:string)=>void
}){
  const [operation,changeId]=useState(previous?.Operation||'')
  const [subject,changeSubject]=useState(previous?.Subject||'')
  const [notice,show]=useState(previous?'Recheck the original event before editing.':'')
  const sequence=useRef(0)
  useEffect(()=>()=>{sequence.current++},[])
  function clear(){
    sequence.current++
    select(undefined,'')
    show('')
  }
  async function lookup(){
    const id=++sequence.current
    show('Checking operation…')
    try{
      const result=await request<Reading>(path,{operation:operation.trim(),subject:subject.trim()})
      if(sequence.current!==id)return
      if(result.status==='recorded'&&result.source){
        select(result.source,subject.trim())
        show(result.source.label)
      }else{
        select(undefined,'')
        show(result.status==='delayed'?'Delayed event · manual review only.':'No matching event · manual review only.')
      }
    }catch{
      if(sequence.current===id){
        select(undefined,'')
        show('Event unavailable. Check access, operation UUID and subject reference.')
      }
    }
  }
  return <details className="periodReview" open={!!previous}>
    <summary>Device or provider evidence</summary>
    <p>Use the operation UUID and subject alias supplied by the adapter. Never enter card numbers, credentials or customer data. Loading an event resets worksheet fields.</p>
    <label>Operation UUID<input autoComplete="off" readOnly={!!previous} value={operation} onChange={e=>{clear();changeId(e.target.value)}}/></label>
    <label>Subject alias<input autoComplete="off" readOnly={!!previous} value={subject} onChange={e=>{clear();changeSubject(e.target.value)}}/></label>
    <button type="button" disabled={!operation.trim()||!subject.trim()} onClick={lookup}>Check event</button>
    {!previous&&<button type="button" onClick={()=>{clear();changeId('');changeSubject('')}}>Use manual evidence</button>}
    {notice&&<p aria-live="polite">{notice}</p>}
    <small>Test observations only. A signed reading does not confirm production readiness or settle payments.</small>
  </details>
}
