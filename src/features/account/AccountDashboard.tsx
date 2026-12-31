import {LoyaltySummary,type Programme} from '../partners/LoyaltySummary'
import {QuoteInbox} from './QuoteInbox'
import {useEffect,useState,type FormEvent} from 'react'
import {request} from '../../shared/api'
import type {Shopping} from '../catalog/CustomerBag'
import './dashboard.css'

type Interests={history:boolean;alerts:boolean;offers:boolean;version:number;recent:string[];suggestions:string[];watches:string[];notices:string[]}
type Entry={id:string;target:string|null;action:string;created:string;amount:string}
type Instrument={id:string;kind:string;expires:string;balance:string;expired:string;entries:Entry[];version:number}
type Desk={programme?:Programme;birthday_offer?:string;birthday_month_day?:string;points:string;tier:string;loyalty:string;referral:string;totals:Record<string,string>;instruments:Instrument[]
 cases:{id:string;action:string;description:string;state:string;owner:string;mine:boolean;reviewer:boolean}[]}
const params=new URLSearchParams(location.search)
const outlet=params.get('outlet')||'hq'
const query=new URLSearchParams({outlet,locale:params.get('locale')||'en'})
const base='outlets/'+encodeURIComponent(outlet)+'/'
const interests=base+'interests?'+new URLSearchParams({locale:query.get('locale')||'en'})
const staff=params.has('memberStaff')
const labels:Record<string,string>={wallet:'Wallet',voucher:'Vouchers',gift_card:'Gift cards'}
const link=(slug:string)=>'/?'+query+'&product='+encodeURIComponent(slug)

export function rememberProduct(slug:string,signal:AbortSignal){
  return request<Interests>(interests,undefined,signal).then(p=>{
    if(p.history && p.recent[0]!==slug)return request(interests,{action:'visit',slug,version:p.version},signal)
  })
}

