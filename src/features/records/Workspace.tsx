import {useState} from 'react'
import modules from './modules.json'
import { read, save } from '../../shared/storage'
import {Grid,useSearch,Export,Empty} from '../admin/ui'
type Module={title:string;fields:string[];type:string}
type Row={id:string;values:string[];status:string}
const spaces:Record<string,Module[]>=modules
const groups=Object.keys(spaces)
const actions:Record<string,string>={
 'Products & variants':'#inventory','Orders command center':'#orders','Manual payment review':'#orders','Customer 360':'#customers','Inventory control':'#inventory','Stock availability':'#inventory','Outlet inventory':'#inventory','Agent applications':'#applications','Franchise applications':'#applications','Visual CMS builder':'?studio=site','Marketing campaigns':'?studio=offers','Promotions & coupons':'?studio=offers','Campaign builder':'?studio=offers','Campaign calendar':'?studio=offers','Packaging workbench':'#packaging','Finished stock conversion':'#packaging','Packaging orders':'#packaging','Sales history':'#reports','Custom reports':'#reports','Website editor':'?studio=site','Dispatch overview':'#orders','Order routing':'#orders'
}
const pathFor=(screen:Module,group:string)=>{
 if(actions[screen.title])return actions[screen.title]
 if(group==='Outlet POS'&&/shift|terminal|payment|receipt|bill|cash|checkout|product lookup/i.test(screen.title))return '#pos'
 if(screen.type==='cms')return '?studio=site'
 if(screen.type==='inventory')return '#inventory'
 if(screen.type==='pack')return '#packaging'
 return ''
}
export function Workspace(){
 const [group,pick]=useState('Head office ERP'),[index,select]=useState(0),[q,query]=useState('')
 const screen=spaces[group][index],path=pathFor(screen,group)
 return <>
   <div className="tools">
    <select aria-label="Workspace" value={group} onChange={e=>{pick(e.target.value);select(0);query('')}}>{groups.map(g=><option key={g}>{g}</option>)}</select>
    <input type="search" aria-label="Find module" value={q} placeholder="Find a module" onChange={e=>query(e.target.value)}/>
   </div>
   <div className="records">
     <div className="moduleList">{spaces[group].map(({title},i)=>title.toLowerCase().includes(q.toLowerCase())&&<button key={i} className={index===i?'current':''} onClick={()=>select(i)}>{title}</button>)}</div>
     <section><div className="line"><h2>{screen.title}</h2>{path&&<a className="primary" href={path}>Open workspace</a>}</div>
       <RecordList key={group+index} screen={screen} name={group+' / '+screen.title}/>
     </section>
   </div>
 </>
}

function RecordList({screen,name}:{screen:Module;name:string}){
 const key='register.'+name
 const rows=read<Row[]>(key,[])
 const [edit,set]=useState<Row|null>(null)
 const {input,matches}=useSearch('Search entries')
 const fields=screen.fields.length?[...new Set(screen.fields)]:['Reference','Details','Notes']
 const filtered=rows.filter(r=>matches(r.values.join(' ')+r.status))
 const update=(value:Row)=>save(key,[value,...rows.filter(r=>r.id!==value.id)])
 const approve=screen.type==='approval'
 return <>
  <p className="muted">Local register · Each module has its own entries. No external actions are sent.</p>
  <div className="tools">{input}<button className="primary" onClick={()=>set({id:crypto.randomUUID(),values:[],status:'Open'})}>Add entry</button>
  <Export name={screen.title} rows={[[...fields,'Workflow'],...filtered.map(r=>[...r.values,r.status])]}/></div>
  {edit&&<form className="panel form" key={edit.id} onSubmit={e=>{
    e.preventDefault()
    const form=new FormData(e.currentTarget)
    update({...edit,values:fields.map((_,i)=>String(form.get(String(i))||'').trim())})
    set(null)
  }}>
    {fields.map((label,i)=><label key={i}>{label}<input type={/password|pin|secret|card number|token/i.test(label)?'text':/date|birthday/i.test(label)?'date':'text'}
       name={String(i)} autoComplete="off" required={i===0} placeholder="Sample data only" maxLength={180} defaultValue={edit.values[i]}/></label>)}
    <button className="primary">Save entry</button><button type="button" onClick={()=>set(null)}>Cancel</button>
  </form>}
  {!filtered.length?<Empty text="No matching entries. Add an entry or change your filter."/>:
   <Grid head={[...fields,'Workflow','Actions']}>{filtered.map(r=><tr key={r.id}>{r.values.map((v,i)=><td key={i}>{v}</td>)}<td>{r.status}</td>
    <td><div className="actions">
      <button onClick={()=>set(r)}>Edit</button>
      <button onClick={()=>update({...r,status:r.status==='Open'?(approve?'Approved':'Complete'):'Open'})}>{r.status==='Open'?(approve?'Approve':'Complete'):'Reopen'}</button>
      {approve&&r.status==='Open'&&<button onClick={()=>update({...r,status:'Rejected'})}>Reject</button>}
      <button onClick={()=>{if(confirm('Remove this entry from this browser?')){save(key,rows.filter(x=>x.id!==r.id));if(edit?.id===r.id)set(null)}}}>Delete</button>
    </div></td></tr>)}</Grid>}
 </>
}
