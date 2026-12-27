import {createRoot} from 'react-dom/client'
import {useState,useEffect} from 'react'
import {request} from '../../shared/api'
import {problem} from '../identity/problem'
import {Upload,imagePath} from './Asset'
import '../pos/register.css'
import '../records/operations.css'
import './editor.css'

const query=new URLSearchParams(location.search)
const outlet=query.get('outlet')||'hq'
const suffix='outlet='+encodeURIComponent(outlet)
const base='outlets/'+encodeURIComponent(outlet)+'/catalog/'
const langs=['en','si','ta'] as const
const names=()=>({en:'',si:'',ta:''})
type Names=ReturnType<typeof names>
type Category={slug:string;version:number;enabled:boolean;name:Names}
type Product={slug:string;version:number;draft:string;published:string|null}
type Offer={label:Names;kind:string;amount:number;starts:string;ends:string;enabled:boolean}
type Pack={sku:string;size:number;unit:string;price:string;offers:Offer[]}
type Draft={name:Names;description:Names;category:string;media:string[];packs:Pack[];starts:string|null;ends:string|null}
type Snapshot={revision:string;version:number;draft:Draft}
const pack=():Pack=>({sku:'',size:100,unit:'g',price:'',offers:[]})
const blank=():Draft=>({name:names(),description:names(),category:'',media:[''],packs:[pack()],starts:null,ends:null})
const newCategory=():Category=>({slug:'',version:0,enabled:true,name:names()})
const slugPattern='[a-z0-9]+(-[a-z0-9]+)*'
function local(value:string|null){
  if(!value)return ''
  const d=new Date(value)
  return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
}
function WindowFields({row,change,required=false}:{row:{starts:string|null;ends:string|null};change:(name:'starts'|'ends',value:string)=>void;required?:boolean}){
  return <div className="bar">{(['starts','ends'] as const).map(k=><label key={k}>{required?'Offer':'Product'} {k}
    <input type="datetime-local" required={required} value={local(row[k])} onChange={e=>change(k,e.target.value?new Date(e.target.value).toISOString():'')}/></label>)}</div>
}
function Texts({title,values,onEdit}:{title:string;values:Names;onEdit:(n:Names)=>void}){
  return <div className="bar">{langs.map(l=><label key={l}>{title} · {l}
    {title==='Description'?<textarea required maxLength={3000} value={values[l]} onChange={e=>onEdit({...values,[l]:e.target.value})}/>:
      <input required maxLength={160} value={values[l]} onChange={e=>onEdit({...values,[l]:e.target.value})}/>}</label>)}</div>
}
function Editor(){
  const [categories,cats]=useState<Category[]>([])
  const [products,list]=useState<Product[]>([])
  const [category,editCat]=useState(newCategory)
  const [product,select]=useState<Product>()
  const [slug,rename]=useState('')
  const [draft,set]=useState(blank)
  const [history,revisions]=useState<Snapshot[]>([])
  const [reason,note]=useState('')
  const [message,show]=useState('Loading…')
  const [busy,wait]=useState(true)
  const [uploading,upload]=useState(false)
  const [dirty,mark]=useState(false)
  const [locale,language]=useState<keyof Names>('en')
  const change=(data:Partial<Draft>)=>{set({...draft,...data});mark(true)}
  const replace=(i:number,data:Partial<Pack>)=>change({packs:draft.packs.map((p,j)=>i===j?{...p,...data}:p)})
  async function load(slug:string){
    const [groups,items]=await Promise.all([request<Category[]>(base+'categories'),request<Product[]>(base+'products')])
    const active=items.find(p=>p.slug===slug)
    const rows=active?await request<Snapshot[]>(base+'products/'+active.slug+'/history'):[]
    if(active&&rows[0]?.revision!==active.draft)throw Error()
    cats(groups);list(items);select(active);rename(active?.slug||'');revisions(rows);set(rows[0]?.draft||blank());mark(false)
  }
  async function run(task:()=>Promise<void>,label:string){
    wait(true)
    try{await task();show(label)}catch(e){show(problem(e))}
    finally{wait(false)}
  }
  useEffect(()=>{void run(()=>load(query.get('product')||''),'Ready')},[])
  async function release(action:string){
    if(!product||dirty)return
    await request(base+'products/'+slug+'/'+action,{version:product.version,reason})
    await load(slug)
  }
  const disabled=!reason.trim()
  return <main className="operations editor">
    <header><h1>Catalog editor</h1><span>{outlet}</span><a href={'/controls.html?imports&staff=1&'+suffix}>CSV imports</a>
      <a href={'/admin.html?studio&'+suffix}>Content editor</a><a href={'/?'+suffix}>Shop</a></header>
    <p role="status">{message}</p>
    <label>Change reason<input value={reason} maxLength={80} placeholder="Required for uploads and changes" onChange={e=>note(e.target.value)}/></label>
    <fieldset disabled={busy||uploading}>
      <details><summary>Categories · {categories.length}</summary>
        <form onSubmit={e=>{e.preventDefault();void run(async()=>{
          const {slug,...body}=category
          const saved=await request<Category>(base+'categories/'+slug,{...body,reason})
          editCat(saved);cats(await request<Category[]>(base+'categories'))
        },'Category saved')}}>
          <label>Choose category<select value={category.version?category.slug:''} onChange={e=>editCat(categories.find(c=>c.slug===e.target.value)||newCategory())}>
            <option value="">New category</option>{categories.map(c=><option key={c.slug}>{c.slug}</option>)}</select></label>
          <label>Category slug<input required readOnly={!!category.version} pattern={slugPattern} value={category.slug} onChange={e=>editCat({...category,slug:e.target.value})}/></label>
          <Texts title="Category" values={category.name} onEdit={name=>editCat({...category,name})}/>
          <label>Enabled<input type="checkbox" checked={category.enabled} onChange={e=>editCat({...category,enabled:e.target.checked})}/></label>
          <button disabled={disabled}>Save category</button>
        </form>
      </details>
      <div className="bar"><label>Choose product<select value={product?.slug||''} onChange={e=>{const value=e.target.value;void run(()=>load(value),'Ready')}}>
        <option value="">New product</option>{products.map(p=><option key={p.slug} value={p.slug}>{p.slug} · {p.published===p.draft?'Published':p.published?'Changes pending':'Draft'}</option>)}</select></label>
        <button onClick={()=>run(()=>load(product?.slug||''),'Ready')}>Reload saved data</button></div>
      <form className="product" onSubmit={e=>{e.preventDefault();void run(async()=>{
        await request(base+'products/'+slug,{...draft,reason,version:product?.version||0})
        await load(slug)
      },'Draft saved')}}>
        <div className="bar"><label>Product slug<input required readOnly={!!product} pattern={slugPattern} maxLength={80} value={slug} onChange={e=>rename(e.target.value)}/></label>
          <label>Product category<select required value={draft.category} onChange={e=>change({category:e.target.value})}>
            <option value="">Choose</option>{categories.map(c=><option key={c.slug} value={c.slug}>{c.slug}{c.enabled?'':' · paused'}</option>)}</select></label></div>
        <Texts title="Product name" values={draft.name} onEdit={name=>change({name})}/>
        <Texts title="Description" values={draft.description} onEdit={description=>change({description})}/>
        <WindowFields row={draft} change={(k,v)=>change({[k]:v||null})}/>
        <label>Media paths · one per line<textarea required value={draft.media.join('\n')} onChange={e=>change({media:e.target.value.split('\n')})}/></label>
        <Upload working={upload} outlet={outlet} reason={reason} onSave={path=>{set(d=>({...d,media:[...d.media.filter(Boolean),path]}));mark(true)}}/>
        {draft.packs.map((p,i)=><section key={i}><h2>Pack {i+1}</h2><div className="bar">
          <label>SKU<input required pattern="[A-Z0-9_\-]+" value={p.sku} onChange={e=>replace(i,{sku:e.target.value})}/></label>
          <label>Size<input type="number" required min="1" value={p.size||''} onChange={e=>replace(i,{size:Number(e.target.value)})}/></label>
          <label>Unit<select value={p.unit} onChange={e=>replace(i,{unit:e.target.value})}>{['g','kg','l','ml','item'].map(u=><option key={u}>{u}</option>)}</select></label>
          <label>Price LKR<input required type="number" min="1" value={p.price} onChange={e=>replace(i,{price:e.target.value})}/></label>
          {draft.packs.length>1&&<button type="button" onClick={()=>change({packs:draft.packs.filter((_,j)=>i!==j)})}>Remove pack</button>}</div>
          {p.offers.map((o,j)=>{
            const update=(data:Partial<Offer>)=>replace(i,{offers:p.offers.map((v,k)=>k===j?{...v,...data}:v)})
            return <div key={j}><Texts title="Offer label" values={o.label} onEdit={label=>update({label})}/>
              <div className="bar"><label>Discount<select value={o.kind} onChange={e=>update({kind:e.target.value})}><option value="percent">Percent</option><option value="fixed">LKR</option></select></label>
                <label>Amount<input type="number" min="1" required value={o.amount||''} onChange={e=>update({amount:Number(e.target.value)})}/></label>
                <label>Active<input type="checkbox" checked={o.enabled} onChange={e=>update({enabled:e.target.checked})}/></label></div>
              <WindowFields required row={o} change={(k,v)=>update({[k]:v})}/>
              <button type="button" onClick={()=>replace(i,{offers:p.offers.filter((_,k)=>j!==k)})}>Remove offer</button>
            </div>
          })}
          <button type="button" onClick={()=>replace(i,{offers:[...p.offers,{kind:'percent',label:names(),amount:10,starts:'',ends:'',enabled:true}]})}>Schedule offer</button>
        </section>)}
        <div className="bar"><button type="button" onClick={()=>change({packs:[...draft.packs,pack()]})}>Add pack</button>
          <button className="solid" disabled={disabled}>Save draft</button></div>
      </form>
      <section><h2>Draft preview</h2>
        <label>Preview language<select value={locale} onChange={e=>language(e.target.value as keyof Names)}>{langs.map(l=><option key={l}>{l}</option>)}</select></label>
        <h3>{draft.name[locale]}</h3><p>{draft.description[locale]}</p>
        {draft.media.map((m,i)=>imagePath(m,outlet,true)&&<img width="140" key={i} alt="" src={imagePath(m,outlet,true)}/>)}
        {draft.packs.map((p,i)=><p key={i}>{p.sku} · {p.size} {p.unit} · LKR {p.price} before offers</p>)}
        {product&&<><div className="bar">
          <button className="solid" disabled={disabled||dirty||product.published===product.draft} onClick={()=>run(()=>release('publish'),'Published')}>Publish product</button>
          <button disabled={disabled||dirty||!product.published} onClick={()=>run(()=>release('unpublish'),'Unpublished')}>Unpublish product</button>
          <a href={'/?'+suffix+'&product='+slug+'&locale='+locale}>View public product</a></div>
          <h3>Revision history</h3>
          {history.map(r=><p key={r.revision}>v{r.version} · {r.draft.name[locale]} {r.revision===product.published?'· Public revision ':''}
            <button onClick={()=>change(r.draft)}>Load v{r.version} as draft</button></p>)}
          <form onSubmit={e=>{e.preventDefault();const alias=new FormData(e.currentTarget).get('alias');void run(async()=>{await request(base+'aliases/'+alias,{slug,reason})},'Redirect saved')}}>
            <label>Old product slug<input name="alias" required pattern={slugPattern}/></label><button disabled={disabled}>Save redirect</button></form>
        </>}
      </section>
    </fieldset>
  </main>
}
createRoot(document.getElementById('root')!).render(<Editor/>)
