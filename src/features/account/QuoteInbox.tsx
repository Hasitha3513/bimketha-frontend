import {useEffect,useState} from 'react'
import {request} from '../../shared/api'

type Quote={id:string;version:number;workflow:string;state:string;product:string;sku:string;quantity:string;amount:string;valid:string}

export function QuoteInbox({base}:{base:string}){
  const [rows,setRows]=useState<Quote[]>([])
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  useEffect(()=>{
    const controller=new AbortController()
    request<Quote[]>(base+'quotations',undefined,controller.signal)
      .then(values=>{if(!controller.signal.aborted)setRows(values)})
      .catch(()=>{if(!controller.signal.aborted)setError('Unable to load quotations. Refresh your account.')})
    return ()=>controller.abort()
  },[base])
  async function confirm(q:Quote){
    setBusy(true)
    try{
      const received=await request<Quote>(base+'quotations/'+q.id+'/receive',{
        key:crypto.randomUUID(),version:q.version,reason:'Buyer confirmed receipt'
      })
      setRows(previous=>previous.map(r=>r.id===q.id?received:r))
    }catch{
      setRows([])
      setError('Refresh your account to check the receipt status.')
    }finally{setBusy(false)}
  }
  if(!rows.length&&!error)return null
  return <details className="quoteInbox">
    <summary>My quotations ({rows.length})</summary>
    {error&&<p role="alert">{error}</p>}
    <p>Confirming receipt only records that you received the quotation. No order or payment is created.</p>
    {rows.map(q=><div key={q.id} data-quote={q.id}>
      <strong>{q.workflow==='UX-05-031'?'Corporate':'Wholesale'} · {q.product} · {q.sku}</strong>
      <p>Quantity {q.quantity} · LKR {q.amount} · Valid through {q.valid}</p>
      <small>Reference · {q.id}</small>
      {q.state==='issued'?<button disabled={busy} onClick={()=>confirm(q)}>Confirm receipt</button>:<p>Receipt confirmed</p>}
    </div>)}
  </details>
}
