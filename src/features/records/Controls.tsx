import {CatalogImports} from './CatalogImports'
import {MailTemplates} from './MailTemplates'
import {OrderNotices} from './OrderNotices'
import {Commercial,PartnerStatements} from './Commercial'
import {useState,useEffect,type ReactNode} from 'react'
import {createRoot} from 'react-dom/client'
import {request} from '../catalog/published'
import '../pos/register.css'

const query=new URLSearchParams(location.search)
const outlet=query.get('outlet')||'hq'
const scope='?outlet='+encodeURIComponent(outlet)
const staff=query.get('staff')==='1'
const endpoint='outlets/'+encodeURIComponent(outlet)+'/controls'
type Values={locale:string;compact:boolean}
type Row={id:string;maker:string;kind:string;state:string;version:number;amount:string|null;reference:string|null
  details:{values?:Values;checkpoint?:string;previous?:Values;name?:string;dismissed?:boolean;due?:string}}
type Desk={cases:Row[];issues:Record<string,string>;available:string|null;redemptions:{code:string;order:string;state:string;net:string}[]}
const read=()=>request<Desk>(endpoint+(staff?'?staff=true':''))
const labels:Record<string,string>={fund:'Fund float',spend:'Reserve expense',campaign:'Launch campaign',stop:'Stop campaign',
  access:'Change coupon access',sample:'Request samples',spotlight:'Submit spotlight',lead:'Stage legacy lead',document:'Stage document reference',
  settings:'Save preferences',restore:'Restore checkpoint',undo:'Undo restore',merge:'Merge duplicate',correct:'Correct lead',
  approve:'Approve',reject:'Reject',post:'Post',return:'Return sealed samples',archive:'Archive broken link',dismiss:'Dismiss follow-up'}

