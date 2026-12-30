import {Insights,ProductChoice} from './Insights'
import {Upload,imagePath} from '../catalog/Asset'
import {useEffect,useState,type FormEvent} from 'react'
import {createRoot} from 'react-dom/client'
import {ApiError,request} from '../../shared/api'
import {logo} from '../../shared/brand'
import '../pos/register.css'
import '../records/operations.css'
import './club.css'

type Row={id:string;created:string;version:number;kind:string;owner?:string;state:string;parent?:string;details:Record<string,unknown>}
type User={id:string;memberships:{outlet:string;role:string;access?:Record<string,string>}[]}
type Report={metrics:Record<string,string>;net:string;online:string;till:string;open_tasks:number}
const params=new URLSearchParams(location.search)
const outlet=params.get('outlet')||'hq'
const root='outlets/'+encodeURIComponent(outlet)+'/engagement/'
const pages=['page','recipe','guide']
const forms:Record<string,string[]>={
  plan:['title','slug','sku','units','days','due'],gift:['title','slug','sku','units','recipient','message'],
  review:['title','body','slug','rating'],community_recipe:['title','body','slug','rating'],
  consent:['enabled'],page:['title','body','slug','media','base'],recipe:['title','body','slug','media','base'],
  guide:['title','body','slug','media','base'],course:['origin'],template:['title','en','si','ta'],
  rule:['metric','operator','threshold','task']
}
const options:Record<string,string[]>={days:['7','14','30','60'],enabled:['Yes','No'],rating:['5','4','3','2','1'],
  metric:['stock','expiry','payments','returns','failures','tickets','variance','payouts','overdue'],
  operator:['ge','le'],task:['task','review','risk']}
