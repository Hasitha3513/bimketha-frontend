import {useState} from 'react'
import {request} from './published'

type Entry={id:string;target:string;amount:string;kind:string;at:string}
type Wallet={balance:string;history:Entry[];offers:{review:string;receipt:string;amount:string;accepted:boolean}[]}

export function StoreCredit({outlet,member}:{outlet:string;member:string}){
  const path='outlets/'+encodeURIComponent(outlet)+'/pos/credit'
  const [wallet,set]=useState<Wallet>()
  const [permit,show]=useState<Entry>()
  const [busy,wait]=useState(false)
  const [error,say]=useState('')
  async function load(data?:object){
    if(busy)return
    wait(true);say('')
    try{
      if(data){
        const result=await request<Entry>(path,{...data,key:crypto.randomUUID()})
        if(result.kind==='permit')show(result)
      }
      const current=await request<Wallet>(path)
      set(current)
      show(old=>old&&!current.history.some(h=>h.kind==='spend'&&h.target===old.id)&&Date.parse(old.at)+600000>Date.now()?old:undefined)
    }catch{say('Unable to confirm. Refresh and check the amount and current balance.')}
    finally{wait(false)}
  }
  return <details onToggle={e=>{if(e.currentTarget.open&&!wallet)void load()}}>
    <summary>Store credit</summary>
    <p>Outlet {outlet} · Member <code style={{overflowWrap:'anywhere'}}>{member}</code></p>
    <button disabled={busy} onClick={()=>load()}>Refresh credit</button>
    {error&&<p role="alert">{error}</p>}
    {wallet&&<>
      <p><strong>Available credit · LKR {Number(wallet.balance).toFixed(2)}</strong></p>
      {wallet.offers.map(o=><article key={o.review}>
        <p>Receipt {o.receipt} · LKR {o.amount}</p>
        {o.accepted?<p>Consent recorded · Awaiting posting</p>:<>
          <p>Accept store credit instead of a refund to the original payment method. To decline, leave this unapproved and ask staff to reject the request.</p>
          <button disabled={busy} onClick={()=>load({action:'consent',review:o.review,amount:o.amount})}>Accept LKR {o.amount} as store credit</button>
        </>}
      </article>)}
      {Number(wallet.balance)>0&&<form onSubmit={e=>{
        e.preventDefault()
        void load({action:'permit',amount:new FormData(e.currentTarget).get('amount')})
      }}>
        <p>Only share the code with your cashier for this purchase. It expires after 10 minutes.</p>
        <label>Spend at this outlet (LKR)<input required type="number" name="amount" step=".01" min=".01" max={wallet.balance}/></label>
        <button disabled={busy}>Authorize one POS payment</button>
      </form>}
      {permit&&<p>Give the cashier this one-use code for LKR {permit.amount}. Expires at {new Date(Date.parse(permit.at)+600000).toLocaleTimeString()} · <code style={{overflowWrap:'anywhere'}}>{permit.id}</code></p>}
      {wallet.history.filter(h=>['issue','restore','spend'].includes(h.kind)).map(h=><p key={h.id}>{new Date(h.at).toLocaleString()} · {h.kind} · LKR {h.amount}</p>)}
    </>}
  </details>
}
