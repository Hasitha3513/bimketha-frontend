import {TaxLine,type Breakdown} from '../catalog/TaxLine'
import {preview,type Terms as TaxTerms} from './tax'
import {Conditions,type Terms} from '../identity/LoyaltyPolicy'
import {useEffect,useState,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {request,type Page} from '../catalog/published'
import {logo} from '../../shared/brand'
import {referralCode} from './referral'
import {Display,DisplayLink,Scanner,Training,type Item} from './ApiStation'
import {OfflineSettings,type Panel,type OfflineWindow} from './OfflineSettings'
import {deviceQueue,offlineBlock,type Ticket} from './offlineQueue'
import './register.css'
import './ticket.css'
import {PaperChoice,printTicket} from './PaperChoice'

const params = new URLSearchParams(location.search)
const outlet = params.get('outlet') || 'hq'
const device = params.get('device') || 'T1'
const endpoint = 'outlets/'+encodeURIComponent(outlet)+'/pos'
const catalog = 'catalog.html?outlet='+encodeURIComponent(outlet)
type Register = {referrals:boolean;device:string;active:boolean;name:string;version:number}
type Shift = {counted:string|null;day:string;id:string;cashier:string;device:string;expected:string;version:number;closed:string|null}
type Customer={id:string;name:string;available:string}
type Receipt = {method:string|null;points:string;saving:string;estimate?:string;id:string;total:string;cash:string;electronic:string;change:string;
  lines:(Item & {name:string;subtotal:string;breakdown?:Breakdown})[];device:string;at:string;offline:boolean;outlet:string}

function ReceiptCopy({sale}:{sale:Receipt}){
  const [printed,setPrinted]=useState(false)
  const [preview,setPreview]=useState(false)
  const [warning,warn]=useState('')
  const ticket=useRef<HTMLElement>(null)
  function printCopy(){
    const copy=ticket.current
    if(!copy)return
    warn('')
    try{
      printTicket(copy)
      setPrinted(true)
    }catch{
      setPreview(true)
      warn('Printing unavailable. Save the selected receipt as text or try a browser with print support.')
    }
  }
  function saveCopy(){
    const copy=ticket.current
    if(!copy)return
    try{
      const file=new Blob([copy.innerText+'\n'],{type:'text/plain;charset=utf-8'})
      const a=document.createElement('a')
      a.href=URL.createObjectURL(file)
      a.download='receipt-'+sale.id+'.txt'
      try{a.click()}finally{window.setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
    }catch{
      warn('Saving is unavailable. Copy only the receipt shown below.')
    }
  }
  return <>
    <button type="button" onClick={printCopy}>{printed?'Reprint receipt':'Print receipt'}</button>
    <button type="button" aria-expanded={preview} onClick={()=>setPreview(!preview)}>{preview?'Hide receipt preview':'Receipt preview'}</button>
    <div className="ticket-preview" data-preview={preview}>
    {preview&&<button type="button" onClick={saveCopy}>Save receipt text</button>}
    <article className="api-ticket" ref={ticket}>
      <strong>BIMKETHA · SANDBOX</strong>
      <p>Receipt copy · {sale.offline?'Synced offline sale':'Online sale'}</p>
      <p>{sale.outlet} / {sale.device}</p>
      <p>{sale.id}</p>
      <p>{sale.at}</p>
      <hr/>
      {sale.lines.map(line=><p key={line.slug+'/'+line.sku}>{line.name} · {line.sku}<br/>
        {line.units} × {line.price} = {line.subtotal}<TaxLine part={line.breakdown}/></p>)}
      <hr/>
      <p>Discount {sale.saving} · Points {sale.points}</p><p>{sale.method?.toUpperCase()}</p>
      <strong>Total LKR {sale.total}</strong>
      <p>Net cash {sale.cash}</p><p>{sale.method==='store_credit'?'Store credit':'Electronic'} {sale.electronic}</p><p>Change {sale.change}</p>
      <p>Test only · No tax invoice</p>
    </article></div>
    {warning&&<p role="alert">{warning}</p>}
  </>
}
type Result = {status:string;sale?:Receipt;reason?:string;review?:string}
type Till = {tax?:TaxTerms;loyalty?:Terms&{version:number};exchanges:boolean;store_credit:boolean;offline_roles:string[];offline_windows:OfflineWindow[];offline_policies:Panel[];lots:{product:string;sku:string;code:string;size_g:number;available:number;expiry:string}[]
  postings:{kind:string;tender:string;shift:string;amount:string}[];role:string;movements:{shift:string;action:string;amount:string;reason:string;at:string}[];registers:Register[];shifts:Shift[];day:string;receipts:Receipt[]
  reviews:{shift:string;id:string;kind:string;state:string;reason:string;actor:string;receipt:string|null;payload:Record<string,unknown>;estimate:unknown}[]
  closes:{day:string;store_credit:string;expected:string;counted:string;net_cash:string;electronic:string;sales:string;refunds:string;variance:string}[]}
type Staff = {id:string;name:string;memberships?:{role:string;outlet:string;access:Record<string,string>}[]}
type Data = {user:Staff;till:Till;page:Page;loaded:number;clock:number}
const {key,pending,save,lock}=deviceQueue(outlet,device)
function AutoSync({enabled,sync}:{enabled:boolean;sync:()=>void}){
  const attempted=useRef(false)
  useEffect(()=>{
    if(!enabled||attempted.current)return
    const id=setTimeout(()=>{attempted.current=true;sync()},1000)
    return ()=>clearTimeout(id)
  },[enabled,sync])
  return null
}

async function load():Promise<Data>{
  const user=await request<Staff>('auth/me')
  const loaded=performance.now(),clock=Date.now()
  const till=await request<Till>(endpoint)
  const page=await request<Page>('products?outlet='+encodeURIComponent(outlet))
  let cursor=page.next_cursor
  while(cursor){
    const next:Page=await request<Page>('products?'+new URLSearchParams({outlet,cursor}))
    page.items.push(...next.items)
    cursor=next.next_cursor
  }
  return {user,till,page,loaded,clock}
}

function RegisterApp(){
  const [collected,collect]=useState<Record<string,string>>({})
  const [permit,setPermit]=useState('')
  const [proof,setProof]=useState<Record<string,string>>({})
  const [data,setData]=useState<Data>()
  const [busy,setBusy]=useState(true)
  const [message,say]=useState('Connecting…')
  const [items,setItems]=useState<Item[]>([])
  const [ref,setRef]=useState('')
  const [buyer,setBuyer]=useState('')
  const [cash,setCash]=useState('')
  const [electronic,setElectronic]=useState('')
  const [search,setSearch]=useState('')
  const [online,setOnline]=useState(navigator.onLine)
  const [training,practice]=useState(false)
  const [method,payBy]=useState('card')
  const [member,identify]=useState<Customer>()
  const [redemption,redeem]=useState('')
  const [points,spend]=useState('')
  const [discount,apply]=useState('')
  const [queue,setQueue]=useState<Ticket[]>([])
  useEffect(()=>{
    let live=true
    const syncStatus=()=>setOnline(navigator.onLine)
    window.addEventListener('online',syncStatus)
    window.addEventListener('offline',syncStatus)
    load().then(async d=>{
      const tickets=await pending(d.user.id)
      if(live){setData(d);setQueue(tickets);say('')}
    })
      .catch(()=>{if(live)say('Check your outlet access and saved ticket storage. Preserve browser data and retry.')})
      .finally(()=>{if(live)setBusy(false)})
    return ()=>{live=false;window.removeEventListener('online',syncStatus);window.removeEventListener('offline',syncStatus)}
  },[])
  if(!data)return <main><h1>POS sandbox</h1><p role="status">{message}</p><a href={catalog}>Sign in at the catalog</a> · <a href={location.href}>Retry</a></main>
  const {user,till,page}=data
  const manager=till.role==='manager'
  const membership=user.memberships?.find(m=>m.outlet===outlet)
  const permits=(action:string)=>!membership||membership.role==='manager'||membership.role==='reviewer'||membership.access?.[action]==='allow'
  const shop=till.registers.find(r=>!r.device)
  const terminal=till.registers.find(r=>r.device===device)
  const active=shop?.active && terminal?.active
  const shift=till.shifts.find(s=>s.device===device && !s.closed && s.cashier===user.id)
  const windowState=till.offline_windows.find(w=>w.shift===shift?.id)
  const packs=page.items.flatMap(p=>p.packs.map(pack=>{
    const lots=till.lots.filter(l=>l.product===p.id&&l.sku===pack.sku&&l.size_g===pack.size*(pack.unit==='kg'?1000:1))
    return {...pack,name:p.name,slug:p.slug,revision:p.revision,lots,codes:lots.map(l=>l.code)}
  }))
  const held=till.reviews.filter(r=>r.shift===shift?.id&&r.kind==='hold'&&r.state==='held'&&r.actor===user.id)
  const approvals=till.reviews.filter(r=>r.shift===shift?.id&&r.kind==='discount'&&r.state==='approved'&&r.actor===user.id)
  const approval=approvals.find(r=>r.id===discount)
  const saving=Number(approval?.payload.amount||0)
  const gross=items.reduce((v,i)=>v+Math.round(Number(i.price)*100)*i.units,0)/100
  const baseTotal=Number((gross-saving-Number(points)*Number(till.loyalty?.rules.value??1)).toFixed(2))
  const taxes=till.tax?preview(till.tax,items,new Map(page.items.map(p=>[p.slug,p.category.slug])),baseTotal):undefined
  const total=taxes?.due??baseTotal
  const stale=items.some(i=>!packs.some(p=>p.slug===i.slug&&p.sku===i.sku&&p.revision===i.revision&&p.price===i.price&&p.available>=i.units))
  const change=Number(cash)+Number(electronic)-total
  async function run(fn:()=>Promise<string>){
    if(busy)return
    setBusy(true)
    try{
      const result=await fn()
      say(result)
      if(navigator.onLine){
        const updated=await load()
        if(updated.user.id!==user.id){location.reload();return}
        setData(updated)
      }
    }catch(e){
      const status=(e as {status?:number}).status
      if(status===401||status===403)setData(undefined)
      say(status===422?'Check the required evidence, quantities, and payment details.':status===409?'Conflict. Refresh the register and check the shift, prices and stock.':'Could not confirm. Check saved tickets and receipt history before retrying.')
    }finally{
      try{setQueue(await pending(user.id))}
      catch{say('Cannot read saved tickets. Preserve browser data and contact an administrator.');setData(undefined)}
      setBusy(false)
    }
  }
  const command=(action:string,fields:object,done?:()=>void)=>run(async()=>{
    const result=await request<{state:string}>(endpoint,{action,key:crypto.randomUUID(),reason:'Sandbox register',...fields})
    done?.()
    return 'Register · '+result.state
  })
  async function send(ticket:Ticket){
    const {bill,offline}=ticket
    let r:Result
    try{
      r=offline?(await request<Result[]>('pos/receipts/sync',{outlet,receipts:[bill]}))[0]
        :await request<Result>(endpoint+'/receipts',bill)
    }catch(e){
      if(!offline && [403,404,409,422].includes((e as {status:number}).status))localStorage.removeItem(key(user.id,bill))
      throw e
    }
    if(r.sale || r.review)localStorage.removeItem(key(user.id,bill))
    return r.sale?'Receipt '+r.sale.id+' · LKR '+r.sale.total+' · Change '+r.sale.change:r.status+' · '+r.reason
  }
  function syncTickets(auto=false){
    return run(async()=>await navigator.locks.request(lock,async()=>{
      const results=[]
      const current=await request<Staff>('auth/me')
      if(current.id!==user.id)throw Error('Account changed')
      for(const ticket of await pending(user.id)){
        if(auto&&!ticket.offline)continue
        results.push(await send(ticket))
      }
      return results.join(' · ')||'No tickets to sync'
    }))
  }
  function clear(){
    setPermit('');setItems([]);setRef('');setBuyer('');setCash('');setElectronic('');identify(undefined);redeem('');spend('');apply('');payBy('card')
  }
  function charge(){
    return run(async()=>{
      if(!shift || !terminal || !shop || !items.length)throw Error()
      const offline=!navigator.onLine
      if(till.tax&&(offline||!taxes))return 'Check tax coverage and reconnect before charging.'
      if(offline && (Number(electronic)>0||approval||Number(points)||redemption))return 'Offline sales are cash only without redemption or discounts.'
      if(Number(electronic)>0&&method==='decline')return 'Payment declined · No sale posted'
      if(offline && member&&!windowState?.rules.earn)return 'Remove the member to continue. Offline earning is disabled.'
      const agent=referralCode(ref)
      if((ref.trim() || buyer.trim()) && !agent)return 'Enter one valid agent code or QR URL'
      if(buyer.trim() && !referralCode(buyer))return 'Invalid buyer ID'
      if(method==='store_credit'&&(!till.store_credit||!online||!member||!permit.trim()||Number(electronic)<=0))return 'Select the member and enter their authorized credit amount and code.'
      const bill={tax_version:till.tax?.version,tax_total:taxes?.due.toFixed(2),loyalty_version:Number(points)?till.loyalty?.version:undefined,credit_permit:method==='store_credit'?permit.trim():undefined,member:member?.id,points:points||'0',redemption:redemption.trim()||null,discount:approval?.id,saving:String(saving),method:Number(electronic)>0?method:null,agent,buyer:referralCode(buyer),shift:shift.id,device,items,cash:cash||'0',electronic:electronic||'0',client_id:crypto.randomUUID(),outlet_version:shop.version,device_version:terminal.version}
      const ticket={bill,offline}
      const block=await navigator.locks.request(lock,async()=>{
        if(offline){
          const tickets=await pending()
          const elapsed=Math.max(performance.now()-data!.loaded,Date.now()-data!.clock)
          const blocked=offlineBlock(windowState,elapsed,tickets,items,packs)
          if(blocked)return blocked
        }
        await save(user.id,ticket)
      })
      if(block)return block
      clear()
      return offline?'Cash ticket saved · awaiting sync':send(ticket)
    })
  }
  function adjust(row:Item,delta:number){
    const same=(item:Item)=>item.sku===row.sku && item.slug===row.slug
    const units=(items.find(same)?.units||0)+delta
    if(delta>0&&!packs.some(p=>p.sku===row.sku&&p.slug===row.slug&&p.available>=units&&units<=999)){say('No more available packs');return}
    apply('')
    setItems([...items.filter(i=>!same(i)),...(units>0?[{...row,units}]:[])])
  }
  if(training)return <Training packs={packs} exit={()=>practice(false)}/>
  return <main>
    <header><img src={logo} alt="Bimketha" width="52"/><div><b>POS sandbox</b><p>{user.name} · {till.role}</p></div>
      <span>{online?'Connected':'Offline'} · {queue.length} saved</span><a href={catalog}>Catalog</a></header>
    <h1>{shop?.name||outlet} / {terminal?.name||device}</h1>
    <div className="bar">
      <form action="/pos.html">
        <label>Outlet<input name="outlet" defaultValue={outlet} required/></label>
        <label>Terminal<input name="device" list="terminals" defaultValue={device} required/></label>
        <datalist id="terminals">{till.registers.filter(r=>r.device).map(r=><option key={r.device} value={r.device}>{r.name}</option>)}</datalist>
        <button disabled={busy||!online||!!items.length}>Switch register</button>
      </form>
      <button disabled={busy||!!items.length} onClick={()=>practice(true)}>Training mode</button>
      <PaperChoice/>
      {shift&&<DisplayLink id={shift.id} items={items} total={total}/>}
    </div>
    {!active&&<p>Outlet or terminal unavailable. Ask a manager to enable this register.</p>}
    <p>Test transactions only. Offline tickets remain on this device until sync.</p>
    {windowState&&<p>{windowState.rules.enabled?
      'Offline cash · LKR '+windowState.rules.receipt+' per ticket · '+windowState.used+'/'+windowState.rules.tickets+' synced · LKR '+windowState.spent+' of '+windowState.rules.total+' · Valid until '+new Date(windowState.expires).toLocaleString()
      :'Offline sales disabled'}</p>}
    {online&&queue.some(t=>t.offline)&&<AutoSync enabled={!busy&&!!windowState?.rules.auto_sync} sync={()=>void syncTickets(true)}/>}
    <p role="status">{message}</p>
    <fieldset disabled={busy}>
      {!!till.offline_policies.length&&<fieldset disabled={!online}>
        <OfflineSettings key={till.offline_policies.map(p=>p.device+p.version+!!p.pending).join('/')}
          roles={till.offline_roles} panels={till.offline_policies} actor={user.id} owner={membership?.role==='business_owner'} command={command}/>
      </fieldset>}
      <div className="bar">
        {manager && permits("manage_register") && shop && <button disabled={!online} onClick={()=>command('configure',{name:shop.name,active:shop.active,version:shop.version,referrals:!shop.referrals})}>{shop.referrals?'Disable':'Enable'} agent estimates</button>}
        {manager && permits("manage_register") && [shop,terminal].map((r,i)=><button key={i} disabled={!online || (i===1 && !shop)} onClick={()=>command('configure',{name:r?.name||(i?device:outlet),device:i?device:null,version:r?.version||0,active:!r?.active})}>
          {r?.active?'Suspend':'Enable'} {i?'terminal':'outlet'}</button>)}
        <button disabled={!online} onClick={()=>run(async()=> 'Updated')}>Refresh</button>
        <button disabled={!online || !queue.length} onClick={()=>syncTickets()}>Sync saved tickets</button>
        {shift&&<button disabled={!online||!!queue.length||!windowState?.rules.enabled} onClick={()=>command('renew_offline',{shift:shift.id})}>Renew offline access</button>}
      </div>
      {!shift && till.role!=='reviewer' && <form onSubmit={e=>{e.preventDefault();void command('open',{device,opening:new FormData(e.currentTarget).get('opening')})}}>
        <label>Opening cash<input name="opening" type="number" defaultValue="0" min="0" step=".01" required/></label>
        <button className="solid" disabled={!online || !active}>Open shift</button>
      </form>}
      {shift && <>
        <div className="columns"><section><h2>Products</h2>
          <Scanner packs={packs} disabled={!active} add={i=>adjust(i,1)}/>
          <input placeholder="Name or SKU" value={search} onChange={e=>setSearch(e.target.value)}/>
          <div className="packs">{packs.filter(p=>(p.name+' '+p.sku).toLowerCase().includes(search.toLowerCase())).map(p=>
            <button key={p.slug+p.sku} disabled={!active || p.available<1} onClick={()=>adjust({slug:p.slug,sku:p.sku,price:p.price,revision:p.revision,units:0},1)}>
              <b>{p.name} · {p.sku}</b><small>{p.size} {p.unit} · {p.available} available</small>{p.lots.map(l=><small key={l.code}>{l.code} · {l.available} · expires {l.expiry}</small>)}LKR {p.price}</button>)}</div>
        </section><section><h2>Current sale</h2>
          {items.map(i=><div className="bar" key={i.slug+i.sku}><b>{i.sku} × {i.units}</b><button onClick={()=>adjust(i,-1)}>−</button><button onClick={()=>adjust(i,1)}>+</button></div>)}
          {stale&&<p role="alert">Stock or revision changed. Clear and rescan affected packs.</p>}
          <div className="bar">
            <button disabled={!items.length} onClick={clear}>Clear bill</button>
            <button disabled={!active||!online||stale||!items.length||!!member||!!approval||!!ref||!!buyer||!!cash||!!electronic} onClick={()=>command('hold',{shift:shift.id,items},clear)}>Hold bill</button>
          </div>
          {held.map(r=><div className="bar" key={r.id}>
            <button disabled={!online||!active||!!items.length} onClick={()=>command('resume',{review:r.id},()=>{clear();setItems(r.payload.items as Item[])})}>Resume · {(r.payload.items as Item[]).map(i=>i.sku+' × '+i.units).join(', ')}</button>
            <button disabled={!online} onClick={()=>command('discard',{review:r.id})}>Discard hold</button>
          </div>)}
          <details><summary>Member and points</summary>
            {till.loyalty&&<Conditions terms={till.loyalty}/>}
            {!member?<form onSubmit={e=>{
              e.preventDefault()
              const id=String(new FormData(e.currentTarget).get('id')).trim()
              void run(async()=>{
                const result=await request<Customer>(endpoint+'/member',{shift:shift.id,member:id})
                identify({...result,id});return 'Member found'
              })
            }}>
              <label>Member ID<input name="id" required/></label><button disabled={!active||!online}>Look up member</button>
            </form>:<>
              <p>{member.name} · {member.available} unreserved points</p>
              <label>Approved redemption ID<input value={redemption} onChange={e=>redeem(e.target.value)}/></label>
              <label>Reserved points<input type="number" min="0" value={points} onChange={e=>spend(e.target.value)}/></label>
              <button onClick={()=>{identify(undefined);redeem('');spend('');setPermit('')}}>Remove member</button>
            </>}
          </details>
          <details><summary>Discount approval</summary>
            <form onSubmit={e=>{
              e.preventDefault()
              const fields=new FormData(e.currentTarget)
              void command('discount',{shift:shift.id,items,amount:fields.get('amount'),reason:fields.get('reason')})
            }}>
              <label>Discount LKR<input name="amount" type="number" min=".01" step=".01" required/></label>
              <label>Discount reason<input name="reason" required maxLength={80}/></label>
              <button disabled={!items.length||stale||!online||!active}>Request discount</button>
            </form>
            {approvals.map(r=><button key={r.id} disabled={!online||!active} onClick={()=>{clear();setItems(r.payload.items as Item[]);apply(r.id)}}>Load approved bill · LKR {String(r.payload.amount)} off</button>)}
          </details>
          {(saving>0||Number(points)>0)&&<p>Gross {gross.toFixed(2)} · Discount {saving} · Points {points||0}</p>}
          {till.tax&&<p>{taxes?'Tax '+till.tax.mode+' · LKR '+taxes.tax.toFixed(2)+' · v'+till.tax.version:'Missing tax rule. Check the product schedule.'} · Online required</p>}
          <h2>LKR {total.toFixed(2)}</h2>
          <form onSubmit={e=>{e.preventDefault();void charge()}}>
            {shop?.referrals && <>
              <label>Agent code or QR URL · customer referrals accepted<input value={ref} onChange={e=>setRef(e.target.value)}/></label>
              <label>Buyer ID for referral credit<input value={buyer} onChange={e=>setBuyer(e.target.value)}/></label>
            </>}
            <label>Cash tendered<input type="number" min="0" step=".01" value={cash} onChange={e=>setCash(e.target.value)}/></label>
            <label>Payment channel<select disabled={!online} value={method} onChange={e=>payBy(e.target.value)}><option value="card">Test card</option><option value="qr">Test QR</option>{till.store_credit&&<option value="store_credit">Store credit</option>}<option value="decline">Simulate decline</option></select></label>
            {method==='store_credit'&&<label>One-use credit code<input value={permit} onChange={e=>setPermit(e.target.value)} autoComplete="off"/></label>}
            <label>{method==='store_credit'?'Store credit amount':'Electronic'}<input type="number" min="0" step=".01" value={electronic} onChange={e=>setElectronic(e.target.value)} disabled={!online}/></label>
            <p>{change<0?'Due':'Change'} · {Math.abs(change).toFixed(2)}</p>
            <button className="solid" disabled={!active || stale || (!!till.tax&&(!online||!taxes)) || total<=0 || !!redemption.trim()!==!!Number(points) || Number(points)<0 || change< -0.001 || Number(electronic)>total || queue.some(q=>!q.offline)}>{online?'Charge test sale':'Save offline cash'}</button>
          </form>
        </section></div>
        <details><summary>Cash in or out</summary>
          <form onSubmit={e=>{
            e.preventDefault()
            const fields=new FormData(e.currentTarget)
            void command(String(fields.get('action')),{shift:shift.id,version:shift.version,reason:fields.get('reason'),amount:fields.get('amount')})
          }}>
            <select name="action" aria-label="Movement"><option value="cash_in">Cash in</option><option value="cash_out">Cash out</option></select>
            <label>Amount<input name="amount" type="number" step=".01" min=".01" required/></label>
            <label>Reason<input name="reason" required maxLength={80}/></label>
            <button disabled={!active || !online || !permits("cash_movements")}>Record movement</button>
          </form>
          {till.movements.filter(m=>m.shift===shift.id).map(m=><p key={m.at}>{m.action==='cash_in'?'In':'Out'} · LKR {m.amount} · {m.reason}</p>)}
        </details>
        <form onSubmit={e=>{e.preventDefault();void command('close',{shift:shift.id,version:shift.version,amount:new FormData(e.currentTarget).get('amount')})}}>
          <strong>Drawer · LKR {shift.expected}</strong>
          <label>Counted cash<input type="number" min="0" step=".01" required name="amount"/></label>
          <button disabled={!online || !!items.length || !!held.length || !!queue.length}>Close shift</button>
        </form>
      </>}
      <section><h2>Shift reports</h2>
        {till.shifts.map(s=>{
          const rows=till.postings.filter(p=>p.shift===s.id)
          const net=(tender:string)=>rows.filter(p=>p.tender===tender).reduce((n,p)=>n+(p.kind==='sale'?1:-1)*Number(p.amount),0).toFixed(2)
          return <details key={s.id}><summary>{s.day} · {s.device} · {s.closed?'Closed':'Open'} · {s.id}</summary>
            <p>Net cash {net('cash')} · Net electronic {net('electronic')} · Net store credit {net('store_credit')}</p>
            <p>Expected {s.expected} · Counted {s.counted??'Open'}</p>
            {till.movements.filter(m=>m.shift===s.id).map(m=><p key={m.at}>{m.action} · {m.amount} · {m.reason}</p>)}
          </details>
        })}
      </section>
      <section><h2>Receipts</h2>
        {till.receipts.map(r=><details key={r.id}><summary>{r.device} · LKR {r.total} · {r.id}</summary>
          {r.lines.map(l=><p key={l.slug+l.sku}>{l.sku} · {l.units} × {l.price}</p>)}
          <p>Net cash {r.cash} · {r.method==='store_credit'?'Store credit':'Electronic'} {r.electronic} · Change {r.change}</p>
          {r.estimate && <p>Referral estimate · points or LKR {r.estimate} · Subject to review</p>}
          <p>{r.method?.toUpperCase()} · Discount {r.saving} · Points {r.points}</p>
          <ReceiptCopy sale={r}/>
          {till.exchanges&&shift&&permits('request_reversal')&&<form aria-label="Exchange or return" onSubmit={e=>{
            e.preventDefault()
            const f=new FormData(e.currentTarget)
            const line=r.lines[Number(f.get('return'))]
            const pack=f.get('replace')===''?null:packs[Number(f.get('replace'))]
            void command('exchange',{shift:shift.id,receipt:r.id,reason:f.get('reason'),
              returns:[{slug:line.slug,sku:line.sku,units:Number(f.get('units'))}],
              replacements:pack?[{slug:pack.slug,sku:pack.sku,units:Number(f.get('quantity'))}]:[],
              credit:f.has('credit'),restock:f.has('restock'),sealed:f.has('sealed')})
          }}>
            <h3>Exchange or return</h3>
            <label>Original item<select name="return">{r.lines.map((l,i)=><option key={i} value={i}>{l.sku} · sold {l.units}</option>)}</select></label>
            <label>Quantity returned<input required name="units" type="number" min="1" max="999" defaultValue="1"/></label>
            <label>Exchange for<select name="replace"><option value="">Refund only</option>{packs.map((p,i)=><option key={i} value={i}>{p.sku} · LKR {p.price}</option>)}</select></label>
            <label>Replacement quantity<input required name="quantity" type="number" min="1" max="999" defaultValue="1"/></label>
            <label><input type="checkbox" name="sealed"/>Sealed, safe and saleable</label>
            <label><input type="checkbox" name="restock"/>Restock after inspection (otherwise quarantine)</label>
            {till.store_credit&&<label><input type="checkbox" name="credit"/>Offer surplus as member store credit</label>}
            <label>Case reason<input required name="reason" maxLength={80}/></label>
            <button disabled={!online}>Request exchange review</button>
          </form>}
          {!till.exchanges&&manager && r.lines.reduce((sum,l)=>sum+l.units,0)>1 && <form onSubmit={e=>{
            e.preventDefault()
            const fields=new FormData(e.currentTarget)
            const line=r.lines[Number(fields.get('line'))]
            const replacement=packs[Number(fields.get('replacement'))]
            void command('partial',{receipt:r.id,reason:fields.get('reason'),
              returns:[{slug:line.slug,sku:line.sku,units:Number(fields.get('units'))}],
              replacements:[{slug:replacement.slug,sku:replacement.sku,units:Number(fields.get('quantity'))}]})
          }}>
            <label>Return item<select name="line">{r.lines.map((l,i)=><option key={i} value={i}>{l.sku}</option>)}</select></label>
            <label>Return units<input name="units" defaultValue="1" type="number" min="1" required/></label>
            <label>Replacement<select name="replacement" required>{packs.map((p,i)=><option key={i} value={i}>{p.sku}</option>)}</select></label>
            <label>New units<input name="quantity" defaultValue="1" type="number" min="1" required/></label>
            <label>Estimate reason<input name="reason" required maxLength={80}/></label>
            <button disabled={!online}>Request partial exchange estimate</button>
          </form>}
          {shift && <form onSubmit={e=>{
            e.preventDefault()
            const fields=new FormData(e.currentTarget)
            void command('reverse',{shift:shift.id,receipt:r.id,reason:fields.get('reason'),restock:fields.has('restock'),sealed:fields.has('sealed')})
          }}>
            <label>Reason<input name="reason" required maxLength={80}/></label>
            <label><input name="restock" type="checkbox"/>Restock inspected items</label>
            <label><input name="sealed" type="checkbox"/>Verified sealed, safe and saleable</label>
            <button disabled={!online||!permits("request_reversal")}>Request full reversal</button>
          </form>}
        </details>)}
      </section>
      <section><h2>Reviews</h2>{till.reviews.filter(r=>r.kind!=='hold').map(r=><details key={r.id}><summary>{r.kind} · {r.state} · {r.reason}</summary>
        {r.kind==='exchange'?<ExchangeReview row={r}/>:<p>{JSON.stringify(r.payload)} {r.kind!=='partial'&&r.estimate ? JSON.stringify(r.estimate) : ''}</p>}
        {r.kind==='partial'&&!!r.estimate&&<ExchangeEstimate value={r.estimate as Record<string,string>}/>}
        {online && permits('review_pos_requests') && till.role!=='cashier' && r.actor!==user.id && (r.state==='pending' || r.state==='approved') && <>
          {r.kind==='exchange'&&r.state==='approved'&&Number((r.estimate as {collect:string}).collect)>0&&<label>Cash difference received (LKR)<input type="number" step=".01" min="0" value={collected[r.id]||''} onChange={e=>collect({...collected,[r.id]:e.target.value})}/></label>}
          {['reverse','exchange'].includes(r.kind)&&r.state==='approved'&&<label>Refund evidence reference<input maxLength={80} value={proof[r.id]||''} onChange={e=>setProof({...proof,[r.id]:e.target.value})}/></label>}
          {r.kind!=='replay' && !(r.kind==='discount'&&r.state==='approved') && <button onClick={()=>command(r.state==='approved'?'post':'approve',{review:r.id,collected:collected[r.id]||'0',reference:proof[r.id]?.trim()||undefined})}>{r.state==='approved'?'Post':'Approve'}</button>}
          <button onClick={()=>command('reject',{review:r.id})}>Reject</button></>}
      </details>)}</section>
      {till.role!=='cashier' && <section><h2>Business day</h2>{manager&&permits("close_day")&&<button disabled={!online || !!shift || !!queue.length} onClick={()=>command('close_day',{day:till.day})}>Close day · {till.day}</button>}
        {till.closes.map(c=><p key={c.day}>{c.day} · Sales {c.sales} · Refunds {c.refunds} · Variance {c.variance}<br/>Cash {c.net_cash} · Electronic {c.electronic} · Expected {c.expected} · Counted {c.counted}</p>)}</section>}
    </fieldset>
  </main>
}
createRoot(document.getElementById('root')!).render(params.has('display')?<Display id={params.get('display')!}/>:<RegisterApp/>)

function ExchangeEstimate({value}:{value:Record<string,string>}){
  return <div>
    <b>Estimate only · No stock or payment posted</b>
    <p>Original credit LKR {value.original} · Replacement LKR {value.replacement} · Difference LKR {value.difference}</p>
    {value.collect!==undefined&&<p>Collect LKR {value.collect} · Refund cash LKR {value.refund_cash} · Electronic LKR {value.refund_electronic}</p>}
  </div>
}

function ExchangeReview({row}:{row:Till['reviews'][number]}){
  type Item={sku:string;units:number}
  const q=row.estimate as {tax_credit?:string;original:string;replacement:string;refund_cash:string;refund_electronic:string;credit:string;collect:string;expires?:string;issued?:Item[];rewards?:Record<string,string>}
  const items=(rows:Item[])=>rows.map(i=>i.units+' × '+i.sku).join(', ')
  return <article>
    <strong>Receipt {row.receipt}</strong>
    <p>Case {row.id}</p>
    <p>Return {items(row.payload.returns as Item[])} · {row.payload.restock?'Restock':'Quarantine'} · Original credit LKR {q.original}</p>
    {q.tax_credit&&<p>Tax credit · LKR {q.tax_credit}</p>}
    <p>Replacement {items(row.payload.replacements as Item[])||'None'} · LKR {q.replacement}</p>
    <p>Collect LKR {q.collect} · Refund cash LKR {q.refund_cash} · Electronic LKR {q.refund_electronic} · Store credit LKR {q.credit}</p>
    {row.state==='pending'&&<p>Approval reserves stock for 15 minutes. Hand over only after posting.</p>}
    {row.state==='approved'&&q.expires&&<p>Post before {new Date(q.expires).toLocaleTimeString()} or reject and request again. {row.payload.credit?'Member must accept in Store credit.':''}</p>}
    {row.state==='posted'&&<p>Issued {items(q.issued||[])||'None'} · {Object.entries(q.rewards||{}).map(([k,v])=>k+' '+v).join(' · ')}</p>}
  </article>
}
