import {useEffect,useState} from 'react'
import {request} from '../catalog/published'

type Preference={enabled:boolean;locale:string;version:number}
type Attempt={number:number;at:string;outcome:string;message:string|null}
type Delivery={event:string;order_id:string;state:string;status:string;next_attempt:string|null;attempts:Attempt[]}

export function OrderMail({base}:{base:string}){
  const [saved,setSaved]=useState<Preference>()
  const [rows,setRows]=useState<Delivery[]>()
  const [page,move]=useState(0)
  const [revision,reload]=useState(0)
  const [busy,wait]=useState(false)
  const [note,say]=useState('')
  const [pending,remember]=useState<Preference & {key:string}>()
  useEffect(()=>{
    const ctrl=new AbortController()
    Promise.all([request<Preference>(base,undefined,ctrl.signal),
      request<Delivery[]>(base+'/history?page='+page,undefined,ctrl.signal)])
      .then(([preference,history])=>{
        if(ctrl.signal.aborted)return
        setSaved(preference)
        setRows(history)
      }).catch(()=>{if(!ctrl.signal.aborted)say('Email settings unavailable. Reload to check access.')})
    return ()=>ctrl.abort()
  },[base,revision,page])
  function refresh(index:number){
    setRows(undefined)
    setSaved(undefined)
    remember(undefined)
    say('')
    move(index)
    reload(n=>n+1)
  }
  async function save(data:Preference & {key:string}){
    wait(true)
    remember(data)
    try{
      await request<Preference>(base,data)
      refresh(0)
      say('Email settings saved')
    }catch{
      say('Save unconfirmed. Retry the same change or reload to check your latest settings.')
    }finally{wait(false)}
  }
  return <details className="mail">
    <summary>Order emails · Sandbox</summary>
    <p>Only future updates for this outlet are captured here. No email leaves the sandbox. Changing settings cancels pending copies. Your order inbox stays active.</p>
    {saved&&<form key={saved.version} onSubmit={e=>{
      e.preventDefault()
      const form=new FormData(e.currentTarget)
      void save({key:crypto.randomUUID(),version:saved.version,enabled:form.has('enabled'),locale:String(form.get('locale'))})
    }}>
      <label><input type="checkbox" name="enabled" defaultChecked={saved.enabled} disabled={busy||!!pending}/> Capture order emails</label>
      <label>Email language<select name="locale" defaultValue={saved.locale} disabled={busy||!!pending}>
        <option value="en">English</option><option value="si">සිංහල</option><option value="ta">தமிழ்</option>
      </select></label>
      <button disabled={busy||!!pending}>Save email settings</button>
    </form>}
    <p aria-live="polite">{note}</p>
    {pending&&!busy&&<button onClick={()=>save(pending)}>Retry email settings</button>}
    <h2>Delivery history · Page {page+1}</h2>
    <nav>
      <button disabled={busy} onClick={()=>refresh(page)}>Reload emails</button>
      <button disabled={busy||page===0} onClick={()=>refresh(page-1)}>Previous emails</button>
      <button disabled={busy||rows?.length!==25} onClick={()=>refresh(page+1)}>Next emails</button>
    </nav>
    {rows?.length===0&&<p>No email history on this page.</p>}
    {rows?.map(row=><details key={row.event}>
      <summary>{row.state} · {row.status} · {row.order_id}</summary>
      {row.next_attempt&&<p>Next attempt {new Date(row.next_attempt).toLocaleString()}</p>}
      {row.attempts.map(a=><div key={a.number}>
        <p>Attempt {a.number} · {a.outcome} · {new Date(a.at).toLocaleString()}</p>
        {a.message&&<details><summary>View email source</summary><pre>{a.message}</pre></details>}
      </div>)}
    </details>)}
  </details>
}
