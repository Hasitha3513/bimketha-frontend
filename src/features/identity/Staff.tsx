import {BonusPolicy,type BonusPanel} from './BonusPolicy'
import {CollectionPolicy,type CollectionPanel} from './CollectionPolicy'
import {WholesalePolicy,WholesaleReview,type WholesalePanel,type Account} from './WholesalePolicy'
import {ReferralPolicy,type ReferralPanel} from './ReferralPolicy'
import {RoyaltyPolicy,type RoyaltyPanel} from './RoyaltyPolicy'
import {TaxPolicy,type TaxPanel} from './TaxPolicy'
import {PayoutPolicy,type PayoutPanel} from './PayoutPolicy'
import {SettlementPolicy,type SettlementPanel} from './SettlementPolicy'
import {ProvenancePolicy,type ProvenancePanel} from './ProvenancePolicy'
import {LoyaltyPolicy,type LoyaltyPanel} from './LoyaltyPolicy'
import {RefundPolicy,type RefundPanel} from './RefundPolicy'
import {RolePanel,protectedRoles,label,type Matrix} from './RolePanel'
import { createRoot } from 'react-dom/client'
import { useState, useEffect, type FormEvent } from 'react'
import { request,ApiError } from '../../shared/api'
import type { Profile } from './Login'
import { problem } from './problem'
import type { Ticket } from './Security'
import '../pos/register.css'
import '../records/operations.css'

