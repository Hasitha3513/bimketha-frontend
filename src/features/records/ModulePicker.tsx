import {useState} from 'react'

type Module={code:string;title:string;group:string;desk:string;action:boolean;lookup:string|null;reference:string|null;reversal:string|null}

const tools:Record<string,string>={
  partners:'/partners.html?staff=1',pos:'/pos.html?',supply:'/operations.html?supply',delivery:'/operations.html?delivery',
  catalog:'/admin.html?catalog',orders:'/operations.html?orders',finance:'/operations.html?finance',staff:'/admin.html?access',
  content:'/admin.html?studio',people:'/admin.html?code=UX-06-009',support:'/operations.html?code=UX-15-002',
}

export function ModulePicker({specs,code,visit,actor,outlet,disabled}:{specs:Module[];code:string;visit:(code:string)=>void;actor:string;outlet:string;disabled:boolean}){
  const current=specs.find(s=>s.code===code)
  const [group,choose]=useState('Everything')
  const [q,search]=useState('')
  const [pins,pin]=useState<string[]>([])
  const groups=Array.from(new Set(specs.map(s=>s.group)))
  const list=specs.filter(s=>q.trim()?(s.title+' '+s.group+' '+s.code).toLowerCase().includes(q.trim().toLowerCase()):group==='Everything'||group===s.group||group==='Pinned'&&pins.includes(s.code))
  return <fieldset disabled={disabled} className="modulePicker">
    <div className="bar">
      <label>Workspace<select value={group} onChange={e=>{
        const value=e.target.value
        choose(value);search('')
        const target=specs.find(s=>s.group===value||value==='Everything'||value==='Pinned'&&pins.includes(s.code))
        if(target)visit(target.code)
      }}>{['Everything','Pinned',...groups].map(g=><option key={g}>{g}</option>)}</select></label>
      <label>Find module<input type="search" value={q} onChange={e=>search(e.target.value)} placeholder="Search all modules"/></label>
      <b>{list.length} / {specs.length}</b>
    </div>
    <nav className="moduleList" aria-label="Workspace modules">
      {list.map(s=><button key={s.code} data-module={s.code} aria-pressed={s.code===code} onClick={()=>visit(s.code)}>{s.title}<small>{s.code}</small></button>)}
      {!list.length&&<p>No matching modules</p>}
    </nav>
    <p>Signed in · {actor}</p>
    {current&&<>
      <div className="bar"><h2>{code} · {current.title}</h2>
        <button onClick={()=>pin(pins.includes(code)?pins.filter(x=>x!==code):[...pins,code])}>{pins.includes(code)?'Unpin':'Pin'}</button>
        {tools[current.desk]&&<a href={tools[current.desk]+'&outlet='+encodeURIComponent(outlet)+(current.desk==='people'?'#support':'')}>Open related tools · {current.desk}</a>}
      </div>
      <p>{current.action?'Independent approval, then explicit apply. '+current.reversal:current.reference?'Review only. Link a saved '+current.reference+' before submission.':current.lookup?'Review only. Choose a current source before submission.':'Review only. Approval records the decision without posting.'}</p>
    </>}
  </fieldset>
}