const defaults:Record<string,string>={units:'1',base:'0',media:'/media/1.jpeg',en:'Hello {name}',si:'ආයුබෝවන් {name}',ta:'வணக்கம் {name}'}
const admin=[...pages,'course','template','rule']
function preview(row:Row){
  return <dl>{Object.entries(row.details).filter(([k])=>!['title','timeline','history'].includes(k)).map(([k,v])=>
    <div key={k}><dt>{k}</dt><dd>{typeof v==='object'?JSON.stringify(v):String(v)}</dd></div>)}</dl>
}
function Club(){
  const [locale,language]=useState(['en','si','ta'].includes(params.get('locale')||'')?params.get('locale')!:'en')
  const [user,setUser]=useState<User>()
  const [live,setLive]=useState<Row[]>([])
  const [mine,setMine]=useState<Row[]>([])
  const [staff,setStaff]=useState<Row[]>([])
  const [report,setReport]=useState<Report>()
  const [action,select]=useState(import.meta.env.MODE==='api'&&params.has('studio')?'page':'plan')
  const [message,notice]=useState('Loading…')
  const [busy,setBusy]=useState(false)
  const [update,refresh]=useState(0)
  const [category,filter]=useState('all')
  const [query,search]=useState('')
  const membership=user?.memberships.find(m=>m.outlet===outlet)
  const rights=membership?.access
  const role=rights?rights.engagement:membership?.role
  const manager=role==='manager'
  const [reason,setReason]=useState('')
  const [asset,chooseAsset]=useState(defaults.media)
  function restore(row:Row){
    const {slug,title,body,media,locale}=row.details
    const current=staff.find(r=>r.kind===row.kind&&r.details.slug===slug&&r.details.locale===locale&&['published','withdrawn'].includes(r.state))
    void run(row.kind,true,undefined,{slug,title,body,locale,media,base:current?.details.release||0})
  }
  useEffect(()=>{
    let current=true
    async function load(){
      const u=await request<User>('auth/me').catch((e)=>{if(e.status!==401)throw e;return undefined})
      const access=u?.memberships.some(m=>m.outlet===outlet&&['manager','reviewer'].includes(m.access?.engagement??m.role))
      const [content,personal,queue,stats]=await Promise.all([
        request<Row[]>(root+(query?'assistant?q='+encodeURIComponent(query)+'&':'published?')+'locale='+locale),
        u?request<Row[]>(root+'mine'):[],access?request<Row[]>(root+'staff'):[],access?request<Report>(root+'report'):undefined])
      if(!current)return
      if(!access||!u?.memberships.some(m=>m.outlet===outlet&&(m.access?.engagement??m.role)==='manager'))select(a=>admin.includes(a)?'plan':a)
      setUser(u);setLive(content);setMine(personal);setStaff(queue);setReport(stats)
      notice(m=>m==='Loading…'?'Ready':m)
    }
    load().catch(error=>{
      if(!current)return
      setUser(undefined);setMine([]);setStaff([]);setReport(undefined);setLive([])
      notice(error instanceof ApiError ? error.message : 'Unable to load this outlet.')
    })
    return ()=>{current=false}
  },[update,locale,query])
  async function run(a:string,isStaff:boolean,row?:Row,extra:Record<string,unknown>={}){
    if(busy)return
    setBusy(true)
    try{
      const result=await request<Row>(root+(isStaff?'staff':'mine'),{action:a,key:crypto.randomUUID(),reason:reason.trim()||a,
        target:row?.id,version:row?.version,...extra})
      notice('Saved · '+result.state)
      refresh(n=>n+1)
      setReason('')
    }catch(e){
      if(e instanceof ApiError && [0,401].includes(e.status))return notice(e.message)
      const status=(e as {status:number}).status
      notice(status===409?'Conflict or stale version. Refresh before continuing.':status===403?'Permission or consent required.':'Check your selection and field values.')
    }finally{setBusy(false)}
  }
  function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    const data=Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>
    const extra:Record<string,unknown>={...data}
    if(data.product){
      const [slug,sku]=data.product.split('/')
      delete extra.product
      extra.slug=slug
      data.slug=slug;data.sku=sku
    }
    if(bundle){
      extra.items=[{slug:data.slug,sku:data.sku,units:Number(data.units)}]
      delete extra.slug;delete extra.sku;delete extra.units
    }
    if(action==='consent'){extra.enabled=data.enabled==='Yes';extra.version=mine.find(r=>r.kind==='consent')?.version||0}
    if([...pages,'review','community_recipe','course','consent'].includes(action))extra.locale=locale
    if(data.media==='')delete extra.media
    for(const k of ['rating','days','base'])if(data[k]!=null)extra[k]=Number(data[k])
    void run(action,admin.includes(action),undefined,extra)
  }
  const shown=live.filter(r=>category==='all'||r.kind===category)
  const bundle=['plan','gift'].includes(action)
  const customerProduct=bundle||['review','community_recipe'].includes(action)
  function entry(r:Row,area:'staff'|'mine'|'public'){
    const d=r.details,work=area==='staff'
    const own=r.owner===user?.id
    const history=(r.kind==='job'?d.history:d.timeline) as {at:string;state:string;locale?:string;sent?:number;skipped?:number;alert?:string;status?:number}[]|undefined
    const actions:string[]=[]
    if(area==='mine'){
      if(r.kind==='plan')actions.push(...(r.state==='active'?['prepare','pause','cancel']:r.state==='paused'?['resume','cancel']:[]))
      if(['due','ready'].includes(r.state))actions.push('collect')
      if(r.kind==='message'&&r.state!=='archived')actions.push(...(r.state==='unread'?['read','archive']:['archive']))
    }
    if(work){
      if(manager&&own&&r.state==='draft')actions.push('submit')
      if(manager&&own&&pages.includes(r.kind)&&['draft','submitted','approved','rejected'].includes(r.state))actions.push('discard')
      if(!own&&r.state==='submitted')actions.push('approve','reject')
      if(manager&&r.state==='approved')actions.push('publish')
      if(manager&&r.state==='published')actions.push('unpublish',...(r.kind==='rule'?['evaluate']:[]))
      if(manager&&r.kind==='job'){
        if(['queued','retry'].includes(r.state))actions.push('run_due')
        if(r.state==='blocked'&&own)actions.push('retry_job')
        if(['queued','blocked','retry'].includes(r.state))actions.push('stop_job')
      }
      if(r.state==='open'&&r.kind==='flag')actions.push('dismiss')
      if(manager&&r.state==='open'&&r.kind==='task')actions.push('resolve')
    }
    if(area==='public'&&user&&['review','community_recipe'].includes(r.kind))actions.push('flag')
    const revise=work?own&&manager&&pages.includes(r.kind)&&['draft','rejected'].includes(r.state):area==='mine'&&r.state==='rejected'
    return <article key={r.id} data-entry={r.kind} data-area={area}>
      <small>{r.kind} · {r.state} · v{r.version}</small>
      <h3>{String(d.title||d.metric||r.kind)}</h3>
      {area==='mine'&&r.kind==='certificate'&&<p>Certificate ID · {r.id} · Course {r.parent}</p>}
      {area==='mine'&&r.kind==='renewal'&&r.state==='collected'&&<a href={'/?account&outlet='+encodeURIComponent(outlet)}>Review your bag</a>}
      {area==="mine"&&r.kind==="gift" &&r.state==="collected"&&<a href={"/catalog.html?"+new URLSearchParams({outlet,locale,gift:r.id})}>Review collected gift</a>}
      {area==='public'?<>
        {d.media&&typeof d.media==='string'?<img width="160" alt="" src={imagePath(d.media,outlet)}/>:null}
        <p>{String(d.body||'')}</p>
        {user&&r.kind==='course'&&(mine.some(c=>c.kind==='certificate'&&c.parent===r.id)?<p>Certificate awarded · See My activity</p>:<form onSubmit={e=>{e.preventDefault();void run('attempt',false,r,{answer:new FormData(e.currentTarget).get('answer')})}}>
          <label>{String(d.question)} {String(d.options||'')}<input required name="answer"/></label><button>Submit answer</button></form>)}
      </>:preview(r)}
      {area==='mine'&&r.kind==='message'&&<p>Received {new Date(r.created).toLocaleString()}</p>}
      {history&&history.length>0&&<details>
        <summary>{work?'Execution history':'Change history'} · {history.length}</summary>
        <ol>{history.map((event,index)=><li key={index}>
          {new Date(event.at).toLocaleString()} · {event.state} {event.locale}
          {event.sent!==undefined&&' · Inbox deliveries '+event.sent+' · Skipped '+event.skipped}
          {event.alert&&' · Alert '+event.alert}{event.status&&' · Check permissions or publication ('+event.status+')'}
        </li>)}</ol>
      </details>}
      {work&&pages.includes(r.kind)&&<details>
        <summary>Preview · {String(d.slug)} · {String(d.locale)} · release {String(d.release||'draft')}</summary>
        {typeof d.media==='string'&&<img width="180" alt="" src={imagePath(d.media,outlet,true)}/>}
        <h3>{String(d.title)}</h3><p>{String(d.body)}</p>
        {manager&&['published','withdrawn','replaced'].includes(r.state)&&<button disabled={!reason.trim()} onClick={()=>restore(r)}>Restore as draft</button>}
      </details>}
      {work&&<small>{r.id} · Owner {r.owner} {r.parent&&' · Linked '+r.parent}</small>}
      <div className="bar">{actions.map(a=><button key={a} disabled={work&&!reason.trim()} onClick={()=>run(a,work,r)}>{a==='collect'&&r.kind==='gift'?'Redeem gift':a.replaceAll('_',' ')}</button>)}</div>
      {revise&&<form onSubmit={e=>{e.preventDefault();void run('revise',work,r,Object.fromEntries(new FormData(e.currentTarget)))}}>
        <label>Revised title<input required name="title" defaultValue={String(d.title)}/></label>
        <label>Revised text<textarea required name="body" defaultValue={String(d.body)}/></label><button>Revise</button></form>}
      {manager&&work&&['rule','template'].includes(r.kind)&&r.state==='published'&&<form onSubmit={e=>{
        e.preventDefault()
        const data=new FormData(e.currentTarget)
        void run('schedule',true,r,{due:new Date(String(data.get('due'))).toISOString(),audience:data.get('audience')||'all'})
      }}>
        {r.kind==='template'&&<label>Marketing audience<select name="audience">
          <option value="all">All opted-in members</option><option value="si">Sinhala</option><option value="ta">Tamil</option><option value="en">English</option>
        </select></label>}
        <label>Run at · device time<input type="datetime-local" required name="due"/></label>
        <button disabled={!reason.trim()}>Schedule {r.kind==='template'?'campaign':'rule'}</button>
      </form>}
      {manager&&work&&r.kind==='template'&&r.state==='published'&&<form onSubmit={e=>{e.preventDefault();void run('notify',true,r,{recipient:new FormData(e.currentTarget).get('recipient')})}}>
        <label>Consenting member<select required name="recipient">{staff.filter(c=>c.kind==='consent'&&c.state==='enabled').map(c=><option key={c.id}>{c.owner}</option>)}</select></label>
        <button>Deliver to inbox</button></form>}
    </article>
  }
  return <main className="operations club">
    <header><img src={logo} width="52" alt="Bimketha"/><div><b>Community & refills</b><small>Sandbox · {outlet}</small></div>
      <span><a href={'/catalog.html?outlet='+encodeURIComponent(outlet)+'&locale='+locale}>Store & sign-in</a></span></header>
    <p role="status">{message}</p>
    <fieldset disabled={busy}>
      {user&&<nav className="bar" aria-label="Member services">
        <a href={'/?account&outlet='+encodeURIComponent(outlet)+'&locale='+locale}>Gift card redemption &amp; account</a>
        <a href="#activity">Subscriptions, certificates &amp; inbox</a>
        <button onClick={()=>select('consent')}>Marketing preferences</button>
      </nav>}
      <form onSubmit={e=>{e.preventDefault();filter('all');search(String(new FormData(e.currentTarget).get('q')).trim())}}>
        <label>Language<select value={locale} onChange={e=>language(e.target.value)}><option value="en">English</option><option value="si">සිංහල</option><option value="ta">தமிழ்</option></select></label>
        <p>BIM AI · Search published content in the selected language.</p>
        <label>Ask about published guides, pages and recipes<input name="q" type="search" maxLength={100}/></label>
        <button>Search</button><button type="reset" onClick={()=>{filter('all');search('')}}>Show all</button>
      </form>
      <section><h2>{query?'Search results':'Published library'}</h2><label>Library section<select value={category} onChange={e=>filter(e.target.value)}>
        <option value="all">All publications</option><option value="guide">Support guides</option><option value="page">Pages</option><option value="recipe">Recipes</option><option value="review">Community reviews</option><option value="community_recipe">Community recipes</option><option value="course">Lessons and quizzes</option>
      </select></label>{shown.length?shown.map(r=>entry(r,'public')):<p>No published matches.</p>}</section>
      {user&&<div className="columns">
        <section><h2>Create</h2><label>Activity<select aria-label="Activity" value={action} onChange={e=>select(e.target.value)}>{Object.keys(forms).filter(k=>manager||!admin.includes(k)).map(k=><option key={k}>{k}</option>)}</select></label>
          {pages.includes(action)&&<>
            {action==='page'&&<p>Use home, shop, offers, category-…, product-…, story-01, story-02, faq-…, academy, contact, privacy, terms, refund or shipping. For seasonal-theme enter classic or festive as the body. For agent-example enter a sample whole percentage from 1 to 100. This never sets commission terms. For store hours copy the outlet-… slug from the collection site’s delivery settings. Enter the town as the title and the address and hours in the body. Use the current release as base, or 0 for a new slot.</p>}
            <Upload working={setBusy} outlet={outlet} reason={reason} onSave={chooseAsset}/>
          </>}
          <form key={action} onSubmit={save}>
            {customerProduct&&<ProductChoice key={locale} outlet={outlet} locale={locale} bundle={bundle}/>}
            {action==='consent'&&<p>Marketing inbox only · {mine.find(r=>r.kind==='consent')?.state||'disabled'}. Order email preferences are separate.</p>}
            {forms[action].filter(k=>!customerProduct||!['slug','sku'].includes(k)).map(k=><label key={k}>{k}{k==='media'?<input name={k} value={asset} onChange={e=>chooseAsset(e.target.value)}/>:options[k]?<select name={k} defaultValue={k==='enabled'?(mine.find(r=>r.kind==='consent')?.state==='enabled'?'Yes':'No'):undefined}>{options[k].map(v=><option key={v}>{v}</option>)}</select>:
              ['body','message'].includes(k)?<textarea required name={k}/>:<input required name={k} defaultValue={defaults[k]} type={k==='due'?'date':'text'}/>}</label>)}
            <button className="solid">Save {action}</button>
          </form>
          <small>Collect adds items to your bag. Checkout is separate.</small>
        </section>
        <section id="activity"><h2>My activity</h2>{mine.map(r=>entry(r,'mine'))}</section>
      </div>}
      {report&&<Insights root={root} manager={manager}/>}
      {report&&<section><h2>Outlet report</h2>
        <p>Net LKR {report.net} · Online {report.online} · Till {report.till} · Open tasks {report.open_tasks}</p>
        <p>{Object.entries(report.metrics).map(([k,v])=>k+' '+v).join(' · ')}</p>
        <h2>Staff review</h2><p>Sandbox inbox only. Jobs require the scheduler or Run due. Refresh to see worker results.</p>
        <button onClick={()=>refresh(n=>n+1)}>Refresh activity</button><label>Decision reason<input maxLength={80} value={reason} onChange={e=>setReason(e.target.value)}/></label>
        {staff.map(r=>entry(r,'staff'))}</section>}
    </fieldset>
  </main>
}
createRoot(document.getElementById('root')!).render(<Club/>)
