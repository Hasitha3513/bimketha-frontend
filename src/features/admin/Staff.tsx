import {useState} from 'react'
import {assignments,activate,assign,presets,staff} from './assignments'
import {outlets} from '../partners/network'
import {read,save} from '../../shared/storage'
import {choices, EditorForm, useNotice} from './controls'

export function Staff(){
  const {notice,run}=useNotice()
  const [expanded,toggle]=useState(false)
  const actor=staff()
  const id=read<string>('staffPreview','')
  return <details className="panel" onToggle={e=>toggle(e.currentTarget.open)} open={actor!==undefined || expanded}>
    <summary>Demo staff access · {actor===undefined?'Head office':actor?.role||'Suspended'}</summary>
    {(expanded || actor!==undefined) && <>
    <p>Local navigation simulation. Switch back to head office to manage assignments.</p>
    <label>Preview as
      <select value={id} onChange={e=>{
        const next=e.target.value
        save('staffPreview',next)
        const selected=staff()
        location.hash=selected ? presets[selected.role][0] : 'overview'
      }}>
        <option value="">Head office</option>
        {assignments().map(x=><option key={x.id} value={x.id} disabled={!x.active}>
          {x.alias} · {x.role} {x.outlet}
        </option>)}
      </select>
    </label>
    {actor===undefined && <>
      <EditorForm title="Assign a demonstration role" fields={[
        ['alias','Fictional staff alias'],
        ['role','Staff role',choices(...Object.keys(presets))],
        ['outlet','POS scope',[['HQ','Head office'],...outlets().filter(o=>o.active).map(o=>[o.id,o.name] as [string,string])]],
      ]} submit={v=>assign(v.alias,v.role,v.outlet)} label="Assign role"/>
      {notice}
      {assignments().map(x=><div className="line" key={x.id}>
        <span>{x.alias} · {x.role} · {x.outlet || 'Head office'}</span>
        <button onClick={()=>run(()=>activate(x.id,!x.active))}>{x.active?'Suspend':'Activate'} {x.alias}</button>
      </div>)}
    </>}
    </>}
  </details>
}
