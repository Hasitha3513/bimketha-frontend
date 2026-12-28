import {useEffect,useState,type FormEvent} from 'react'
import {request} from '../../shared/api'

type Revision={version:number;approved_by:string|null;content:string}

export function SimulationPolicy({outlet,code,terms,manager,reason,onDraft}:{
  outlet:string;code:string;terms:string[];manager:boolean;reason:string;onDraft:()=>void
}){
  const [history,setHistory]=useState<Revision[]>()
  const [busy,setBusy]=useState(false)
  const [message,show]=useState('')
  const key='sim-'+code
  const path='outlets/'+encodeURIComponent(outlet)+'/policies/'+key
  const current=history?.[0]
  useEffect(()=>{
    let active=true
    request<Revision[]>(path).then(rows=>{if(active)setHistory(rows)})
      .catch(()=>{if(active)show('Policy unavailable. Refresh to retry.')})
    return ()=>{active=false}
  },[path])
  async function draft(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    if(!history||busy||!reason.trim())return
    const form=new FormData(event.currentTarget)
    const content=JSON.stringify(Object.fromEntries(terms.map(k=>[k,String(form.get(k)).trim()])))
    setBusy(true)
    try{
      await request(path,{content,reason,version:current?.version||0})
      onDraft()
    }catch{show('Draft unavailable. Refresh and check the current revision.')}
    finally{setBusy(false)}
  }
  return <details className="periodReview">
    <summary>Simulation policy · {current?'v'+current.version+(current.approved_by?' approved':' pending'):'Setup'}</summary>
    <p>Sandbox only. A new revision pauses the previous simulation until independent approval and a new preview.</p>
    {current&&<p>{current.content}</p>}
    <a href={'/admin.html?access&outlet='+encodeURIComponent(outlet)+'&policy='+key}>Review policy and history</a>
    {manager&&history&&<form onSubmit={draft}>
      {terms.map(k=><label key={k}>{k}<input required maxLength={180} name={k} pattern=".*\S.*"/></label>)}
      <button disabled={busy||!reason.trim()}>Draft simulation policy</button>
      <small>Enter the action reason above. Another staff member must approve this revision.</small>
    </form>}
    {message&&<p role="alert">{message}</p>}
  </details>
}
