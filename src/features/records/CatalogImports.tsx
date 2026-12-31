import {deviceReport} from './deviceInventory'
import {useState,useEffect} from 'react'
import {request} from '../catalog/published'
import {mediaErrors} from './importMedia'
import './notices.css'

type Step={batch:string;action:string;actor:string;version:number;reason:string;at:string}
type Desk={actor:string;role:string;columns:string[];batches:Step[]}
type Row={line:number;slug:string;category_version:number;draft:{category:string;name:Record<string,string>;description:Record<string,string>;media:string[];packs:{price:string;sku:string;size:number;unit:string}[]}}
type Batch={rows:Row[];history:Step[];drafts:{slug:string;draft:string}[]}
type Trial={rows:Row[];errors:string[]}

function Rows({rows}:{rows:Row[]}){
  return <>{rows.map(({line,slug,draft,category_version})=>{
    const pack=draft.packs[0]
    return <details key={line}>
      <summary>{line} · {slug} · {pack.sku} · {pack.size} {pack.unit} · LKR {pack.price}</summary>
      <p>{draft.category} (v{category_version}) · {draft.media[0]}</p>
      {Object.keys(draft.name).map(l=><p key={l}><strong>{l} · {draft.name[l]}</strong><br/>{draft.description[l]}</p>)}
    </details>
  })}</>
}

