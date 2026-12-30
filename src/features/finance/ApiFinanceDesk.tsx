import {useEffect,useState} from 'react'
import {ApiError,request} from '../../shared/api'

type Payment={id:string;order_id:string;method:string;amount:string;state:string;reference:string;evidence:string;receipt_total:string;refund?:{id:string;state:string;reason:string;amount:string;line:number|null;units:number}}
type Entry={id:string;posted:string;source:string;amount:string;debit:string;credit:string;reversal_of?:string}
type Books={cash:string;journals:(Entry&{payment_id:string;kind:string})[];counts:{id:string;expected:string;counted:string}[];cases:{id:string;kind:string;reference:string;resolved:string;note:string}[]}
type Event={id:string;target:string;action:string;at:string;actor:string;reason:string}
type Reports={closed:string;pending:number;invoices:Record<string,string>;totals:Record<string,string>;chart:{name:string;category:string;debit:string;credit:string;balance:string}[];entries:Entry[];events:(Event&{details:{matched?:boolean;reference?:string;amount?:string;reason:string;type?:string;totals?:Record<string,string>}})[]}
type Data={payments:Payment[];callbacks:{id:string;payment_id:string;amount:string;result:string;received:string}[];books:Books;reports:Reports;audit?:Event[]}

async function read(base:string,signal:AbortSignal):Promise<Data>{
  const get=<T,>(path:string)=>request<T>(base+path,undefined,signal)
  const [payments,callbacks,books,reports,audit]=await Promise.all([
    get<Payment[]>('payments'),get<Data['callbacks']>('payments/events'),get<Books>('finance'),get<Reports>('finance/statements'),
    get<Event[]>('audit').catch(e=>{if(e instanceof ApiError&&e.status===403)return undefined;throw e}),
  ])
  return {payments,callbacks,books,reports,audit}
}

