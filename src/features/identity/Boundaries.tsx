type Scope={start:string|null;end:string|null;device:string|null;bins:string[]}
export type Staff={assigned?:string[];id:string;account:string;role:string;name:string;expires:string;version:number;scope:Scope;sensitive_until:string|null}
function local(value?:string|null){
  if(!value)return ''
  const date=new Date(value)
  return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16)
}
export function readScope(fields:FormData){
  const time=(key:string)=>fields.get(key)?new Date(String(fields.get(key))).toISOString():null
  const scope={start:time('start'),end:time('end'),device:fields.get('device')||null,
    bins:String(fields.get('bins')||'').split(',').map(v=>v.trim().toUpperCase()).filter(Boolean)}
  for(const key of ['start','end','device','bins'])fields.delete(key)
  return scope
}
export function ScopeFields({scope}:{scope?:Scope}){
  return <details className="assignRoles">
    <summary>Shift &amp; warehouse permissions</summary>
    <p>Enter both times in local time. The interval applies to every assigned role. Leave both empty for the full grant period.</p>
    <label>Shift starts<input type="datetime-local" name="start" defaultValue={local(scope?.start)}/></label>
    <label>Shift ends<input type="datetime-local" name="end" defaultValue={local(scope?.end)}/></label>
    <label>POS device<input name="device" defaultValue={scope?.device??''} placeholder="All registers"/></label>
    <label>Warehouse bins<input name="bins" defaultValue={scope?.bins.join(', ')} placeholder="A, B"/></label>
    <p>Use existing storage bin codes. Empty means all bins. A bin list restricts access to the selected lots. It also disables POS, delivery and outlet-wide stock operations.</p>
  </details>
}
export function Boundaries({staff,owner,save}:{staff:Staff;owner:boolean;save:(data:object)=>void}){
  if(['business_owner','manager'].includes(staff.role))return null
  if(staff.role==='super_admin')return <div>
    <p>Sensitive access · {staff.sensitive_until?'Expires '+new Date(staff.sensitive_until).toLocaleString():'Locked'}</p>
    {owner&&<p>Allow 1 to 60 minutes for sensitive work. The earlier account grant expiry takes precedence. Enter a decision reason above.</p>}
    {owner&&<form onSubmit={e=>{
      e.preventDefault()
      save({kind:'elevation',version:staff.version,minutes:Number(new FormData(e.currentTarget).get('minutes'))})
    }}>
      <label>Access minutes<input name="minutes" type="number" min={1} max={60} defaultValue={60} required/></label>
      <button>Allow sensitive access</button>
      <button type="button" onClick={()=>save({kind:'elevation',version:staff.version,minutes:0})}>Lock sensitive access</button>
    </form>}
  </div>
  const s=staff.scope
  return <details><summary>Change access scope · {s.device||'All registers'} · {s.bins.join(', ')||'All bins'}</summary>
    {s.start&&s.end&&<p>Shift · {new Date(s.start).toLocaleString()} – {new Date(s.end).toLocaleString()}</p>}
    <form key={staff.version} onSubmit={e=>{
      e.preventDefault()
      save({kind:'scope',version:staff.version,scope:readScope(new FormData(e.currentTarget))})
    }}><ScopeFields scope={s}/><button>Save access scope</button></form>
  </details>
}
