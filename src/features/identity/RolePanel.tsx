import {useState} from 'react'
import './roles.css'

type Rights=Record<string,string>
type Limits=Record<string,string|null>
type Row={
  limits:Limits;default_limits:Limits
  history:{version:number;author:string;approved_by:string;change:{permissions:Rights;limits?:Limits;reason:string}}[]
  role:string; defaults:Rights; permissions:Rights; version:number; active:number
  pending:null|{permissions:Rights;limits?:Limits;reason:string}; author:string|null; revision:string|null
}
export type Matrix={gates:Rights;areas:Record<string,string[]>;roles:Row[];assignable:string[]}
export const protectedRoles=['business_owner','super_admin']
export function label(key:string){
  return key.split('_').map(s=>['hr','pos'].includes(s)?s.toUpperCase():s.charAt(0).toUpperCase()+s.slice(1)).join(' ')
}
type Props={matrix:Matrix;me:string;busy:boolean;reason:string;save:(path:string,data:object)=>Promise<void>}

export function RolePanel(props:Props){
  const [selected,choose]=useState('cashier')
  const row=props.matrix.roles.find(r=>r.role===selected)!
  return <section className="roles">
    <div className="roleHeading"><h2>Roles &amp; permissions</h2><span>{props.matrix.roles.length} roles · This outlet</span></div>
    <label>Permission profile
      <select value={selected} onChange={e=>choose(e.target.value)}>
        {props.matrix.roles.map(r=><option key={r.role} value={r.role}>{label(r.role)}{r.pending?' · Pending review':''}</option>)}
      </select>
    </label>
    <Editor {...props} row={row} key={selected+'-'+row.version+'-'+row.active}/>
  </section>
}
function Editor({matrix,me,busy,reason,save,row}:Props & {row:Row}){
  const [rights,set]=useState(row.pending?.permissions??row.permissions)
  const baseline=row.pending?.limits??row.limits
  const [limits,adjust]=useState(baseline)
  const keys=Object.keys(row.limits)
  const limitChanges=keys.filter(k=>limits[k]!==row.limits[k])
  const fields=[...Object.keys(matrix.areas),...Object.keys(matrix.gates)]
  const changes=fields.filter(k=>rights[k]!==row.permissions[k])
  const dirty=keys.some(k=>limits[k]!==baseline[k])||fields.some(k=>rights[k]!== (row.pending?.permissions??row.permissions)[k])
  function change(key:string,value:string){
    const next={...rights}
    if(value)next[key]=value
    else delete next[key]
    if(!value||value==='view')for(const [gate,parent] of Object.entries(matrix.gates))if(parent===key)delete next[gate]
    set(next)
  }
  const prefix='roles/'+row.role+'/'
  return <>
    <p><b>{label(row.role)}</b> · {row.active?'Active revision '+row.active:'Using defaults'} · {changes.length+limitChanges.length} changes</p>
    <p>Each selection applies to one area only. View permits reads. Manager permits that area's management actions. Existing approval checks still apply.</p>
    {protectedRoles.includes(row.role)&&<p>Permission administration stays protected. Staff assignment cannot grant this position.</p>}
    {row.pending&&<div className="pending"><strong>Revision {row.version} · Awaiting independent review</strong>
      <p>Submitted by {row.author} · {row.pending.reason}</p>
      {row.author===me?<p>Another owner or super admin must approve this proposal.</p>:
        <button className="solid" disabled={busy||dirty||!reason.trim()} onClick={()=>void save(prefix+'approve',{revision:row.revision})}>Approve revision {row.version}</button>}
    </div>}
    {row.history.length>0&&<details><summary>Approved revisions · last 10</summary>
      {row.history.map(v=><div key={v.version}>
        <p>v{v.version} · {v.change.reason} · {v.author} approved by {v.approved_by}</p>
        <button disabled={busy} onClick={()=>{set(v.change.permissions);adjust(v.change.limits??row.default_limits)}}>Load revision {v.version} for review</button>
      </div>)}
    </details>}
    <div className="rights">
      {Object.entries(matrix.areas).map(([area,choices])=><label key={area} className={changes.includes(area)?'changed':''}>
        {label(area)} <small>Active · {label(row.permissions[area]||'off')}</small>
        <select aria-label={label(area)+' permission'} disabled={busy} value={rights[area]||''} onChange={e=>change(area,e.target.value)}>
          <option value="">Off</option>
          {area!=='exports'&&<option value="view">View only</option>}
          {choices.map(v=><option key={v} value={v}>{label(v)}</option>)}
        </select>
      </label>)}
    </div>
    <h3>Approval limits</h3>
    <p>Maximum per transaction in LKR, except discount (%). Zero blocks approval. An unlimited amount still requires permission.</p>
    <div className="rights">
      {keys.map(k=><div key={k} className={limitChanges.includes(k)?'limit changed':'limit'}>
        <label>{label(k)} {k==='discount'?'%':'LKR'} <small>Active · {row.limits[k]??'Unlimited'}</small>
          <input aria-label={label(k)+' limit'} disabled={busy||limits[k]===null} type="number" min="0" step="0.01" max={k==='discount'?100:undefined} value={limits[k]??''} onChange={e=>adjust({...limits,[k]:e.target.value})}/>
        </label>
        <label><input type="checkbox" disabled={busy} checked={limits[k]===null} onChange={e=>adjust({...limits,[k]:e.target.checked?null:'0'})}/>Unlimited</label>
      </div>)}
    </div>
    <h3>Individual actions</h3>
    <p>Enable the area first. These checks can further restrict an action, never override its required role.</p>
    <div className="rights actionGrid">
      {Object.entries(matrix.gates).map(([key,parent])=>
        <label key={key} className={changes.includes(key)?'changed':''}>
          <input type="checkbox" disabled={busy||!rights[parent]||rights[parent]==='view'} checked={rights[key]==='allow'} onChange={e=>change(key,e.target.checked?'allow':'')}/>
          {label(key)} <small>{label(parent)} · Active {row.permissions[key]?'on':'off'}</small>
        </label>)}
    </div>
    <div className="bar">
      <button disabled={busy} onClick={()=>{set(row.defaults);adjust(row.default_limits)}}>Load defaults</button>
      <button disabled={busy} onClick={()=>{set(row.permissions);adjust(row.limits)}}>Load active</button>
      <button className="solid" disabled={busy||!dirty||!reason.trim()||keys.some(k=>limits[k]===""||Number(limits[k])<0||k==="discount"&&Number(limits[k])>100)} onClick={()=>void save(prefix+'propose',{version:row.version,permissions:rights,limits})}>
        {row.pending?'Replace proposal':'Submit for review'}
      </button>
    </div>
    {!reason.trim()&&<p>Enter a decision reason above to submit or approve.</p>}
  </>
}