export function CatalogImports({outlet}:{outlet:string}){
  const base='outlets/'+encodeURIComponent(outlet)+'/catalog/imports'
  const [desk,set]=useState<Desk>()
  const [page,move]=useState(0)
  const [text,edit]=useState('')
  const [trial,show]=useState<Trial>()
  const [batch,select]=useState<Batch>()
  const [reason,explain]=useState('')
  const [note,say]=useState('Loading…')
  const [busy,wait]=useState(false)
  const [inventory,report]=useState('')
  const [pending,retry]=useState<object>()
  const url=base+'?page='+page
  useEffect(()=>{
    const ctrl=new AbortController()
    request<Desk>(url,undefined,ctrl.signal).then(data=>{
      if(!ctrl.signal.aborted){set(data);say('Ready')}
    }).catch(()=>{if(!ctrl.signal.aborted)say('Cannot load imports. Check your access and refresh.')})
    return ()=>ctrl.abort()
  },[url])
  function clear(){select(undefined);show(undefined);explain('');say('Ready')}
  async function run(work:()=>Promise<void>){
    wait(true)
    try{await work()}catch{say('Cannot confirm request. Check the file, access and current version. Reload to reconcile.')}
    finally{wait(false)}
  }
  async function send(data:object){
    await run(async()=>{
      retry(data)
      const result=await request<Batch>(base,data)
      set(await request<Desk>(url))
      clear();edit('');select(result);retry(undefined)
      say('Saved · '+result.history.at(-1)?.action)
    })
  }
  const categories=new Set(trial?.rows.map(row=>row.draft.category)).size
  const latest=batch?.history.at(-1)
  const manager=desk?.role==='manager'
  function action(name:string,label:string){
    return <button disabled={!reason.trim()} onClick={()=>send({action:name,reason:reason.trim(),key:crypto.randomUUID(),
      version:latest?.version||0,...(latest?{batch:latest.batch}:{source:{csv_text:text}})})}>{label}</button>
  }
  return <main className="notices templates">
    <a href={'?outlet='+encodeURIComponent(outlet)+'&staff=1'}>Staff controls</a>
    <h1>Catalog imports</h1>
    <p>Sandbox only. Use synthetic CSV files here. Keep real catalog data offline until migration is approved.</p>
    <p>Sandbox · {outlet} · {desk?.role}</p>
    <p>Use synthetic data only. A dry check saves nothing. Review image rights, translations and prices before independent approval.</p>
    <p role="status">{note}</p>
    {pending&&<button disabled={busy} onClick={()=>send(pending)}>Retry original request</button>}
    {desk&&<fieldset disabled={busy||!!pending}>
      {manager&&<section>
        <h2>New products</h2>
        <p>Use UTF-8 CSV. One pack per new product, up to 100 rows. Categories must exist. Applying creates unpublished drafts only.</p>
        <a download="catalog.csv" href={'data:text/csv;charset=utf-8,'+encodeURIComponent(desk.columns.join(',')+'\r\n')}>Download CSV header</a>
        <label>CSV file<input type="file" accept=".csv" onChange={e=>{
          const file=e.target.files?.[0]
          clear();edit('')
          if(file&&file.size<=400000)void run(async()=>{
            try{edit(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()))}
            catch{say('Cannot read this file. Save a UTF-8 CSV and try again.')}
          })
          else say('Choose a CSV up to 400 KB.')
        }}/></label>
        <label>CSV content<textarea rows={5} value={text} onChange={e=>{clear();edit(e.target.value)}}/></label>
        <button disabled={!text||text.length>100000} onClick={()=>run(async()=>{
          clear()
          const result=await request<Trial>(base+'/preview',{csv_text:text})
          if(!result.errors.length){
            say('Checking product images…')
            result.errors=await mediaErrors(result.rows)
          }
          show(result);say(result.errors.length?'Correct errors before submitting':'Dry run passed')
        })}>Run dry check</button>
        {text.length>100000&&<p>Limit 100,000 characters.</p>}
      </section>}
      {trial&&<section><h2>Preview · {trial.rows.length} rows</h2>
        {!trial.errors.length&&<p>{categories} {categories===1?"category":"categories"} · {trial.rows.length} {trial.rows.length===1?"pack":"packs"} · All images loaded</p>}
        {trial.errors.map((error,i)=><p key={i}>{error}</p>)}<Rows rows={trial.rows}/></section>}
      {batch&&<section><h2>Batch · {batch.rows.length} rows</h2>
        {batch.history.map(s=><p key={s.version}>#{s.version} · {s.action} · {s.reason} · {s.at} · {s.actor}</p>)}
        <Rows rows={batch.rows}/>
        {batch.drafts.length>0&&<><h3>Unpublished drafts · {batch.drafts.length}</h3>
          {batch.drafts.map(d=><p key={d.draft}>{import.meta.env.MODE==='api'?<a href={"/admin.html?catalog&outlet="+encodeURIComponent(outlet)+"&product="+d.slug}>{d.slug}</a>:d.slug} · {d.draft}</p>)}</>}
      </section>}
      {(trial?.errors.length===0||latest?.action==='submit'||latest?.action==='approve')&&<>
        <label>Import reason<input maxLength={160} value={reason} onChange={e=>explain(e.target.value)}/></label>
        <nav>
          {manager&&trial?.errors.length===0&&action('submit','Submit import')}
          {latest?.action==='submit'&&latest.actor!==desk.actor&&<>{action('approve','Approve import')}{action('reject','Reject import')}</>}
          {manager&&latest?.action==='approve'&&latest.actor!==desk.actor&&action('apply','Create drafts')}
          {manager&&latest&&action('withdraw','Withdraw import')}
        </nav>
      </>}
      {manager&&<details>
        <summary>Check browser storage before migration</summary>
        <p>This browser and origin only. Counts do not identify demo records. Nothing is uploaded or deleted.</p>
        <button onClick={()=>void run(async()=>report(await deviceReport()))}>Count local data</button>
        {inventory&&<p aria-live="polite">{inventory}</p>}
      </details>}
      <h2>Recent batches · Page {page+1}</h2>
      {desk.batches.map(row=><p key={row.batch}><button onClick={()=>run(async()=>{
        clear();select(await request<Batch>(base+'/'+row.batch))
      })}>{row.action} · {row.reason} · {row.batch.slice(0,8)}</button></p>)}
      <nav>{[-1,1].map(n=><button key={n} disabled={n<0?!page:desk.batches.length<20}
        onClick={()=>{clear();set(undefined);move(page+n)}}>{n<0?'Previous':'Next'}</button>)}</nav>
    </fieldset>}
  </main>
}
