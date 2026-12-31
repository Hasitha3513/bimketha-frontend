import {useEffect,useState} from 'react'
import {apiUrl,request} from '../../shared/api'
import type {Page,Product} from '../catalog/published'

type Metric={area:string;metric:string;unit:string;value:string}
const colombo=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Colombo'}).format(new Date())

export function Insights({root,manager}:{root:string;manager:boolean}){
  const [data,show]=useState<{query:string;rows:Metric[]}>()
  const [message,say]=useState('')
  return <section aria-label="Period report">
    <h2>Period report</h2>
    <p>Outlet activity by posting date · Colombo time · Both dates included</p>
    <fieldset disabled={message==='Loading…'}><form onSubmit={async e=>{
      e.preventDefault()
      const query=new URLSearchParams(Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>).toString()
      show(undefined);say('Loading…')
      try{
        const rows=await request<Metric[]>(root+'period?'+query)
        show({query,rows});say(rows.length?'':'No activity for this period.')
      }catch{say('Check permissions and select up to 366 days.')}
    }} onChange={()=>{show(undefined);say('')}}>
      <label>From<input required name="start" type="date" defaultValue={colombo}/></label>
      <label>Through<input required name="end" type="date" defaultValue={colombo}/></label>
      <label>Report area<select name="area">{['all','finance','sales','stock','outlet','staff','partner'].map(a=><option key={a}>{a}</option>)}</select></label>
      <button>Run report</button>
    </form></fieldset>
    <p aria-live="polite">{message}</p>
    {data&&<>
      {manager&&<a href={apiUrl(root+'period.csv?'+data.query).href}>Export period CSV</a>}
      <dl>{data.rows.map(r=><div key={[r.area,r.metric,r.unit].join('/')}>
        <dt>{r.area} · {r.metric}</dt><dd>{r.value} {r.unit}</dd></div>)}</dl>
      {data.rows.some(r=>r.metric==='net')&&<details><summary>Demo forecast · excluded from export</summary>
        <p>Next equal period assuming 5% growth · LKR {(Number(data.rows.find(r=>r.metric==='net')?.value)*1.05).toFixed(2)}</p>
      </details>}
    </>}
  </section>
}

export function ProductChoice({outlet,locale,bundle}:{outlet:string;locale:string;bundle:boolean}){
  const [products,set]=useState<Product[]>([])
  const [error,fail]=useState(false)
  useEffect(()=>{
    const controller=new AbortController()
    async function load(){
      const query=new URLSearchParams({outlet,locale})
      const items:Product[]=[]
      for(;;){
        const page=await request<Page>('products?'+query,undefined,controller.signal)
        items.push(...page.items)
        if(!page.next_cursor)break
        query.set('cursor',page.next_cursor)
      }
      if(!controller.signal.aborted)set(items)
    }
    load().catch(()=>{if(!controller.signal.aborted)fail(true)})
    return ()=>controller.abort()
  },[outlet,locale])
  return <label>Published product<select name="product" required aria-label="Published product">
    <option value="">{error?'Catalog unavailable':'Select a product'}</option>
    {products.map(p=>bundle?p.packs.map(v=><option key={p.slug+'/'+v.sku} value={p.slug+'/'+v.sku}>{p.name} · {v.size} {v.unit} · {v.sku}</option>):<option key={p.slug} value={p.slug}>{p.name}</option>)}
  </select></label>
}