function Controls(){
  const [desk,set]=useState<Desk>()
  const [message,say]=useState('Loading…')
  const [busy,wait]=useState(false)
  const [reason,explain]=useState('')
  const [retry,keep]=useState<object>()
  useEffect(()=>{read().then(d=>{set(d);say('Ready')}).catch(()=>say('Sign in and check your outlet permissions.'))},[])
  async function submit(payload:object){
    wait(true)
    try{
      const result=await request<Row>(endpoint,payload)
      set(await read())
      keep(undefined)
      say(result.kind+' · '+result.state)
    }catch(e){
      const status=(e as {status?:number}).status
      if(!status||status>=500){keep(payload);say('Confirmation unavailable. Retry the same request.')}
      else {keep(undefined);say(status===409?'Conflict. Check overlapping dates, available funds and versions. Reload to refresh.':'Request refused. Check fields and permissions.')}
    }finally{wait(false)}
  }
  if(!desk)return <main><p role="status">{message}</p><a href={'catalog.html'+scope}>Catalog</a></main>
  const profile=desk.cases.find(row=>row.kind==='settings')
  const version=profile?.version||0
  const prefs=profile?.details.values
  function action(name:string,fields:object={},children?:ReactNode){
    return <form key={name} onSubmit={e=>{
      e.preventDefault()
      if(!reason.trim()){say('Enter a reason first.');return}
      const data=Object.fromEntries(new FormData(e.currentTarget))
      const args:Record<string,unknown>={}
      for(const [key,value] of Object.entries(data)){
        if(value==='' && key!=='name')continue
        args[key]=['units','version','into_version'].includes(key)?Number(value):['enabled','consent'].includes(key)?value==='yes':value
      }
      if(name==='settings'){
        args.values={locale:data.locale,compact:data.compact==='yes'}
        delete args.locale
        delete args.compact
      }
      if(name==='restore'){
        try{
          const {checkpoint,values}=JSON.parse(String(data.backup))
          args.checkpoint=checkpoint
          args.values=values
          delete args.backup
        }catch{say('Invalid checkpoint file.');return}
      }
      void submit({...args,...fields,key:crypto.randomUUID(),action:name,reason})
    }}>{children}<button>{labels[name]}</button></form>
  }
  const pack=<><label>Product slug<input name="slug" required/></label><label>SKU<input name="sku" required/></label></>
  const voucher=<><label>Voucher reference<input name="reference" required/></label><label>Amount LKR<input name="amount" type="number" min=".01" step=".01" required/></label></>
  const code=<label>Coupon code<input name="code" required/></label>
  const legacy=<><label>Source ID<input name="reference" required/></label><label>Name<input name="name"/></label></>
  const checkpoint=JSON.stringify({checkpoint:profile?.details.checkpoint,values:prefs})
  return <main style={{fontSize:prefs?.compact?'14px':'16px'}}>
    <header><a href={'catalog.html'+scope+'&locale='+(prefs?.locale||'en')}>Catalog</a>
      <a href={scope+(staff?'':'&staff=1')}>{staff?'My account':'Staff controls'}</a><span>Sandbox · {outlet}</span></header>
    <h1>{staff?'Outlet controls':'Account controls'}</h1>
    <p><a href={scope+'&notices=1'+(staff?'&staff=1':'')}>{staff?'Failed order notifications':'Order inbox'}</a></p>
    {staff&&<p><a href={scope+"&imports=1"}>Catalog imports</a></p>}
    {staff&&<p><a href={scope+"&templates=1"}>Order email templates</a></p>}
    {staff?<a href={scope+"&policies=1"}>Commercial policies</a>:<PartnerStatements outlet={outlet}/>}
    <p role="status">{message}</p>
    {retry && <button disabled={busy} onClick={()=>submit(retry)}>Retry request</button>}
    <fieldset disabled={busy||!!retry}>
      <label>Reason or evidence<input required maxLength={80} value={reason} onChange={e=>explain(e.target.value)}/></label>
      {staff?<>
        <section><h2>Petty cash</h2><p>Available LKR {desk.available}</p>
          {action('fund',{},voucher)}{action('spend',{},voucher)}
        </section>
        <section><h2>Coupons</h2>
          {action('campaign',{},<>{code}<label>Category slug<input name="category" required/></label>
            <label>Product slug (optional)<input name="product"/></label>
            <label>Start<input type="date" name="starts" required/></label><label>End<input type="date" name="ends" required/></label>
            <label>Minimum LKR<input name="minimum" required/></label><label>Discount LKR<input name="discount" required/></label>
            <label>Opt-in required<input name="consent" type="checkbox" value="yes"/></label></>)}
          {action('stop',{},code)}
          {action('access',{},<><label>Member ID<input name="member" required/></label><label>Access version<input name="version" type="number" min="0" defaultValue="0" required/></label>
            <label>Access<select name="enabled"><option value="no">Disable</option><option value="yes">Restore</option></select></label></>)}
          {desk.redemptions.map(r=><p key={r.order}>{r.code} · {r.order} · {r.state} · Net LKR {r.net}</p>)}
        </section>
      </>:<>
        <section key={version}><h2>Preferences</h2>
          {action('settings',{version},<><label>Catalog language<select name="locale" defaultValue={prefs?.locale||'en'}>
            <option value="en">English</option><option value="si">සිංහල</option><option value="ta">தமிழ்</option></select></label>
            <label>Compact controls<input type="checkbox" value="yes" name="compact" defaultChecked={prefs?.compact}/></label></>)}
          {profile && <>
            <a download="preferences.json" href={'data:application/json;charset=utf-8,'+encodeURIComponent(checkpoint)}>Export checkpoint</a>
            {action('restore',{version},<label>Paste checkpoint JSON<input name="backup" required/></label>)}
            {profile.details.previous && action('undo',{version})}
          </>}
        </section>
        <section><h2>Agent requests</h2>
          {action('sample',{},<>{pack}<label>Units<input name="units" type="number" min="1" required/></label></>)}
          {action('spotlight',{},pack)}
        </section>
        <section><h2>Legacy review</h2><p>Stage references for review. Use synthetic data only.</p>
          {action('lead',{},<>{legacy}<label>Due date<input name="due" placeholder="YYYY-MM-DD"/></label></>)}
          {action('document',{},<>{legacy}<label>Agreement ID<input name="link"/></label></>)}
        </section>
      </>}
      <section><h2>Activity</h2>
        {[...desk.cases].reverse().map(row=>{
          const target={target:row.id,version:row.version}
          const issue=desk.issues[row.id]
          return <details key={row.id}><summary>{row.kind} · {row.state} · {row.reference||row.id} {issue}</summary>
            <p>{row.id} · Revision {row.version} · {row.maker}</p>
            <p>{JSON.stringify(row.details)}</p>
            {staff && row.state==='pending' && <>{action('approve',target)}{action('reject',target)}</>}
            {staff && row.state==='approved' && action('post',target)}
            {staff && row.state==='issued' && action('return',target)}
            {!staff && issue==='Duplicate lead' && action('merge',target,<><label>Keep lead ID<input name="into" required/></label><label>Keep revision<input type="number" name="into_version" min="1" required/></label></>)}
            {!staff && issue==='Missing name or invalid date' && action('correct',target,<><label>Corrected name<input name="name" required/></label><label>Corrected due date<input name="due" type="date" required/></label></>)}
            {!staff && issue==='Broken agreement' && action('archive',target)}
            {!staff && row.kind==='lead' && !issue && !row.details.dismissed && row.state==='active' && action('dismiss',target)}
          </details>
        })}
      </section>
    </fieldset>
  </main>
}

createRoot(document.getElementById('root')!).render(query.has('imports')?<CatalogImports outlet={outlet}/>:query.has('templates')?<MailTemplates outlet={outlet}/>:query.has('notices')?<OrderNotices outlet={outlet} staff={staff}/>:query.has('policies')?<Commercial outlet={outlet}/>:<Controls/>)