export function AccountDashboard({shop}:{shop:Shopping}){
  const [desk,setDesk]=useState<Desk>()
  const [prefs,setPrefs]=useState<Interests>()
  const [busy,setBusy]=useState(false)
  const [message,say]=useState('')
  const [revision,reload]=useState(0)
  useEffect(()=>{
    const ctrl=new AbortController()
    Promise.all([request<Desk>(base+'membership'+(staff?'?staff=true':''),undefined,ctrl.signal),
      request<Interests>(interests,undefined,ctrl.signal)]).then(([data,p])=>{
        if(!ctrl.signal.aborted){setDesk(data);setPrefs(p)}
      }).catch(()=>{if(!ctrl.signal.aborted){setDesk(undefined);setPrefs(undefined);say('Account unavailable. Check access and refresh.')}})
    return ()=>ctrl.abort()
  },[revision])
  async function save(fields:object,privacy=false){
    if(busy)return
    setBusy(true);say('')
    try{
      if(privacy)setPrefs(await request<Interests>(interests,fields))
      else{await request(base+'membership',{...fields,key:crypto.randomUUID()});reload(n=>n+1)}
      say('Account updated')
    }catch{say('Update unconfirmed. Refresh your account before trying again.')}
    finally{setBusy(false)}
  }
  function submit(action:string,extra:object={}){
    return (e:FormEvent<HTMLFormElement>)=>{
      e.preventDefault()
      const fields=Object.fromEntries(new FormData(e.currentTarget))
      if(fields.expires)fields.expires=new Date(String(fields.expires)).toISOString()
      void save({...fields,action,...extra})
    }
  }
  function jump(id:string){
    const section=document.getElementById(id)
    if(section instanceof HTMLDetailsElement)section.open=true
    section?.scrollIntoView({block:'start'})
  }
  const products=(slugs:string[])=>slugs.length?slugs.map(s=><a key={s} href={link(s)}>{s}</a>):'None'
  return <div className="memberDesk">
    <small>Sandbox · {outlet} · {shop.user}</small>
    <h1>{staff?'Membership review':'My account'}</h1>
    <button onClick={()=>location.reload()}>Refresh account</button>
    <p role="status">{message}</p>
    {!staff&&<nav aria-label="Account shortcuts">
      <a href={"/engagement.html?"+query}>Refills, gifts, community, courses &amp; messages</a>
      <button onClick={()=>jump('my-bag')}>Addresses ({shop.addresses.length}) &amp; cart</button>
      <button onClick={()=>jump('my-stars')}>Wishlist ({shop.saved.length})</button>
      <button onClick={()=>jump('my-orders')}>Orders ({shop.orders.length}), tracking &amp; invoices</button>
      <a href={'/controls.html?notices&'+query}>Order notifications &amp; email preferences</a>
      <a href={'/operations.html?'+query+'#support'}>Support tickets</a>
      <a href={'/partners.html?'+query}>Redeem points &amp; referral ledger</a>
      <a href={'/engagement.html?'+query}>Community &amp; marketing consent</a>
    </nav>}
    {!staff&&<QuoteInbox base={base}/>}
    {desk&&prefs&&<fieldset disabled={busy}>
      {!staff&&<>
        <div className="memberTotals"><div><strong>{desk.tier}</strong> · {desk.points} available points
        <small>Loyalty {desk.loyalty} · Referral {desk.referral}</small></div>
        {Object.entries(desk.totals).map(([k,v])=><div key={k}>{labels[k]}<strong>LKR {v}</strong></div>)}</div>
        {desk.programme&&<LoyaltySummary data={desk.programme}/>}
        {desk.birthday_offer&&<p>{desk.birthday_offer}</p>}
        {(desk.programme?.active?.rules.birthday||desk.birthday_month_day)&&<details><summary>Birthday offers</summary>
          <form key={desk.birthday_month_day||'off'} onSubmit={submit('birthday')}>
            <label>Birthday (MM-DD)<input required name="month_day" pattern="[0-9]{2}-[0-9]{2}" placeholder="05-20" defaultValue={desk.birthday_month_day||''}/></label>
            <p>Show the offer in My account on this day. Changes remain in account history.</p>
            <button>Save birthday</button>
            {desk.birthday_month_day&&<button type="button" onClick={()=>save({action:'birthday',month_day:null})}>Stop birthday offers</button>}
          </form>
        </details>}
        <details><summary>Privacy &amp; product alerts</summary>
          <form key={prefs.version} onSubmit={e=>{
            e.preventDefault()
            const f=new FormData(e.currentTarget)
            void save({version:prefs.version,history:f.has('history'),alerts:f.has('alerts'),offers:f.has('offers')},true)
          }}>
            <label><input type="checkbox" name="history" defaultChecked={prefs.history}/>Save recently viewed</label>
            <label><input type="checkbox" name="alerts" defaultChecked={prefs.alerts}/>In-stock alerts</label>
            <label><input type="checkbox" name="offers" defaultChecked={prefs.offers}/>Personalized offers</label>
            <button>Save privacy</button>
          </form>
          <p>Turning off history or alerts clears the corresponding list on all devices. Alerts appear here only.</p>
          {prefs.alerts&&<>
            <form onSubmit={e=>{e.preventDefault();void save({version:prefs.version,action:'watch',slug:new FormData(e.currentTarget).get('slug')},true)}}>
              <label>Product slug<input name="slug" required maxLength={80} list="known-products"/></label>
              <datalist id="known-products">{[...new Set([...prefs.recent,...shop.saved.map(s=>s.slug)])].map(s=><option key={s} value={s}/>)}</datalist>
              <button>Watch product</button>
            </form>
            {prefs.watches.map(slug=><p key={slug}><a href={link(slug)}>{slug}</a> · {prefs.notices.includes(slug)?'In stock':'Waiting'} <button onClick={()=>save({version:prefs.version,action:'unwatch',slug},true)}>Stop watching</button></p>)}
          </>}
        </details>
        {prefs.history&&<p>Recently viewed · {products(prefs.recent)}</p>}
        {prefs.offers&&<p>Offers from recent and saved items · {products(prefs.suggestions)}</p>}
        <details><summary>Apply to be a partner</summary><form onSubmit={submit('apply')}>
          <label>Partner type<select name="role">{['agent','referrer','trade','franchise'].map(k=><option key={k}>{k}</option>)}</select></label>
          <label>Application note<input required name="note" maxLength={80}/></label><button>Submit application</button>
        </form><small>Review does not activate an agreement or grant access.</small></details>
      </>}
      {staff&&<details><summary>Propose sandbox credit</summary>
        <form onSubmit={submit('issue')}>
          <label>Member ID<input name="owner" required/></label>
          <label>Type<select name="kind">{Object.entries(labels).map(([k,l])=><option key={k} value={k}>{l}</option>)}</select></label>
          <label>Credit LKR<input name="amount" type="number" step=".01" min=".01" required/></label>
          <label>Expiry<input name="expires" type="datetime-local" required/></label>
          <label>Reason<input required name="reason" maxLength={80}/></label>
          <button>Propose credit</button>
        </form></details>}
      {desk.cases.map(c=><div key={c.id} className="memberCase">
        <small>{staff?c.owner+' · ':''}{c.id}</small>
        {c.description} · <strong>{c.state}</strong>
        {staff&&!c.mine&&(c.state==='pending'||(c.state==='approved'&&c.reviewer&&c.action==='issue'))&&
          <form onSubmit={e=>{
            e.preventDefault()
            const action=((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement).value
            void save({action,target:c.id,reason:new FormData(e.currentTarget).get('reason')})
          }}><label>Decision reason<input required name="reason" maxLength={80}/></label>
            {c.state==='pending'?<><button value="approve">Approve</button><button value="reject">Reject</button></>:<button value="post">Post credit</button>}
          </form>}
      </div>)}
      {desk.instruments.map(i=><details key={i.id}>
        <summary>{labels[i.kind]} · LKR {i.balance} · {i.id}</summary>
        <p>Expires {new Date(i.expires).toLocaleString()} · Expired LKR {i.expired}</p>
        {!staff&&Number(i.balance)>0&&<form key={i.version} onSubmit={submit('spend',{target:i.id,version:i.version})}>
          <label>Redeem LKR<input name="amount" required type="number" min=".01" step=".01" max={i.balance}/></label>
          <button>Redeem in sandbox</button>
        </form>}
        {i.entries.map(e=><div key={e.id}>{new Date(e.created).toLocaleString()} · {e.action} · LKR {e.amount}
          {staff&&e.action==='spend'&&!i.entries.some(r=>r.target===e.id)&&<form onSubmit={submit('refund',{target:e.id})}>
          <label>Refund reason<input required name="reason" maxLength={80}/></label><button>Reverse redemption</button></form>}
        </div>)}
      </details>)}
    </fieldset>}
  </div>
}
