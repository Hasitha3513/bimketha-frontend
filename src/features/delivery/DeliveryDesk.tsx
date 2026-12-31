import type {Pickup} from './PickupPass'
import {DeliveryPolicy,type Panel} from './DeliveryPolicy'
import type {DeliveryTerms} from '../orders/checkoutOptions'
import {useEffect,useState,type FormEvent} from 'react'
import {request,ApiError} from '../../shared/api'

type Route={id:string;kind:string;code:string;name:string;rate:string;enabled:boolean;version:number;location:string|null;capacity:number|null}
type Person={account:string;name:string;role:string}
type Shift={id:string;cashier:string;device:string;closed:string|null;expected:string;day:string}
type Order={
  pickup?:Pickup|null
  order_id:string;version:number;stage:string;driver:string|null;tracking:string|null;desk:string|null
  site:Route|null;courier:Route|null;cod:boolean;collector:string|null;settlement:string|null;restock:boolean|null
  quote:{outlet:string;total:string;address:null|{recipient:string;address:string;phone:string};options?:{delivery_terms?:DeliveryTerms|null;selected:{slot?:string};zone_name?:string;delivery_fee:string}}
  lots:{code:string;sku:string;units:number;state:string}[]
  events:{version:number;at:string;actor:string;action:string;reason:string;kind?:string;reference?:string;proof:string|null}[]
}
async function read(outlet:string,base:string,signal:AbortSignal){
  const me=await request<{id:string;memberships:{outlet:string;role:string;access?:Record<string,string>}[]}>('auth/me',undefined,signal)
  const membership=me.memberships.find(m=>m.outlet===outlet)
  const rights=membership?.access
  const role=rights?rights.delivery:membership?.role
  const manager=role==='manager',operator=manager||role==='warehouse'
  const get=<T,>(path:string)=>request<T>(base+path,undefined,signal)
  const [queue,options,people,till]=await Promise.all([
    get<Order[]>('delivery'),operator?get<Route[]>('delivery/options'):[],
    manager&&['manager','business_owner','super_admin'].includes(membership?.role||'')?get<Person[]>('staff'):[],(rights?rights.pos:manager||role==='cashier')?get<{shifts:Shift[];day:string}>('pos'):undefined
  ])
  const policy=manager&&['business_owner','super_admin'].includes(membership?.role||'')?await get<Panel>('delivery/policy'):undefined
  return {policy,owner:membership?.role==='business_owner',me:me.id,role,manager,operator,queue,options,drivers:people.filter(p=>['driver','warehouse'].includes(p.role)),
    shifts:till?.shifts.filter(s=>!s.closed&&s.cashier===me.id&&s.day===till.day)??[]}
}
function fields(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  return Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>
}