import {ScopeFields,Boundaries,readScope,type Staff} from './Boundaries'
type Event={id:string;actor:string;target:string;action:string;reason:string;at:string}
type Revision={id:string;author:string;version:number;content:string;reviewer:string|null;approved_by:string|null;deadline:string|null}
type View={wholesale?:WholesalePanel;accounts?:Account[];referral?:ReferralPanel;collection?:CollectionPanel;bonus?:BonusPanel;royalty?:RoyaltyPanel;tax?:TaxPanel;payout?:PayoutPanel;settlement?:SettlementPanel;provenance?:ProvenancePanel;loyalty?:LoyaltyPanel;refunds?:RefundPanel;matrix?:Matrix;assigned:string[];admin:boolean;canPolicy:boolean;canAudit:boolean;canReview:boolean;user:Profile;role:string;team:Staff[];events:Event[];history:Revision[];cases:Ticket[]}
const params=new URLSearchParams(location.search)
const outlet=params.get('outlet')||'hq'
const key=params.get('policy')||'access'
const base='outlets/'+encodeURIComponent(outlet)+'/'
const policy=base+'policies/'+encodeURIComponent(key)
const queue='auth/reviews/'+encodeURIComponent(outlet)
async function load():Promise<View>{
  const user=await request<Profile>('auth/me')
  const member=user.memberships.find(m=>m.outlet===outlet)
  if(!member)throw new ApiError(403)
  const admin=protectedRoles.includes(member.role)
  const manager=admin||member.role==='manager'
  const canPolicy=member.access?!!member.access.policies:['manager','editor','reviewer'].includes(member.role)
  const canAudit=member.access?!!member.access.audit:manager
  const canReview=member.access?!!member.access.identity:manager||member.role==='reviewer'
  const [history,team,events,cases,matrix,refunds,loyalty,provenance,settlement,payout,tax,royalty,bonus,collection,referral,wholesale,accounts]=await Promise.all([
    canPolicy?request<Revision[]>(policy):[],manager?request<Staff[]>(base+'staff'):[],
    canAudit?request<Event[]>(base+'audit'):[],canReview?request<Ticket[]>(queue):[],
    admin?request<Matrix>(base+'roles'):undefined,admin?request<RefundPanel>(base+'refund-policy'):undefined,admin?request<LoyaltyPanel>(base+'loyalty-policy'):undefined,admin?request<ProvenancePanel>(base+'provenance-policy'):undefined,admin?request<SettlementPanel>(base+'settlement-policy'):undefined,admin?request<PayoutPanel>(base+'payout-policy'):undefined,admin?request<TaxPanel>(base+'tax-policy'):undefined,admin?request<RoyaltyPanel>(base+'royalty-policy'):undefined,admin?request<BonusPanel>(base+'bonus-policy'):undefined,admin?request<CollectionPanel>(base+'collection-policy'):undefined,admin?request<ReferralPanel>(base+'referral-policy'):undefined,
    admin?request<WholesalePanel>(base+'wholesale-policy'):undefined,
    admin||member.access?.finance==='manager'||(!member.access&&member.role==='finance_officer')?request<Account[]>(base+'wholesale-review').catch(e=>{if(e.status===403)return undefined;throw e}):undefined
  ])
  return {wholesale,accounts,referral,collection,bonus,royalty,tax,payout,settlement,provenance,loyalty,refunds,user,role:member.role,team,events,history,cases,matrix,admin,assigned:member.assigned||[member.role],canPolicy,canReview,canAudit}
}
function StaffAccess(){
  const [view,setView]=useState<View>()
  const [reason,edit]=useState('')
  const [message,show]=useState('Loading…')
  const [busy,wait]=useState(true)
  useEffect(()=>{load().then(v=>{setView(v);show('Ready')}).catch(e=>show(problem(e))).finally(()=>wait(false))},[])
  const deadline=view?.team.find(m=>m.account===view.user.id)?.sensitive_until
  useEffect(()=>{
    if(!deadline||new Date(deadline).getTime()<=Date.now())return
    const id=setTimeout(()=>location.reload(),new Date(deadline).getTime()-Date.now())
    return ()=>clearTimeout(id)
  },[deadline])
  const manager=view?.admin||view?.role==='manager'
  const [primary,pick]=useState('cashier')
  const access=view?.user.memberships.find(m=>m.outlet===outlet)?.access
  const policyRole=access?access.policies:view?.role
  const latest=view?.history[0]
  async function save(path:string,data:object){
    if(!reason.trim()||busy)return
    wait(true)
    try{
      await request(path,{...data,reason})
      setView(await load());edit('');show('Confirmed by server')
    }catch(e){
      show(problem(e))
      try{setView(await load())}catch{setView(undefined)}
    }finally{wait(false)}
  }
  const form=(path:string,extra:object={})=>(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault()
    const fields=new FormData(e.currentTarget)
    if(path===base+'staff'&&view?.admin)extra={additional:fields.getAll('additional'),scope:readScope(fields)}
    const data=Object.fromEntries(fields)
    for(const field of ['deadline','expires'])if(data[field])data[field]=new Date(String(data[field])).toISOString()
    void save(path,{...data,...extra})
  }
  return <main className="operations">
    <header><h1>Staff &amp; approvals</h1><span>{outlet} · {view?.role}</span>
      {view?.admin&&<a href={'/operations.html?delivery&outlet='+encodeURIComponent(outlet)+'#delivery-policy'}>Delivery &amp; returns</a>}
      {view?.admin&&<a href={'/pos.html?outlet='+encodeURIComponent(outlet)+'#offline-settings'}>Offline POS settings</a>}
      <a href={'/admin.html?outlet='+encodeURIComponent(outlet)}>Workspaces</a>
      <a href={'/?outlet='+encodeURIComponent(outlet)}>Store &amp; sign-in</a></header>
    <p role="status">{message}</p>
    <button onClick={()=>location.reload()}>Reload access</button>
    {view&&<>
      <form method="get" action="/admin.html"><input type="hidden" name="access" value="1"/><input type="hidden" name="outlet" value={outlet}/>
        <label>Policy key<input name="policy" pattern="[a-zA-Z0-9_\-]{1,64}" required defaultValue={key}/></label><button>Open policy</button></form>
      <label>Decision reason<input value={reason} maxLength={80} onChange={e=>edit(e.target.value)} placeholder="Required for every change"/></label>
      <fieldset disabled={busy||!reason.trim()}>
        {view.assigned.length>1&&<section><h2>Active role</h2><p>Changes all sessions for this outlet.</p>
          {view.assigned.map(r=><button key={r} disabled={view.role===r} onClick={()=>save(base+'switch-role',{role:r})}>{label(r)}</button>)}</section>}
      </fieldset>
      {view.bonus&&<BonusPolicy key={"bonus"+view.bonus.version+'-'+!!view.bonus.pending} panel={view.bonus} owner={view.role==='business_owner'} me={view.user.id} disabled={busy||!reason.trim()} save={body=>save(base+'bonus-policy',body)}/>}
      {view.collection&&<CollectionPolicy key={"collection"+view.collection.version+'-'+!!view.collection.pending} panel={view.collection} owner={view.role==='business_owner'} me={view.user.id} disabled={busy||!reason.trim()} save={body=>save(base+'collection-policy',body)}/>}
      {view.referral&&<ReferralPolicy key={"referral"+view.referral.version+'-'+!!view.referral.pending} panel={view.referral} owner={view.role==='business_owner'} me={view.user.id} disabled={busy||!reason.trim()} review={body=>save(base+'referral-review',body)} save={body=>save(base+'referral-policy',body)}/>}
      {view.wholesale&&<WholesalePolicy key={"wholesale"+view.wholesale.version+'-'+!!view.wholesale.pending} panel={view.wholesale} owner={view.role==='business_owner'} me={view.user.id} disabled={busy||!reason.trim()} save={body=>save(base+'wholesale-policy',body)}/>}
      {view.accounts&&<WholesaleReview accounts={view.accounts} owner={view.role==='business_owner'} finance={!view.admin} me={view.user.id} disabled={busy||!reason.trim()} save={body=>save(base+'wholesale-review',body)}/>}
      {view.royalty&&<RoyaltyPolicy key={"royalty"+view.royalty.version+'-'+!!view.royalty.pending} panel={view.royalty} owner={view.role==='business_owner'} me={view.user.id} disabled={busy||!reason.trim()} save={body=>save(base+'royalty-policy',body)}/>}
      {view.tax&&<TaxPolicy key={"tax"+view.tax.version+'-'+!!view.tax.pending} panel={view.tax} owner={view.role==='business_owner'} me={view.user.id} disabled={busy||!reason.trim()} save={body=>save(base+'tax-policy',body)}/>}
      {view.payout&&<PayoutPolicy key={"payout"+view.payout.version+'-'+!!view.payout.pending} panel={view.payout} owner={view.role==='business_owner'} me={view.user.id} disabled={busy||!reason.trim()} save={body=>save(base+'payout-policy',body)}/>}
      {view.settlement&&<SettlementPolicy key={"settlement"+view.settlement.version+'-'+!!view.settlement.pending} panel={view.settlement} owner={view.role==='business_owner'} me={view.user.id} disabled={busy||!reason.trim()} save={body=>save(base+'settlement-policy',body)}/>}
      {view.provenance&&<ProvenancePolicy key={"provenance"+view.provenance.version+'-'+!!view.provenance.pending} panel={view.provenance} owner={view.role==='business_owner'} me={view.user.id} disabled={busy||!reason.trim()} save={body=>save(base+'provenance-policy',body)}/>}
      {view.loyalty&&<LoyaltyPolicy key={"loyalty"+view.loyalty.version+'-'+!!view.loyalty.pending} panel={view.loyalty} owner={view.role==='business_owner'} me={view.user.id} disabled={busy||!reason.trim()} save={body=>save(base+'loyalty-policy',body)}/>}
      {view.refunds&&<RefundPolicy key={view.refunds.version+'-'+!!view.refunds.pending} panel={view.refunds} owner={view.role==='business_owner'} me={view.user.id} disabled={busy||!reason.trim()} save={body=>save(base+'refund-policy',body)}/>}
      {view.matrix&&<RolePanel matrix={view.matrix} me={view.user.id} busy={busy} reason={reason} save={(path,data)=>save(base+path,data)}/>}
      <fieldset disabled={busy||!reason.trim()}>
        {manager&&<section><h2>Outlet access</h2>
          <form onSubmit={form(base+'staff')}>
            <label>Account UUID<input name="account" required/></label>
            <label>Staff role<select name="role" value={primary} onChange={e=>pick(e.target.value)}>{(view.matrix?.assignable??['cashier','reviewer','editor','warehouse','driver']).map(r=><option key={r} value={r}>{label(r)}</option>)}</select></label>
            <label>Grant expires<input type="datetime-local" name="expires" required/></label>
             {view.matrix&&<details className="assignRoles" key={primary}><summary>Additional roles · same expiry</summary>
            {view.matrix.assignable.filter(r=>r!==primary).map(r=><label key={r}><input type="checkbox" name="additional" value={r}/>{label(r)}</label>)}</details>}
            {view.matrix&&<ScopeFields/>}
            <button>Grant access</button></form>
          {view.team.map(m=><article key={m.id}><p>{m.name} · {(m.assigned||[m.role]).map(label).join(', ')} · {m.account} · {new Date(m.expires).toLocaleString()} {m.role!=='manager'&&!protectedRoles.includes(m.role)&&
            <button onClick={()=>save(base+'staff/'+m.id+'/revoke',{})}>Revoke {m.name}</button>}</p>
            {view.admin&&<Boundaries staff={m} owner={view.role==="business_owner"} save={data=>void save(base+"staff/"+m.id+"/boundaries",data)}/>}</article>)}</section>}
        {view.canPolicy&&<section><h2>Policy · {key}</h2>
          {(policyRole==='manager'||policyRole==='editor')&&<form key={latest?.id} onSubmit={form(policy,{version:latest?.version||0})}>
            <label>Policy text<textarea name="content" required maxLength={10000}/></label><button>Save revision</button></form>}
          {latest&&!latest.approved_by&&<>
            {policyRole==='manager'&&<form onSubmit={form(policy+'/'+latest.id+'/delegate')}>
              <label>Delegate to<select name="reviewer" required>{view.team.filter(s=>['reviewer','independent_reviewer'].includes(s.role)&&s.account!==latest.author).map(m=><option key={m.id} value={m.account}>{m.name} · {m.account}</option>)}</select></label>
              <label>Decision deadline<input name="deadline" type="datetime-local" required/></label><button>Delegate review</button></form>}
            {['manager','reviewer'].includes(policyRole||'')&&latest.author!==view.user.id&&(!latest.reviewer||latest.reviewer===view.user.id)&&
              <button onClick={()=>save(policy+'/'+latest.id+'/approve',{})}>Approve policy</button>}
          </>}
          {view.history.map(r=><p key={r.id}>v{r.version} · {r.content} · {r.approved_by?'Approved by '+r.approved_by:r.reviewer?'Assigned to '+r.reviewer+' until '+r.deadline:'Pending'}</p>)}
        </section>}
        {view.canReview&&<section><h2>Identity &amp; privacy review</h2>
          {view.cases.map(c=><p key={c.id}>{c.kind} · {c.account} · {c.reference} · {c.state}
            {access?.identity!=='view'&&c.state==='pending'&&c.account!==view.user.id&&['approve','reject'].map(decision=>
              <button key={decision} onClick={()=>save(queue+'/'+c.id,{decision})}>{decision} request</button>)}</p>)}</section>}
      </fieldset>
      {view.canAudit&&<section><h2>Outlet audit</h2>{view.events.map(e=><p key={e.id}>{new Date(e.at).toLocaleString()} · {e.action} · {e.actor} → {e.target} · {e.reason}</p>)}</section>}
    </>}
  </main>
}
createRoot(document.getElementById('root')!).render(<StaffAccess/>)