export function FinanceDesk({outlet}:{outlet:string}){
  const base='outlets/'+encodeURIComponent(outlet)+'/'
  const [data,set]=useState<Data>()
  const [version,refresh]=useState(0)
  const [busy,wait]=useState(true)
  const [message,notify]=useState('')
  const [proof,setProof]=useState<Record<string,string>>({})
  const [reason,explain]=useState('')
  useEffect(()=>{
    const controller=new AbortController()
    read(base,controller.signal).then(result=>{
      if(!controller.signal.aborted){set(result);wait(false)}
    }).catch(e=>{if(!controller.signal.aborted){set(undefined);notify(e.message);wait(false)}})
    return ()=>controller.abort()
  },[base,version])
  function reload(){wait(true);refresh(n=>n+1)}
  async function send(path:string,body:object){
    if(busy)return
    wait(true)
    try{
      await request(base+path,body)
      notify('Saved · '+path)
      explain('')
      reload()
    }catch(e){notify(e instanceof ApiError?e.message:'Refresh before retrying.');wait(false)}
  }
  function command(action:string,target?:string,fields:object={}){
    return send('finance/statements',{action,target,reason,key:crypto.randomUUID(),...fields})
  }
  const disabled=busy||!reason.trim()
  return <section className="financeDesk">
    <h1>Finance desk</h1><p>{outlet} · Sandbox · LKR</p>
    <button disabled={busy} onClick={reload}>Refresh finance</button>
    <p role="status">{busy?'Loading ledger…':message}</p>
    {data&&<>
      <label>Decision reason<input value={reason} maxLength={80} onChange={e=>explain(e.target.value)}/></label>
      <h2>Payments and receipts</h2>
      {data.payments.map(p=>{
        const refund=p.refund&&['approved','pending'].includes(p.refund.state)?p.refund:null
        const stage=refund?.state||p.state
        const review=(action:string)=>send('payments/'+p.id+'/review',{action:action+(refund?'_refund':''),refund_id:refund?.id,reason,reference:refund&&action==='post'?proof[refund.id]?.trim()||undefined:undefined})
        return <article key={p.id}>
          <strong>{p.method} · {p.state} · {p.amount}</strong>
          <p>Order {p.order_id} · Payment {p.id}</p>
          {p.reference&&<p>{p.reference} · Slip {p.receipt_total} · {p.evidence}</p>}
          {data.reports.invoices[p.id]&&<p>Invoice {data.reports.invoices[p.id]}</p>}
          {data.books.journals.filter(j=>j.payment_id===p.id).map(j=><p key={j.id}>{j.kind} · Dr {j.debit} / Cr {j.credit} · {j.amount}</p>)}
          {p.refund&&<p>Refund {p.refund.state} · {p.refund.amount} · {p.refund.line!==null?'Line '+(p.refund.line+1)+' × '+p.refund.units:'Full balance'} · {p.refund.reason}</p>}
          {(refund||!['cod','sandbox'].includes(p.method))&&stage==='pending'&&<>
            <button disabled={disabled} onClick={()=>review('approve')}>Approve</button>
            <button disabled={disabled} onClick={()=>review('reject')}>Reject</button>
          </>}
          {refund&&stage==='approved'&&<label>Refund evidence reference<input maxLength={80} value={proof[refund.id]||''} onChange={e=>setProof({...proof,[refund.id]:e.target.value})}/></label>}
          {stage==='approved'&&<button disabled={disabled} onClick={()=>review('post')}>Post</button>}
          {p.method==='transfer'&&data.reports.invoices[p.id]&&(data.reports.events.some(x=>x.target===p.id&&x.details.matched)?<p>Bank matched</p>:
            <form onSubmit={e=>{e.preventDefault();void command('match',p.id,Object.fromEntries(new FormData(e.currentTarget)))}}>
              <label>Bank reference<input name="reference" required maxLength={64}/></label>
              <label>Bank amount<input name="amount" required type="number" step=".01" min="0"/></label>
              <button disabled={disabled}>Compare bank entry</button>
            </form>)}
        </article>
      })}
      <h2>Cash and discrepancies</h2>
      <p>Web cash · {data.books.cash}</p>
      {data.audit&&<form onSubmit={e=>{e.preventDefault();void send('finance/cash',{key:crypto.randomUUID(),counted:new FormData(e.currentTarget).get('counted')})}}>
        <label>Counted cash<input name="counted" type="number" required min="0" step=".01"/></label><button disabled={busy}>Record count</button>
      </form>}
      {data.books.counts.map(c=><p key={c.id}>{c.id} · Expected {c.expected} · Counted {c.counted}</p>)}
      {data.books.cases.map(c=><article key={c.id}>{c.kind} · {c.reference} {c.resolved?c.note:
        <button disabled={disabled} onClick={()=>send('finance/cases/'+c.id+'/resolve',{reason})}>Resolve case</button>}</article>)}
      <h2>Financial statements</h2>
      <p>Posted to date · Unposted records {data.reports.pending} · Last close {data.reports.closed||'None'}</p>
      <div className="figures">{Object.entries({'Trial balance':['Debit','Credit'],'Profit and loss':['Income','Expenses','Profit'],'Balance sheet':['Assets','Liabilities','Capital','Equity'],'Cash flow':['CashIn','CashOut','CashFlow']}).map(([label,keys])=>
        <article key={label}><strong>{label}</strong>{keys.map(k=><p key={k}>{k} · {data.reports.totals[k]}</p>)}</article>)}</div>
      <details><summary>Chart of accounts and trial balance</summary>
        <table><thead><tr>{['Account','Class','Dr','Cr','Net Dr'].map(x=><th key={x}>{x}</th>)}</tr></thead>
        <tbody>{data.reports.chart.map(a=><tr key={a.name}><td>{a.name}</td><td>{a.category}</td><td>{a.debit}</td><td>{a.credit}</td><td>{a.balance}</td></tr>)}</tbody></table>
      </details>
      <details><summary>Posted ledger</summary>{data.reports.entries.map(j=><article key={j.id}>
        {j.posted} · {j.source} · {j.id} · Dr {j.debit} / Cr {j.credit} · {j.amount} {j.reversal_of&&'reverses '+j.reversal_of}
        {data.audit&&j.source==='journal'&&data.reports.closed&&j.posted<=data.reports.closed&&!data.reports.entries.some(x=>x.reversal_of===j.id)&&<button disabled={disabled} onClick={()=>command('correct',j.id)}>Propose reversal</button>}
      </article>)}</details>
      <h2>Period close and reviews</h2>
      {data.audit&&<button disabled={disabled} onClick={()=>command('close')}>Propose close</button>}
      {data.reports.events.slice().reverse().map(x=>{
        const next=data.reports.events.filter(y=>y.target===x.id)
        return <article key={x.id}>{x.at} · {x.action} {x.details.type} · {x.id} · {x.target} · {x.details.reason}
          {x.details.reference&&<p>{x.details.reference} · {x.details.amount} · {x.details.matched?'Matched':'Difference'}</p>}
          {x.details.totals&&<p>{Object.entries(x.details.totals).map(([k,v])=>k+' '+v).join(' · ')}</p>}
          {['close','correct'].includes(x.action)&&!next.length&&['approve','reject'].map(a=><button key={a} disabled={disabled} onClick={()=>command(a,x.id)}>{a} proposal</button>)}
          {data.audit&&next.some(y=>y.action==='approve')&&!next.some(y=>y.action==='post')&&<button disabled={disabled} onClick={()=>command('post',x.id)}>Post proposal</button>}
        </article>
      })}
      <details><summary>Provider events</summary>{data.callbacks.map(e=><p key={e.id}>{e.received} · {e.payment_id} · {e.result} · {e.amount}</p>)}</details>
      {data.audit&&<details><summary>Audit · latest 100</summary>{data.audit.map(a=><p key={a.id}>{a.at} · {a.actor} · {a.action} · {a.target} · {a.reason}</p>)}</details>}
    </>}
  </section>
}