export function DeliveryDesk({outlet}:{outlet:string}){
  const base='outlets/'+encodeURIComponent(outlet)+'/'
  const [data,setData]=useState<Awaited<ReturnType<typeof read>>>()
  const [message,say]=useState('Ready')
  const [revision,refresh]=useState(0)
  const [busy,wait]=useState(true)
  const [kind,choose]=useState('zone')
  const [filter,find]=useState('')
  useEffect(()=>{
    const controller=new AbortController()
    read(outlet,base,controller.signal).then(d=>{
      if(!controller.signal.aborted){setData(d);wait(false)}
    }).catch(e=>{if(!controller.signal.aborted){setData(undefined);say(e.message);wait(false)}})
    return ()=>controller.abort()
  },[base,outlet,revision])
  function reload(){wait(true);refresh(v=>v+1)}
  async function save(path:string,body:object){
    if(busy)return
    wait(true)
    try{
      const result=await request<{stage?:string;version:number}>(base+'delivery/'+path,path==='policy'?body:{...body,key:crypto.randomUUID()})
      say('Saved · '+(result.stage||'configuration')+' · v'+result.version)
      reload()
    }catch(e){say(e instanceof ApiError?e.message:'Refresh before retrying.');wait(false)}
  }
  function config(o?:Route){
    const type=o?.kind||kind
    const locked=!!data?.policy?.active&&!data.owner
    if(locked&&o&&['zone','courier'].includes(type))return <p>Owner managed</p>
    const physical=type==='zone'||type==='site'
    return <form key={o?o.kind+o.code+o.version:kind} aria-label={o?'Edit '+o.code:'New option'} onSubmit={e=>{
      const d=fields(e)
      void save('options',{kind:type,code:d.code,name:d.name,version:o?.version??0,enabled:d.enabled==='yes',rate:d.rate||'0',capacity:d.capacity?Number(d.capacity):null,location:d.location||null,reason:d.reason})
    }}>
      {!o&&<label>Service type<select value={kind} onChange={e=>choose(e.target.value)}>{['zone','courier','site','link'].map(k=><option key={k}>{k}</option>)}</select></label>}
      <label>{type==='site'?'Source outlet':type==='link'?'Collection outlet':'Code'}<input required readOnly={!!o} defaultValue={o?.code} name="code" maxLength={64}/></label>
      <label>Name<input name="name" defaultValue={o?.name} maxLength={80} required/></label>
      {physical&&<>
        <label>{type==='zone'?'Locality in address':'Collection address'}<input name="location" maxLength={80} required defaultValue={o?.location||''}/></label>
        <label>Active orders limit<input name="capacity" type="number" min="1" max="100000" required defaultValue={o?.capacity??''}/></label>
      </>}
      {['zone','courier'].includes(type)&&<label>{type==='zone'?'Delivery fee LKR':'Courier cost LKR'}<input name="rate" type="number" min="0" step=".01" defaultValue={o?.rate??'0'} required/></label>}
      <label>Enabled<select name="enabled" defaultValue={o?.enabled===false?'no':'yes'}><option>yes</option><option>no</option></select></label>
      <label>Reason<input required maxLength={80} name="reason"/></label>
      <button disabled={busy||locked&&['zone','courier'].includes(type)}>{o?'Update':'Create option'}</button>
    </form>
  }
  const header=<><h1>Delivery desk</h1><p>Sandbox · {outlet} · {data?.role}</p>
    <button disabled={busy} onClick={reload}>Refresh dispatch</button><p role="status">{busy?'Updating…':message}</p></>
  if(!data)return header
  const {manager,role,operator,me,queue,options,shifts,drivers}=data
  const reviewer=manager||role==='reviewer'
  const cashier=manager||role==='cashier'
  function card(o:Order){
    const {stage,order_id:id,quote:q}=o
    const terms=q.options?.delivery_terms
    const source=q.outlet===outlet
    const p=o.pickup
    const address=q.address
    function action(name:string,title:string){
      const handover=['deliver','collect'].includes(name)
      const drawer=name==='settle_cod'||(name==='post'&&!!o.collector)
      return <form key={name+o.version} aria-label={title} onSubmit={e=>{
        const d=fields(e)
        if(!d.reference)delete d.reference
        void save(id,{action:name,version:o.version,...d,...(name==='inspect'?{restock:d.restock==='yes',sealed:d.sealed==='on'}:{})})
      }}>
        {name==='assign'&&<>
          <label>Courier<select required name="courier">{options.filter(x=>x.kind==='courier'&&x.enabled&&(!terms?.courier||terms.courier===x.code)).map(x=><option key={x.code} value={x.code}>{x.name} · {x.rate}</option>)}</select></label>
          {manager&&<label>Driver<select name="driver" required><option value={me}>Myself</option>{drivers.map(d=><option key={d.account} value={d.account}>{d.name} · {d.role} · {d.account.slice(0,8)}</option>)}</select></label>}
          <label>Tracking ID<input required name="tracking" maxLength={80}/></label>
        </>}
        {name==='collect'&&p&&<>
          <label>Pickup code<input name="pickup_code" required pattern="[0-9a-f]{16}" autoComplete="off"/></label>
          {p.delegated&&<label>Delegate reference<input name="delegate" required maxLength={80}/></label>}
        </>}
        {(handover||['receive','uncollected','send_pickup','accept_pickup','return_pickup','pickup_damage','pickup_missing','resolve_pickup'].includes(name))&&<label>Proof reference<input name="proof" required maxLength={80}/></label>}
        {name==='inspect'&&<label>Stock decision<select required name="restock"><option value="">Choose</option><option value="yes">Restock</option><option value="no">Discard</option></select></label>}
        {name==='inspect'&&<label><input name="sealed" type="checkbox"/>Verified sealed, safe and saleable</label>}
        {name==='post'&&<label>Refund evidence reference<input name="reference" maxLength={80}/></label>}
        {o.cod&&(handover||name==='settle_cod')&&<label>Cash received LKR<input name="cash" required type="number" min=".01" step=".01"/></label>}
        {drawer&&<label>Open drawer<select name="shift" required>{shifts.map(s=><option key={s.id} value={s.id}>{s.device} · LKR {s.expected}</option>)}</select></label>}
        <label>Reason<input required name="reason" maxLength={80}/></label>
        <button disabled={busy||drawer&&!shifts.length}>{title}</button>
      </form>
    }
    return <article key={id}><strong>{stage} · v{o.version} · {id}</strong>
      <p>{address?[address.recipient,address.address,address.phone].join(' · '):'Collect at '+(o.site?.name||o.desk)} · LKR {q.total}</p>
      {q.options?.zone_name&&<p>{q.options.zone_name} · Fee {q.options.delivery_fee}</p>}
      {terms&&<p>{terms.grams} g · {terms.earliest}–{terms.latest} working days · {q.options?.selected.slot} · {terms.attempts} attempts · Returns within {terms.return_days} days</p>}
      {o.cod&&<p>COD · {o.settlement?'Settled to '+o.settlement:o.collector?'Cash with '+o.collector:stage==='cancelled'?'No cash due':'Due on handover'}</p>}
      {o.courier&&<p>{o.courier.name} · {o.tracking} · Driver {o.driver}</p>}
      {o.lots.map(l=><p key={l.code}>{l.code} · {l.sku} × {l.units} · {l.state}</p>)}
      {p&&<p>Pickup v{p.revision} · Custody {p.custodian} · {p.hours} h hold
        {stage==='ready'&&p.deadline&&<> · {p.expired?'Expired':'Until'} {new Date(p.deadline).toLocaleString()} · {p.issued?'Code issued':'Awaiting customer code'}</>}</p>}
      {p&&operator&&<>
        {source&&stage==='packed'&&o.desk!==outlet&&action('send_pickup','Send to collection desk')}
        {o.desk===outlet&&stage==='pickup_transit'&&action('accept_pickup','Accept at desk')}
        {!source&&o.desk===outlet&&stage==='ready'&&p.expired&&action('return_pickup','Return to source')}
        {p.custodian===outlet&&['ready','pickup_transit','pickup_return'].includes(stage)&&<>
          {action('pickup_damage','Report damage')}{action('pickup_missing','Report missing')}
        </>}
        {source&&manager&&stage==='pickup_issue'&&o.events.at(-1)?.actor!==me&&action('resolve_pickup','Confirm recovery for inspection')}
      </>}
      {source&&operator&&<>
        {!o.desk&&(manager||!o.driver||o.driver===me)&&['queued','picked','packed','failed'].includes(stage)&&action('assign','Assign route')}
        {stage==='queued'&&action('pick','Pick')}
        {(!p||stage!=='ready')&&['picked','packed','ready'].includes(stage)&&action('unpick','Undo pick')}
        {stage==='picked'&&action('pack','Pack')}
        {stage==='packed'&&o.courier&&action('dispatch','Dispatch')}
        {(stage==='pickup_return'||stage==='ready'&&(!p||p.expired&&o.desk===outlet))&&action('uncollected','Receive uncollected order')}
        {stage==='failed'&&(!terms||o.events.filter(e=>e.action==='fail').length<terms.attempts)&&action('retry','Retry route')}
        {['failed','authorized'].includes(stage)&&action('receive','Receive return')}
        {['held','inspected','approved'].includes(stage)&&action('inspect','Inspect return')}
      </>}
      {stage==='ready'&&o.desk===outlet&&(!p||p.issued&&!p.expired)&&(operator||cashier)&&action('collect','Collect')}
      {source&&o.driver===me&&stage==='dispatched'&&<>
        {action('checkpoint','Record checkpoint')}{action('deliver','Deliver')}{action('fail','Report failure')}
      </>}
      {source&&o.collector&&o.collector!==me&&!o.settlement&&cashier&&action('settle_cod','Settle COD')}
      {source&&manager&&stage==='cancel_requested'&&<>{action('authorize','Approve cancellation')}{action('reject','Reject cancellation')}</>}
      {source&&reviewer&&stage==='requested'&&<>{action('authorize','Authorize return')}{action('reject','Reject return')}</>}
      {o.restock!==null&&<p>Inspection · {o.restock?'Restock':'Discard'}</p>}
      {source&&reviewer&&stage==='inspected'&&action('approve','Approve decision')}
      {source&&stage==='approved'&&(o.collector?cashier&&o.settlement:reviewer)&&action('post','Post return')}
      <details><summary>Tracking and proof</summary>{o.events.map(x=><p key={x.version}>{x.at} · {x.action} · {x.actor} · {x.reason} · {x.proof} {x.kind} {x.reference}</p>)}</details>
    </article>
  }
  return <section className="deliveryDesk">{header}
    {data.policy&&<DeliveryPolicy key={data.policy.version+'-'+!!data.policy.pending} panel={data.policy} options={options} actor={me} owner={data.owner} busy={busy} save={save}/>}
    {manager&&<details><summary>Delivery settings</summary>
      <p>Match a locality in the saved address. Add a site at the collection outlet and a matching link at the source.</p>
      {config()}
      {options.map(o=><details key={o.kind+o.code}><summary>{o.kind} · {o.name} · {o.enabled?'Active':'Disabled'}</summary>
        {o.kind==='site'&&<p>Store finder page slug for {o.code} · <code style={{overflowWrap:'anywhere'}}>outlet-{o.id}</code></p>}
        {config(o)}</details>)}
    </details>}
    {cashier&&<p>COD settlement requires a different staff member with an open <a href={'/pos.html?outlet='+encodeURIComponent(outlet)}>POS drawer</a>.</p>}
    <h2>Dispatch board</h2>
    <label>Filter orders<input value={filter} onChange={e=>find(e.target.value)} placeholder="Order, stage or tracking ID"/></label>
    {queue.filter(o=>[o.order_id,o.tracking,o.stage].join(' ').toLowerCase().includes(filter.toLowerCase())).map(card)}
    {!queue.length&&<p>No shipments in this queue.</p>}
  </section>
}
