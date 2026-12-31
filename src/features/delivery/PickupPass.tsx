import {useState} from 'react'
import {request} from '../../shared/api'

export type Pickup={revision:number;hours:number;deadline:string|null;expired:boolean;delegates:boolean;delegated:boolean;issued:boolean;custodian:string}

export function PickupPass({pickup,order,version}:{pickup:Pickup;order:string;version:number}){
  const [delegate,setDelegate]=useState('')
  const [pass,setPass]=useState<{code:string;version:number}>()
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  async function issue(delegate:string|null){
    setBusy(true)
    setError('')
    try{
      setPass(await request<{code:string;version:number}>('orders/'+order+'/pickup-pass',{
        key:crypto.randomUUID(),version:pass?.version??version,reason:'Pickup authorization',delegate
      }))
    }catch{
      setPass(undefined)
      setError('Could not confirm the code. Refresh your order before trying again.')
    }finally{setBusy(false)}
  }
  if(pickup.expired)return <p>Pickup expired. Contact the collection desk for a return review.</p>
  return <section>
    {pickup.deadline&&<p>Collect before {new Date(pickup.deadline).toLocaleString()}</p>}
    <p>Show this code only at the desk or to your authorized collector. A new code replaces the previous code and authorization.</p>
    {pickup.delegates&&<label>Delegate reference (leave blank for yourself)
      <input value={delegate} onChange={e=>setDelegate(e.target.value)} maxLength={80} placeholder="Use a non-personal reference"/></label>}
    <button type="button" disabled={busy} onClick={()=>void issue(delegate.trim()||null)}>
      {pass||pickup.issued?'Replace pickup code':'Get pickup code'}
    </button>
    {pass&&<p>One-time pickup code · <code>{pass.code}</code> · Save it before leaving this page.</p>}
    {error&&<p role="alert">{error}</p>}
  </section>
}
