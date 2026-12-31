import {useState} from 'react'
import './offlineSettings.css'

export type Rules={enabled:boolean;receipt:string;total:string;tickets:number;minutes:number;auto_sync:boolean;earn:boolean;restricted_roles:string[]}
export type OfflineWindow={shift:string;rules:Rules;server_time:string;expires:string;used:number;spent:string}
type Revision={id:string;version:number;author:string;approved_by:string|null;proposal:{rules:Rules|null;reason:string;until:string|null}}
export type Panel={device:string;active:Revision|null;version:number;pending:Revision|null;history:Revision[]}
const defaults:Rules={enabled:true,receipt:'25000',total:'100000',tickets:10,minutes:240,auto_sync:true,earn:true,restricted_roles:[]}
type Props={roles:string[];panels:Panel[];actor:string;owner:boolean;command:(action:string,fields:object)=>Promise<void>}
function current(panel:Panel){
  return panel.active
}
function Summary({rules}:{rules:Rules|null}){
  return rules?<p>{rules.enabled?'Enabled':'Disabled'} · LKR {rules.receipt} per sale · LKR {rules.total} combined · {rules.tickets} receipts / {rules.minutes} min · {rules.auto_sync?'Auto + manual':'Manual'} sync · Earning {rules.earn?'on':'off'} · Excluded roles {rules.restricted_roles.join(', ')||'none'}</p>:<p>Use outlet settings</p>
}
export function OfflineSettings({roles,panels,actor,owner,command}:Props){
  const [device,select]=useState('')
  const outlet=panels.find(p=>!p.device)!
  const target=panels.find(p=>p.device===device)??outlet
  const row=current(target)
  const base=current(outlet)?.proposal.rules??defaults
  const active=row?.proposal.rules??base
  const pending=target.pending
  const [reason,explain]=useState('')
  const [preset,load]=useState<{rules:Rules|null;key:string}>()
  const values=preset?preset.rules:pending?pending.proposal.rules:active
  const rules=values??base
  const [inherit,setInherit]=useState(false)
  function restore(value:Rules|null){
    load({rules:value,key:crypto.randomUUID()})
    setInherit(value===null)
  }
  return <details id="offline-settings" open={location.hash==='#offline-settings'}>
    <summary>Offline POS settings · D11</summary>
    <section>
      <label>Policy scope<select value={target.device} onChange={e=>{select(e.target.value);load(undefined);setInherit(panels.find(p=>p.device===e.target.value)?.pending?.proposal.rules===null);explain('')}}>
        {panels.map(p=><option key={p.device} value={p.device}>{p.device?'Register '+p.device:'Outlet default'}</option>)}
      </select></label>
      <h2>Current limits · {row?'v'+row.version:target.device?'Inherited':'Default'}</h2>
      <Summary rules={active}/>
      {row?.proposal.until&&<p>Temporary until {new Date(row.proposal.until).toLocaleString()}</p>}
      {target.device&&!base.enabled&&<p>Offline sales are disabled for this outlet.</p>}
      <small>Cash only. No discounts, redemption or refunds offline. Device limits include synced offline sales in the rolling period. Renewing access does not reset spending.</small>
      {pending&&<section>
        <b>Pending revision {pending.version}</b>
        <Summary rules={pending.proposal.rules}/>
        <p>{pending.proposal.reason} · Proposed by {pending.author}</p>
        <p>{pending.proposal.until?'Until '+new Date(pending.proposal.until).toLocaleString():'Until replaced'}</p>
      </section>}
      <label>Policy reason<input required maxLength={80} value={reason} onChange={e=>explain(e.target.value)}/></label>
      {pending&&(actor===pending.author?<p>Another owner or Super Admin must approve this change.</p>:
        <button disabled={!reason.trim()} onClick={()=>command('approve_offline',{device:target.device||null,reason,revision:pending.id})}>Approve offline revision {pending.version}</button>)}
      {owner&&<>
        <h2>{pending?'Replace proposal':'Edit limits'}</h2>
        {target.device&&<label><input type="checkbox" checked={inherit} onChange={e=>setInherit(e.target.checked)}/>Use outlet settings</label>}
        <form key={target.device+':'+(preset?.key??target.version)} onSubmit={e=>{
          e.preventDefault()
          const f=new FormData(e.currentTarget)
          const duration=Number(f.get('temporary'))
          void command('propose_offline',{device:target.device||null,version:target.version,reason,
            until:duration?new Date(Date.now()+duration*60000).toISOString():null,
            rules:inherit?null:{enabled:f.has('enabled'),receipt:f.get('receipt'),total:f.get('total'),
              tickets:Number(f.get('tickets')),minutes:Number(f.get('minutes')),auto_sync:f.has('auto'),earn:f.has('earn'),restricted_roles:f.getAll('restricted')}})
        }}>
          <fieldset className="bar" disabled={inherit}>
            <label><input type="checkbox" name="enabled" defaultChecked={rules.enabled}/>Allow offline cash</label>
            <label>Sale limit LKR<input required type="number" min=".01" step=".01" name="receipt" defaultValue={rules.receipt}/></label>
            <label>Combined limit LKR<input required type="number" min=".01" step=".01" name="total" defaultValue={rules.total}/></label>
            <label>Receipt count<input required type="number" min="1" max="100" name="tickets" defaultValue={rules.tickets}/></label>
            <label>Offline minutes<input required type="number" min="1" max="1440" name="minutes" defaultValue={rules.minutes}/></label>
            <label><input type="checkbox" name="auto" defaultChecked={rules.auto_sync}/>Auto sync</label>
            <label><input type="checkbox" name="earn" defaultChecked={rules.earn}/>Earn points after sync</label>
            <details className="offlineRoles"><summary>Exclude roles from offline sales</summary>
              <small>These exclusions only restrict existing POS rights. Device settings replace outlet defaults. Disabling the outlet always blocks all devices.</small>
              <div>{roles.map(role=><label key={role}><input type="checkbox" name="restricted" value={role} defaultChecked={rules.restricted_roles.includes(role)}/>{role.replaceAll('_',' ')}</label>)}</div>
            </details>
          </fieldset>
          <label>Temporary override in minutes (1–60, blank for permanent)<input name="temporary" type="number" min="1" max="60"/></label>
          <button type="button" onClick={()=>restore(defaults)}>Load defaults</button>
          <button className="solid" disabled={!reason.trim()}>Propose offline limits</button>
        </form>
      </>}
      <details><summary>Approved revisions</summary>
        {target.history.map(r=><section key={r.id}>
          <b>v{r.version} · {r.proposal.reason}</b><Summary rules={r.proposal.rules}/>
          <p>By {r.author} · Approved by {r.approved_by} {r.proposal.until&&'· Until '+new Date(r.proposal.until).toLocaleString()}</p>
          {owner&&<button onClick={()=>restore(r.proposal.rules)}>Load v{r.version} for review</button>}
        </section>)}
      </details>
    </section>
  </details>
}
