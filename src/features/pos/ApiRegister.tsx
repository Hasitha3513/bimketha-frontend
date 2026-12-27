import {useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {request,type Page} from '../catalog/published'
import {logo} from '../../shared/brand'
import {referralCode} from './referral'
import './register.css'
import './ticket.css'

const params = new URLSearchParams(location.search)
const outlet = params.get('outlet') || 'hq'
const device = params.get('device') || 'T1'
const endpoint = 'outlets/'+encodeURIComponent(outlet)+'/pos'
const catalog = 'catalog.html?outlet='+encodeURIComponent(outlet)
type Register = {referrals:boolean;device:string;active:boolean;name:string;version:number}
type Shift = {id:string;cashier:string;device:string;expected:string;version:number;closed:string|null}
type Item = {slug:string;sku:string;price:string;units:number}
type Bill = {agent?:string|null;buyer?:string|null;shift:string;device:string;items:Item[];cash:string;electronic:string;client_id:string;outlet_version:number;device_version:number}
type Receipt = {estimate?:string;id:string;total:string;cash:string;electronic:string;change:string;
  lines:(Item & {name:string;subtotal:string})[];device:string;at:string;offline:boolean;outlet:string}

function ReceiptCopy({sale}:{sale:Receipt}){
  function printCopy(button:HTMLButtonElement){
    const copy=button.nextElementSibling
    if(!copy)return
    copy.setAttribute('data-print','selected')
    try { window.print() } finally { copy.removeAttribute('data-print') }
  }
  return <>
    <button type="button" onClick={event=>printCopy(event.currentTarget)}>Print receipt</button>
    <article className="api-ticket">
      <strong>BIMKETHA · SANDBOX</strong>
      <p>Receipt copy · {sale.offline?'Synced offline sale':'Online sale'}</p>
      <p>{sale.outlet} / {sale.device}</p>
      <p>{sale.id}</p>
      <p>{sale.at}</p>
      <hr/>
      {sale.lines.map(line=><p key={line.slug+'/'+line.sku}>{line.name} · {line.sku}<br/>
        {line.units} × {line.price} = {line.subtotal}</p>)}
      <hr/>
      <strong>Total LKR {sale.total}</strong>
      <p>Net cash {sale.cash}</p><p>Electronic {sale.electronic}</p><p>Change {sale.change}</p>
      <p>Test only · No tax invoice</p>
    </article>
  </>
}
type Result = {status:string;sale?:Receipt;reason?:string;review?:string}
type Till = {role:string;movements:{shift:string;action:string;amount:string;reason:string;at:string}[];registers:Register[];shifts:Shift[];day:string;receipts:Receipt[]
  reviews:{id:string;kind:string;state:string;reason:string;actor:string;receipt:string|null;payload:Record<string,unknown>;estimate:unknown}[]
  closes:{day:string;sales:string;refunds:string;variance:string}[]}
type Staff = {id:string;name:string}
type Ticket = {bill:Bill;offline:boolean}
type Data = {user:Staff;till:Till;page:Page}
const prefix=(user:string)=>'bimketha.pos.v1.'+[outlet,device,user].join('.')+'.'
const key=(user:string,bill:Bill)=>prefix(user)+bill.client_id
function pending(user:string):Ticket[]{
  return Object.keys(localStorage).filter(k=>k.startsWith(prefix(user))).map(k=>JSON.parse(localStorage.getItem(k)!) as Ticket)
}

async function load():Promise<Data>{
  const user=await request<Staff>('auth/me')
  const till=await request<Till>(endpoint)
  const page=await request<Page>('products?outlet='+encodeURIComponent(outlet))
  let cursor=page.next_cursor
  while(cursor){
    const next:Page=await request<Page>('products?'+new URLSearchParams({outlet,cursor}))
    page.items.push(...next.items)
    cursor=next.next_cursor
  }
  return {user,till,page}
}

function RegisterApp(){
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
  const [queue,setQueue]=useState<Ticket[]>([])
  useEffect(()=>{
    let live=true
    const syncStatus=()=>setOnline(navigator.onLine)
    window.addEventListener('online',syncStatus)
    window.addEventListener('offline',syncStatus)
    load().then(d=>{if(live){setData(d);setQueue(pending(d.user.id));say('')}})
      .catch(()=>{if(live)say('Sign in with an active outlet grant, then reopen the register.')})
      .finally(()=>{if(live)setBusy(false)})
    return ()=>{live=false;window.removeEventListener('online',syncStatus);window.removeEventListener('offline',syncStatus)}
  },[])
  if(!data)return <main><h1>POS sandbox</h1><p role="status">{message}</p><a href={catalog}>Sign in at the catalog</a> · <a href={location.href}>Retry</a></main>
  const {user,till,page}=data
  const manager=till.role==='manager'
  const shop=till.registers.find(r=>!r.device)
  const terminal=till.registers.find(r=>r.device===device)
  const active=shop?.active && terminal?.active
  const shift=till.shifts.find(s=>s.device===device && !s.closed && s.cashier===user.id)
  const total=items.reduce((v,i)=>v+Math.round(Number(i.price)*100)*i.units,0)/100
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
      say(status===409?'Conflict. Refresh the register and check the shift, prices and stock.':'Could not confirm. Check saved tickets and receipt history before retrying.')
    }finally{setQueue(pending(user.id));setBusy(false)}
  }
  const command=(action:string,fields:object)=>run(async()=>{
    const result=await request<{state:string}>(endpoint,{action,key:crypto.randomUUID(),reason:'Sandbox register',...fields})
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
  function charge(){
    return run(async()=>{
      if(!shift || !terminal || !shop || !items.length)throw Error()
      const offline=!navigator.onLine
      if(offline && (Number(electronic)>0 || total>25000 || pending(user.id).length>=10))return 'Offline limit · 10 cash tickets, LKR 25,000 each.'
      const agent=referralCode(ref)
      if((ref.trim() || buyer.trim()) && !agent)return 'Enter one valid agent code or QR URL'
      if(buyer.trim() && !referralCode(buyer))return 'Invalid buyer ID'
      const bill={agent,buyer:referralCode(buyer),shift:shift.id,device,items,cash:cash||'0',electronic:electronic||'0',client_id:crypto.randomUUID(),outlet_version:shop.version,device_version:terminal.version}
      const ticket={bill,offline}
      localStorage.setItem(key(user.id,bill),JSON.stringify(ticket))
      setItems([]);setRef('');setBuyer('');setCash('');setElectronic('')
      return offline?'Cash ticket saved · awaiting sync':send(ticket)
    })
  }
  function adjust(row:Item,delta:number){
    const same=(item:Item)=>item.sku===row.sku && item.slug===row.slug
    const units=(items.find(same)?.units||0)+delta
    setItems([...items.filter(i=>!same(i)),...(units>0?[{...row,units}]:[])])
  }
  const packs=page.items.flatMap(p=>p.packs.map(pack=>({...pack,name:p.name,slug:p.slug})))
  return <main>
    <header><img src={logo} alt="Bimketha" width="52"/><div><b>POS sandbox</b><p>{user.name} · {till.role}</p></div>
      <span>{online?'Connected':'Offline'} · {queue.length} saved</span><a href={catalog}>Catalog</a></header>
    <h1>{shop?.name||outlet} / {terminal?.name||device}</h1>
    <p>Test transactions only. Offline tickets remain on this device until sync.</p>
    <p role="status">{message}</p>
    <fieldset disabled={busy}>
      <div className="bar">
        {manager && shop && <button disabled={!online} onClick={()=>command('configure',{name:shop.name,active:shop.active,version:shop.version,referrals:!shop.referrals})}>{shop.referrals?'Disable':'Enable'} agent estimates</button>}
        {manager && [shop,terminal].map((r,i)=><button key={i} disabled={!online || (i===1 && !shop)} onClick={()=>command('configure',{name:r?.name||(i?device:outlet),device:i?device:null,version:r?.version||0,active:!r?.active})}>
          {r?.active?'Suspend':'Enable'} {i?'terminal':'outlet'}</button>)}
        <button disabled={!online} onClick={()=>run(async()=> 'Updated')}>Refresh</button>
        <button disabled={!online || !queue.length} onClick={()=>run(async()=>{
          const results=[]
          for(const ticket of pending(user.id))results.push(await send(ticket))
          return results.join(' · ')
        })}>Sync saved tickets</button>
      </div>
      {!shift && till.role!=='reviewer' && <form onSubmit={e=>{e.preventDefault();void command('open',{device,opening:new FormData(e.currentTarget).get('opening')})}}>
        <label>Opening cash<input name="opening" type="number" defaultValue="0" min="0" step=".01" required/></label>
        <button className="solid" disabled={!online || !active}>Open shift</button>
      </form>}
      {shift && <>
        <div className="columns"><section><h2>Products</h2>
          <input placeholder="Name or SKU" value={search} onChange={e=>setSearch(e.target.value)}/>
          <div className="packs">{packs.filter(p=>(p.name+' '+p.sku).toLowerCase().includes(search.toLowerCase())).map(p=>
            <button key={p.slug+p.sku} disabled={!active || p.available<1} onClick={()=>adjust({slug:p.slug,sku:p.sku,price:p.price,units:0},1)}>
              <b>{p.name} · {p.sku}</b><small>{p.size} {p.unit} · {p.available} available</small>LKR {p.price}</button>)}</div>
        </section><section><h2>Current sale</h2>
          {items.map(i=><div className="bar" key={i.slug+i.sku}><b>{i.sku} × {i.units}</b><button onClick={()=>adjust(i,-1)}>−</button><button onClick={()=>adjust(i,1)}>+</button></div>)}
          <h2>LKR {total.toFixed(2)}</h2>
          <form onSubmit={e=>{e.preventDefault();void charge()}}>
            {shop?.referrals && <>
              <label>Agent code or QR URL<input value={ref} onChange={e=>setRef(e.target.value)}/></label>
              <label>Buyer ID, if known<input value={buyer} onChange={e=>setBuyer(e.target.value)}/></label>
            </>}
            <label>Cash tendered<input type="number" min="0" step=".01" value={cash} onChange={e=>setCash(e.target.value)}/></label>
            <label>Electronic<input type="number" min="0" step=".01" value={electronic} onChange={e=>setElectronic(e.target.value)} disabled={!online}/></label>
            <p>{change<0?'Due':'Change'} · {Math.abs(change).toFixed(2)}</p>
            <button className="solid" disabled={!active || !total || change< -0.001 || Number(electronic)>total || queue.some(q=>!q.offline)}>{online?'Charge test sale':'Save offline cash'}</button>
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
            <button disabled={!active || !online}>Record movement</button>
          </form>
          {till.movements.filter(m=>m.shift===shift.id).map(m=><p key={m.at}>{m.action==='cash_in'?'In':'Out'} · LKR {m.amount} · {m.reason}</p>)}
        </details>
        <form onSubmit={e=>{e.preventDefault();void command('close',{shift:shift.id,version:shift.version,amount:new FormData(e.currentTarget).get('amount')})}}>
          <strong>Drawer · LKR {shift.expected}</strong>
          <label>Counted cash<input type="number" min="0" step=".01" required name="amount"/></label>
          <button disabled={!online || !!items.length || !!queue.length}>Close shift</button>
        </form>
      </>}
      <section><h2>Receipts</h2>
        {till.receipts.map(r=><details key={r.id}><summary>{r.device} · LKR {r.total} · {r.id}</summary>
          {r.lines.map(l=><p key={l.slug+l.sku}>{l.sku} · {l.units} × {l.price}</p>)}
          <p>Net cash {r.cash} · Electronic {r.electronic} · Change {r.change}</p>
          {r.estimate && <p>Agent estimate · LKR {r.estimate} · No commission posted</p>}
          <ReceiptCopy sale={r}/>
          {manager && r.lines.reduce((sum,l)=>sum+l.units,0)>1 && <form onSubmit={e=>{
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
            void command('reverse',{shift:shift.id,receipt:r.id,reason:fields.get('reason'),restock:fields.has('restock')})
          }}>
            <label>Reason<input name="reason" required maxLength={80}/></label>
            <label><input name="restock" type="checkbox"/>Restock inspected items</label>
            <button disabled={!online}>Request full reversal</button>
          </form>}
        </details>)}
      </section>
      <section><h2>Reviews</h2>{till.reviews.map(r=><details key={r.id}><summary>{r.kind} · {r.state} · {r.reason}</summary>
        <p>{JSON.stringify(r.payload)} {r.estimate ? JSON.stringify(r.estimate) : ''}</p>
        {online && till.role!=='cashier' && r.actor!==user.id && (r.state==='pending' || r.state==='approved') && <>
          {r.kind!=='replay' && <button onClick={()=>command(r.state==='approved'?'post':'approve',{review:r.id})}>{r.state==='approved'?'Post':'Approve'}</button>}
          <button onClick={()=>command('reject',{review:r.id})}>Reject</button></>}
      </details>)}</section>
      {manager && <section><h2>Business day</h2><button disabled={!online || !!shift || !!queue.length} onClick={()=>command('close_day',{day:till.day})}>Close day · {till.day}</button>
        {till.closes.map(c=><p key={c.day}>{c.day} · Sales {c.sales} · Refunds {c.refunds} · Variance {c.variance}</p>)}</section>}
    </fieldset>
  </main>
}
createRoot(document.getElementById('root')!).render(<RegisterApp/>)
