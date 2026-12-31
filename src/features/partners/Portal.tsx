import {RoyaltySummary,type Ledger} from './RoyaltySummary'
import {BonusProgress,type Month} from './BonusProgress'
import {CommissionBalance,type Balance} from './CommissionBalance'
import type {Cycles} from '../identity/SettlementPolicy'
import {LoyaltySummary,type Programme} from './LoyaltySummary'
import {useEffect,useState,type FormEvent} from 'react'
import {createRoot} from 'react-dom/client'
import {request} from '../catalog/published'
import {logo} from '../../shared/brand'
import '../pos/register.css'
import './portal.css'

type User={id:string;name:string;memberships:{outlet:string;role:string;access?:Record<string,string>}[]}
type Contract={territory:string;visible:boolean;publication:string|null;liability:string|null;id:string;owner:string;kind:string;version:number;active:boolean;terms:Record<string,string>}
type Proposal={parent:string|null;id:string;owner:string;maker:string;kind:string;state:string;amount:string;due:string|null;snapshot:Record<string,string>}
type Desk={monthly_bonus:boolean;bonus_months:Month[];royalty?:Ledger;payout?:Balance;cycles?:Cycles;loyalty?:Programme;
  sales:{order:string;partner:string;total:string;benefit:string;created:string;state:string}[]
  available:string;pending:string;points:string
  agreements:Contract[];requests:Proposal[]
  entries:{id:string;owner:string;kind:string;amount:string;source:string;created:string}[]
  settlements:{statement:string;deadline?:string;unresolved:string;original:string;adjustment:string;net:string}[]
  credit:{limit:string;controlled:boolean;days:number;blocked:boolean;review_due:boolean;partial:boolean;owner:string;remaining:string;outstanding:string;committed:string;aging:{invoice:string;outstanding:string;days_overdue:number;bucket:string;notices:string[];reminder:string|null;due:string}[]}[]
}
const params=new URLSearchParams(location.search)
const outlet=params.get('outlet')||'hq'
const query='?'+new URLSearchParams({outlet})
const catalog='catalog.html'+query
const staff=params.get('staff')==='1'
const endpoint='outlets/'+encodeURIComponent(outlet)+'/partners'
const load=()=>request<Desk>(staff?endpoint:'partners'+query)
const numeric=['units','minimum','version','days']
const text=(s:string)=>s.replaceAll('_',' ')
function Portal(){
  const [user,setUser]=useState<User>()
  const [desk,setDesk]=useState<Desk>()
  const [busy,setBusy]=useState(true)
  const [message,say]=useState('Loading…')
  const [application,selectApplication]=useState('')
  const [kind,setKind]=useState('agent')
  useEffect(()=>{
    Promise.all([request<User>('auth/me'),load()]).then(([profile,view])=>{
      setUser(profile);setDesk(view);say('')
    }).catch(()=>say('Sign in with the correct account and reopen this page.')).finally(()=>setBusy(false))
  },[])
  if(!desk || !user)return <main><h1>Partners</h1><p role="status">{message}</p><a href={catalog}>Sign in at the catalog</a></main>
  const membership=user.memberships.find(m=>m.outlet===outlet)
  const rights=membership?.access
  const role=rights?rights.partners:membership?.role
  const verified=desk.requests.filter(r=>r.kind==='apply'&&r.state==='posted'&&Number(r.snapshot.version)===(desk.agreements.find(a=>a.owner===r.owner&&a.kind===r.snapshot.kind)?.version||0))
  const selected=verified.find(r=>r.id===application)
  const agent=desk.agreements.find(a=>a.kind==='agent')
  const manager=staff && role==='manager'
  async function send(action:string,fields:object){
    if(busy)return
    setBusy(true)
    try{
      const row=await request<Proposal>(endpoint,{action,key:crypto.randomUUID(),reason:'Sandbox request',...fields})
      say(text(row.kind)+' · '+row.state+' · '+row.amount)
      setDesk(await load())
    }catch(e){
      const status=(e as {status?:number}).status
      if(status===401 || status===403)setDesk(undefined)
      say(status===409?'Request conflicts with the current terms, balance or review state. Refresh to check.':'Could not confirm this request. Refresh history before retrying.')
    }finally{setBusy(false)}
  }
  const submit=(action:string,extra:object={})=>(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault()
    const data=Object.fromEntries([...new FormData(e.currentTarget)].map(([k,v])=>[k,numeric.includes(k)?Number(v):v]))
    void send(action,{...data,...extra})
  }
  const amount=<label>Amount<input required name="amount" type="number" min=".01" step=".01"/></label>
  const reason=<label>Reason<input required name="reason" maxLength={80}/></label>
  const pack=<><label>Product slug<input required name="slug"/></label><label>SKU<input required name="sku"/></label></>
  const units=<label>Units<input type="number" required name="units" min="1"/></label>
  const dates=<><label>Starts<input name="starts" type="date" required/></label><label>Ends<input name="ends" type="date" required/></label></>
  return <main className="partners">
    <header><img src={logo} width="54" alt="Bimketha"/><div><b>{user.name}</b><small>Sandbox · {outlet}</small></div>
      <span/><a href={catalog}>Catalog</a>
      {['manager','reviewer'].includes(role||'') && <a href={query+(staff?'':'&staff=1')}>{staff?'My account':'Staff desk'}</a>}
      <button onClick={()=>location.reload()}>Refresh</button>
    </header>
    <h1>{staff?'Partner operations':'Rewards and partners'}</h1>
    {manager&&<a href={'/operations.html?payouts&outlet='+encodeURIComponent(outlet)}>Commission payout review</a>}
    <p>Account ID · {user.id}</p>
    <small>Test data only. Amounts are in LKR. No external payouts or tax charges.</small>
    <p role="status">{message}</p>
    {desk.cycles&&<section>
      <h2>Settlement schedule</h2>
      <p>Agent · {desk.cycles.agent} / Franchise · {desk.cycles.franchise} / Cash and COD · {desk.cycles.cash}</p>
      <p>Statements cover completed periods in Sri Lanka. Disputes are separate from available payments. New statements allow {desk.cycles.dispute_days} days to dispute from posting.</p>
      {manager&&<a href={'/operations.html?settlements&outlet='+encodeURIComponent(outlet)}>Settlement review</a>}
    </section>}
    <fieldset disabled={busy}>
    {!staff && <>
      <div className="balances">{[['Points',desk.points],['Available commission',desk.available],['Pending commission',desk.pending]].map(([label,value])=>
        <section key={label}><small>{label}</small><h2>{value}</h2></section>)}</div>
      {desk.loyalty&&<LoyaltySummary data={desk.loyalty}/>}
      {Number(desk.points)>0 && (!desk.loyalty?.active||desk.loyalty.active.rules.redeem&&!desk.loyalty.review) && <form onSubmit={submit('redeem')}>{desk.loyalty?.active?<label>Points to reserve<input type="number" name="amount" min={desk.loyalty.active.rules.minimum} max={desk.points} step="1" required/></label>:amount}{reason}<button>Redeem points</button></form>}
      {desk.royalty&&<RoyaltySummary data={desk.royalty}/>}
      {!!desk.bonus_months?.length&&<section><h3>Monthly agent bonuses</h3>{desk.bonus_months.map(m=><BonusProgress key={m.month} row={m}/>)}</section>}
      {desk.payout&&<CommissionBalance data={desk.payout}/>}
      {(desk.payout?Number(desk.payout.requestable)>=Number(desk.payout.rules.minimum):Number(desk.available)>0)&&<form aria-label="Request withdrawal" onSubmit={submit('withdraw')}>
        {desk.payout?<label>Amount<input required name="amount" type="number" min={desk.payout.rules.minimum} max={desk.payout.requestable} step=".01"/></label>:amount}
        {reason}<button>Request withdrawal</button></form>}
    </>}
    {!staff&&<section><details><summary>Apply or renew</summary>
      <small>Use a synthetic evidence reference only. Approval is separate from activation.</small>
      <form onSubmit={submit('apply')}>
        <label>Business role<select name="kind">{['agent','referrer','franchise','trade'].map(k=><option key={k}>{k}</option>)}</select></label>
        <label>Business name<input name="name" required maxLength={80}/></label>
        <label>Identity evidence UUID<input name="evidence" required/></label>
        <label>Requested territory<input name="territory" required pattern="[a-zA-Z0-9_\-]+" maxLength={64}/></label>
        <label>Contract revision<input name="version" type="number" min="0" defaultValue="0" required/></label>
        {reason}<button>Submit application</button>
      </form>
    </details></section>}
    {manager && <section><details><summary>Propose agreement</summary>
      <label>Verified application<select value={application} onChange={e=>{
        selectApplication(e.target.value)
        setKind(verified.find(r=>r.id===e.target.value)?.snapshot.kind||'agent')
      }}><option value="">Staff proposal</option>{verified.map(r=><option key={r.id} value={r.id}>{r.snapshot.name} · {r.snapshot.kind} · {r.snapshot.territory} · {r.owner}</option>)}</select></label>
      <form key={application} onSubmit={submit('agreement',selected?{application:selected.id,kind:selected.snapshot.kind}:{})}>
        <label>Partner ID<input name="owner" required readOnly={!!selected} defaultValue={selected?.owner}/></label>
        <label>Type<select name="kind" disabled={!!selected} value={kind} onChange={e=>setKind(e.target.value)}>{['agent','referrer','franchise','trade'].map(x=><option key={x}>{x}</option>)}</select></label>
        <label>Display name<input required name="name" defaultValue={selected?.snapshot.name} maxLength={80}/></label>
        <label>Current version<input name="version" required type="number" min="0" readOnly={!!selected} defaultValue={selected?.snapshot.version||0}/></label>
        {dates}
        {kind==='trade'?<>{pack}{['minimum','price','credit','days'].map(x=><label key={x}>{x}<input required name={x} type="number" min={x==="credit"?0:1} step={numeric.includes(x)?1:0.01}/></label>)}</>
          :kind!=='referrer' && <label>Rate %<input required type="number" name="rate" min="0" max="100" step=".01"/></label>}
        {reason}<button>Submit for review</button>
      </form></details></section>}
    {desk.agreements.map(a=><section key={a.id}>
      <small>{a.kind} · Revision {a.version} · {a.active?'Enabled':'Suspended'}</small>
      <h2>{a.terms.name}</h2>
      <p>{a.terms.starts} – {a.terms.ends}</p>
      {staff && <p>Owner · {a.owner}</p>}
      {['agent','franchise'].includes(a.kind) && <p> {a.kind==='franchise'?'Agreement rate (monthly policy takes priority)':'Rate'} · {a.terms.rate}%</p>}
      <p>Partner ID · {a.id} · Territory · {a.territory}</p>
      {a.liability!=null&&<p>Net liability · LKR {a.liability}</p>}
      {!staff && ['agent','referrer'].includes(a.kind)&&<details><summary>Storefront moderation</summary>
        <form onSubmit={submit('store',{partner:a.id,previous:a.publication,visible:true})}>
          <label>Public name<input required name="name" maxLength={80} defaultValue={a.terms.name}/></label>
          {reason}<button>Submit public profile</button>
        </form>
        {a.visible&&<button onClick={()=>send('store',{partner:a.id,previous:a.publication,name:a.terms.name,visible:false})}>Request removal</button>}
      </details>}
      {!staff && a.visible && <><a href={catalog+'&ref='+a.id}>Open storefront</a><p>{new URL(catalog+'&ref='+a.id,location.href).href}</p></>}
      {!staff&&a.kind==='agent'&&<details><summary>New lead</summary>
        <form onSubmit={submit('lead',{territory:a.territory})}>
          <label>Buyer account UUID<input name="buyer" required/></label>
          <label>Next contact<input name="due" type="date" required/></label>
          {reason}<button>Save lead</button>
        </form>
      </details>}
      {!staff && a.kind==='agent' && !a.terms.application && <details><summary>Assist a buyer</summary><form onSubmit={submit('assist')}><label>Buyer ID<input required name="buyer"/></label>{pack}{units}{reason}<button>Request handoff</button></form></details>}
      {a.kind==='trade' && <><p>{a.terms.sku} · {a.terms.price} per unit · Minimum {a.terms.minimum} · {a.terms.days} days</p>
        {!staff&&<form onSubmit={submit('quote',{version:a.version,territory:a.territory})}>{units}<label>Quote expiry<input type="date" name="expires" required/></label>{reason}<button>Request wholesale quote</button></form>}
        {!staff && !a.terms.application && <form onSubmit={submit('commit',{version:a.version})}>{units}{reason}<button>Request commitment</button></form>}</>}
      {manager && a.active && <div className="bar">
        {['agent','franchise'].includes(a.kind) && <button onClick={()=>send('statement',{owner:a.owner,kind:a.kind})}>Prepare statement</button>}
        {a.kind==='franchise'&&Number(a.liability)>0&&<button onClick={()=>send('settle',{owner:a.owner})}>Request franchise settlement</button>}
        <button onClick={()=>send('agreement',{...Object.fromEntries(Object.entries(a.terms).filter(([k])=>k!=='territory')),owner:a.owner,kind:a.kind,version:a.version,active:false})}>Propose suspension</button>
      </div>}
    </section>)}
    {desk.credit.map(c=><section key={c.owner}><h2>Trade credit</h2>
      {c.controlled&&<p>Limit LKR {c.limit} · Net {c.days} days · {c.partial?'Partial payments accepted':'Full payment required'} · {c.blocked?'Request a quote to prepay or obtain an exception':'Credit available'}</p>}
      <p>{c.owner}</p><p>Remaining {c.remaining} · Committed {c.committed} · Outstanding {c.outstanding}</p>
      {c.aging.map(i=><p key={i.invoice}>{i.invoice} · {i.outstanding} due {i.due} · {i.days_overdue} days overdue · {i.bucket} · {i.reminder}{i.notices?.map(n=><small key={n}>{n}</small>)}</p>)}
    </section>)}
    {staff && <section><details><summary>Policy preview</summary><form onSubmit={submit('preview')}>
      <label>Mode<select name="mode">{['royalty','threshold','progressive','inclusive','exclusive','exempt'].map(x=><option key={x}>{x}</option>)}</select></label>
      {['base','rate','bonus','threshold','upper'].map(x=><label key={x}>{x}<input required type="number" name={x} min="0" defaultValue="0" step=".01"/></label>)}
      {dates}<label>Preview date<input name="as_of" type="date" required/></label><button>Calculate preview</button>
    </form></details></section>}
    {desk.sales.length>0&&<section><h2>Attributed sales</h2>
      {desk.sales.map(s=><div className="entry" key={s.order}>
        <b>{s.state} · LKR {s.total}</b><small>{new Date(s.created).toLocaleDateString()} · Partner {s.partner} · Order {s.order} · Original benefit {s.benefit}</small>
      </div>)}
    </section>}
    <section><h2>Requests and decisions</h2>
      {!desk.requests.length && <p>No requests yet.</p>}
      {desk.requests.map(r=><details key={r.id}><summary>{text(r.kind)} · {text(r.state)} · {r.amount}</summary>
        <p>{r.id} · {r.owner}</p>
        {r.kind==='statement'&&r.snapshot.through&&<>
          <p>{r.snapshot.cycle} through {r.snapshot.through} · Opening {r.snapshot.opening} · Closing {r.snapshot.closing} · Unresolved at preparation {r.snapshot.unresolved}</p>
          {(r.snapshot.lines as unknown as {type:string;amount:string;source:string;date:string}[]).map((line,i)=><p key={i}>{line.date} · {text(line.type)} · LKR {line.amount} · {line.source}</p>)}
        </>}
        <dl>{Object.entries(r.snapshot).filter(([k])=>k!=='key'&&k!=='verification'&&!(r.kind==='statement'&&r.snapshot.through&&['entries','lines','opening','closing','unresolved','through','cycle'].includes(k))).map(([k,v])=><div key={k}><dt>{text(k)}</dt><dd>{typeof v==='object'?JSON.stringify(v):String(v)}</dd></div>)}</dl>
        {staff&&r.kind==='dispute'&&r.snapshot.escalate&&r.state==='pending'&&<p>Finance investigation and independent decision required in Settlement review.</p>}
        {staff&&r.kind==='withdraw'&&r.snapshot.payout_version&&<p>Use Commission payout review for finance checks and transfers.</p>}
        {staff && !(r.kind==='dispute'&&r.snapshot.escalate) && r.maker!==user.id && r.owner!==user.id && ['pending','approved'].includes(r.state) && <form onSubmit={submit(r.state==='pending'?'approve':'post',{request:r.id})}>{reason}
          {r.kind==='withdraw'&&r.snapshot.payout_version&&r.state==='approved'?<span>Awaiting finance transfer</span>:desk.loyalty?.active&&r.kind==='redeem'&&r.state==='approved'?<span>Use this reservation at a connected register.</span>:<button>{r.state==='pending'?'Approve':'Post'}</button>}<button type="button" onClick={()=>send('reject',{request:r.id,reason:'Declined in staff review'})}>Reject</button></form>}
        {r.parent&&<p>Linked request · {r.parent}</p>}
        {!staff&&agent&&r.kind==='lead'&&r.snapshot.territory===agent.territory&&<>
          <form onSubmit={submit('follow',{lead:r.id})}>
            <label>Stage<select name="stage">{['contacted','qualified','won','lost'].map(k=><option key={k}>{k}</option>)}</select></label>
            <label>Follow-up date<input name="due" type="date" required/></label>
            {reason}<button>Record follow-up</button>
          </form>
          <form onSubmit={submit('sample',{lead:r.id})}>{pack}{units}{reason}<button>Request sample</button></form>
          {agent.visible&&<form onSubmit={submit('assist',{lead:r.id,buyer:r.snapshot.buyer})}>{pack}{units}{reason}<button>Assist this buyer</button></form>}
        </>}
        {!staff&&agent&&r.kind==='sample'&&r.state==='posted'&&<button onClick={()=>send('sample_return',{sample:r.id})}>Return sample for review</button>}
        {!staff&&r.kind==='quote'&&r.state==='posted'&&!desk.requests.some(c=>c.parent===r.id&&c.state!=='rejected')&&<button onClick={()=>send('commit',{quote:r.id,version:Number(r.snapshot.revision),units:Number(r.snapshot.units)})}>Place distributor order</button>}
        {!staff&&desk.credit.some(c=>c.controlled)&&r.kind==='quote'&&r.state==='posted'&&!desk.requests.some(c=>c.parent===r.id&&c.state!=='rejected')&&<button onClick={()=>send('commit',{prepaid:true,quote:r.id,version:Number(r.snapshot.revision),units:Number(r.snapshot.units)})}>Use verified prepayment</button>}
        {r.due&&<p>Due · {r.due}</p>}
        {manager && r.kind==='commit' && r.state==='posted' && <div className="bar"><button onClick={()=>send('invoice',{commitment:r.id})}>Prepare invoice</button><button onClick={()=>send('cancel',{commitment:r.id})}>Propose cancellation</button></div>}
        {manager && r.kind==='invoice' && r.state==='posted' && <form onSubmit={submit('payment',{invoice:r.id})}>{amount}{reason}<button>Allocate payment</button></form>}
        {!staff && r.kind==='assist' && r.state==='posted' && <a href={catalog+'&'+new URLSearchParams({ref:r.snapshot.ref,assist:r.id,product:r.snapshot.slug,sku:r.snapshot.sku})}>Review assisted order · Add {r.snapshot.units} units</a>}
        {!staff && r.kind==='statement' && !r.snapshot.through && r.snapshot.kind==='franchise' && r.state==='posted' && <form onSubmit={submit('dispute',{statement:r.id})}>{amount}{reason}<button>Dispute fee</button></form>}
      </details>)}
    </section>
    {desk.settlements.map(s=><section key={s.statement}>
      <h2>Statement · {s.net}</h2><p>{s.statement} · Original {s.original} · Adjustment {s.adjustment}</p>
      {s.deadline&&<>
        <p>Dispute deadline · {new Date(s.deadline).toLocaleString()} · Unresolved LKR {s.unresolved}</p>
        {!staff&&Date.now()<=Date.parse(s.deadline)&&<form aria-label="Dispute statement" onSubmit={submit('dispute',{statement:s.statement})}>{amount}{reason}<button>Dispute statement</button></form>}
      </>}
      {manager&&desk.cycles&&(desk.cycles.fees||desk.cycles.credits)&&<form aria-label="Linked adjustment" onSubmit={submit('adjust',{statement:s.statement})}>
        <label>Adjustment<select required name="kind">{desk.cycles.credits&&<option value="credit">Credit</option>}{desk.cycles.fees&&<option value="fee">Fee</option>}</select></label>
        {amount}{reason}<button>Propose linked adjustment</button>
      </form>}
    </section>)}
    <section><h2>Ledger</h2>{!desk.entries.length && <p>No activity yet.</p>}{desk.entries.map(e=><div className="entry" key={e.id}>
      <b>{text(e.kind)} · {e.amount}</b><small>{new Date(e.created).toLocaleString()} · {e.source}</small>
      {manager&&!desk.monthly_bonus&&e.kind==='commission'&&!desk.entries.some(x=>x.source===e.source&&['bonus','commission_reversal'].includes(x.kind))&&<form onSubmit={submit('bonus',{commission:e.id})}>{amount}{reason}<button>Propose sandbox bonus</button></form>}
      </div>)}</section>
    </fieldset>
  </main>
}
createRoot(document.getElementById('root')!).render(<Portal/>)
