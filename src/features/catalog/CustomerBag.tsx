import { useEffect, useState } from 'react'
import { request } from './published'

type Ref = {slug: string; sku: string}
type Item = Ref & {units: number}
type Cart = {version: number; items: Item[]}
type Address = {id: string; version: number; recipient: string; phone: string; address: string}
type Quote = {id: string; outlet: string; expires: string; total: string; address: Address | null
  lines: (Item & {name: string; price: string; subtotal: string})[]}
type Order = {id: string; state: 'pending'|'expired'|'cancelled'; quote: Quote; expires: string}
const params = new URLSearchParams(location.search)
const outlet = params.get('outlet') || 'hq'
const locale = params.get('locale') || 'en'
const t = (en:string,si:string,ta:string) => locale==='si'?si:locale==='ta'?ta:en
const query = '?' + new URLSearchParams({outlet})
const storage = 'bimketha.guest.cart.' + outlet
const empty: Cart = {version:0,items:[]}
const matches = (a:Ref,b:Ref) => a.slug===b.slug && a.sku===b.sku
const url = (row:Ref) => '?' + new URLSearchParams({outlet,locale,product:row.slug,sku:row.sku})

export function useShopping(user:string|undefined,refresh:()=>void) {
  const [bag,setBag] = useState<Cart>(empty)
  const [saved,setSaved] = useState<Ref[]>([])
  const [addresses,setAddresses] = useState<Address[]>([])
  const [orders,setOrders] = useState<Order[]>([])
  const [address,select] = useState('')
  const [quote,setQuote] = useState<(Quote & {key:string})>()
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(true)
  const [revision,reload] = useState(0)
  const [ready,setReady] = useState(false)
  useEffect(()=>{
    let active=true
    setBusy(true)
    setReady(false)
    setBag(empty)
    setOrders([])
    setSaved([])
    setAddresses([])
    setQuote(undefined)
    select('')
    setError('')
    async function load(){
      const guest = JSON.parse(sessionStorage.getItem(storage)||'null') as {items:Item[];key:string}|null
      if (!user) {
        if (guest) setBag({version:0,items:guest.items})
        return
      }
      const cart = guest?.items.length
        ? await request<Cart>('cart/merge',{outlet,key:guest.key,items:guest.items})
        : await request<Cart>('cart'+query)
      if (!active) return
      if (guest) sessionStorage.removeItem(storage)
      const [stars,book,history] = await Promise.all([request<Ref[]>('saved'+query),request<Address[]>('addresses'),request<Order[]>('orders')])
      if (active) {
        setBag(cart)
        setSaved(stars)
        setAddresses(book)
        setOrders(history)
      }
    }
    if (user!==undefined) load().then(()=>{if(active) setReady(true)})
      .catch(()=>{if(active) setError(t('Cannot load your bag.','බෑගය විවෘත කළ නොහැක.','பையைத் திறக்க முடியவில்லை.'))})
      .finally(()=>{if(active) setBusy(false)})
    return ()=>{active=false}
  },[user,revision])
  async function run(operation:()=>Promise<void>){
    if (busy || !ready) return
    setBusy(true)
    setError('')
    try { await operation() }
    catch(e){
      const status=(e as {status?:number}).status
      if(status===409 || status===404) setQuote(undefined)
      setError(status===409 ? t('Stock, prices or your bag changed. Refresh and review.','මිල හෝ තොග වෙනස් වී ඇත. නැවත බලන්න.','விலை அல்லது இருப்பு மாறிவிட்டது. மீண்டும் பார்க்கவும்.')
        : t('Request failed. Check your order history before retrying.','නැවත උත්සාහයට පෙර ඇණවුම් බලන්න.','மீண்டும் முயலும் முன் ஆர்டர்களைப் பார்க்கவும்.'))
    } finally {setBusy(false)}
  }
  function update(row:Ref,units:number){
    return run(async()=>{
      const line={slug:row.slug,sku:row.sku,units}
      if(user) setBag(await request<Cart>('cart/line',{...line,outlet,version:bag.version}))
      else {
        const items=bag.items.filter(x=>!matches(x,row))
        if (units) items.push(line)
        if (items.length>50 || units>999) throw Error()
        sessionStorage.setItem(storage,JSON.stringify({key:crypto.randomUUID(),items}))
        setBag({version:0,items})
      }
      setQuote(undefined)
    })
  }
  function toggle(row:Ref) {
    return run(async()=>setSaved(await request<Ref[]>('saved',{outlet,slug:row.slug,sku:row.sku,saved:!saved.some(x=>matches(x,row))})))
  }
  return {bag,user,saved,addresses,orders,address,quote,busy,ready,error,run,update,toggle,
    count:(row:Ref)=>bag.items.find(x=>matches(x,row))?.units||0,
    starred:(row:Ref)=>saved.some(x=>matches(x,row)),
    retry:()=>{reload(n=>n+1); refresh()},
    choose:(id:string)=>{select(id);setQuote(undefined)},
    removeAddress:(entry:Address)=>run(async()=>{
      await request('addresses/'+entry.id+'?version='+entry.version,undefined,undefined,'DELETE')
      setAddresses(addresses.filter(a=>a.id!==entry.id))
      select('')
      setQuote(undefined)
    }),
    editAddress:(entry:Address,values:FormData)=>run(async()=>{
      const next=await request<Address>('addresses/'+entry.id,{...Object.fromEntries(values),version:entry.version},undefined,'PATCH')
      setAddresses(addresses.map(a=>a.id===entry.id ? next : a))
      setQuote(undefined)
    }),
    addAddress:(values:FormData)=>run(async()=>{
      const next=await request<Address>('addresses',{...Object.fromEntries(values),key:crypto.randomUUID()})
      setAddresses([...addresses,next])
      select(next.id)
      setQuote(undefined)
    }),
    review:()=>run(async()=>{
      const result=await request<Quote>('quotes',{outlet,locale,address_id:address||null,version:bag.version,key:crypto.randomUUID()})
      setQuote({...result,key:crypto.randomUUID()})
    }),
    submit:()=>run(async()=>{
      if (!quote) return
      const order=await request<Order>('orders',{quote_id:quote.id,key:quote.key})
      setOrders([order,...orders.filter(o=>o.id!==order.id)])
      setBag({version:bag.version+1,items:[]})
      setQuote(undefined)
      refresh()
    }),
    cancel:(id:string,reason:string)=>run(async()=>{
      const result=await request<Order>('orders/'+id+'/cancel',{key:crypto.randomUUID(),reason})
      setOrders(orders.map(o=>o.id===id?result:o))
      refresh()
    })}
}

export type Shopping = ReturnType<typeof useShopping>

function AddressFields({entry}:{entry?:Address}) {
  return <>
            <input defaultValue={entry?.recipient} name="recipient" required maxLength={80} placeholder={t('Recipient','ලබන්නා','பெறுநர்')}/>
            <input defaultValue={entry?.phone} type="tel" name="phone" pattern="[+]?\d{9,15}" required placeholder={t('Phone','දුරකථනය','தொலைபேசி')}/>
            <input defaultValue={entry?.address} name="address" required minLength={5} maxLength={320} placeholder={t('Address','ලිපිනය','முகவரி')}/>
  </>
}

function Summary({quote}:{quote:Quote}){
  return <div>
    {quote.lines.map(x=><p key={x.slug+':'+x.sku}>{x.name} · {x.sku} · {x.units} × {x.price} = LKR {x.subtotal}</p>)}
    <p>{quote.address ? quote.address.recipient+' · '+quote.address.address : t('Collection','ලබා ගැනීම','நேரில் பெறுதல்')} · {quote.outlet}</p>
    <strong>{t('Subtotal','එකතුව','கூட்டுத்தொகை')} · LKR {quote.total}</strong>
  </div>
}

export function CustomerBag({shop:s}:{shop:Shopping}){
  const selected=s.addresses.find(a=>a.id===s.address)
  return <div className="customerBag">
    {s.error && <p role="alert">{s.error} <button onClick={s.retry}>{t('Refresh','නැවත බලන්න','புதுப்பி')}</button></p>}
    <details>
      <summary>{t('Bag','බෑගය','பை')} · {s.bag.items.reduce((n,x)=>n+x.units,0)}</summary>
      {s.bag.items.map(x=><div className="bagLine" key={x.slug+':'+x.sku}>
        <a href={url(x)}>{x.slug} · {x.sku}</a>
        <button disabled={s.busy} onClick={()=>s.update(x,x.units-1)}>−</button>
        {x.units}
        <button disabled={s.busy||x.units>=999} onClick={()=>s.update(x,x.units+1)}>+</button>
        <button disabled={s.busy} onClick={()=>s.update(x,0)}>{t('Remove','ඉවත් කරන්න','நீக்கு')}</button>
      </div>)}
      {!s.user ? <p>{t('Sign in to check out.','ඇණවුම සඳහා පිවිසෙන්න.','ஆர்டர் செய்ய உள்நுழைக.')}</p> :
        <>
        <select aria-label={t('Delivery address','ලිපිනය','முகவரி')} value={s.address} onChange={e=>s.choose(e.target.value)}>
          <option value="">{t('Collection','ලබා ගැනීම','நேரில் பெறுதல்')}</option>
          {s.addresses.map(a=><option key={a.id} value={a.id}>{a.recipient} · {a.address}</option>)}
        </select>
        {selected && <details key={selected.id+selected.version}>
          <summary>{t('Manage address','ලිපිනය වෙනස් කරන්න','முகவரியை மாற்று')}</summary>
          <form onSubmit={e=>{e.preventDefault();s.editAddress(selected,new FormData(e.currentTarget))}}>
            <AddressFields entry={selected}/>
            <button disabled={s.busy}>{t('Update','යාවත්කාලීන කරන්න','புதுப்பி')}</button>
            <button type="button" disabled={s.busy} onClick={()=>s.removeAddress(selected)}>{t('Remove address','ලිපිනය ඉවත් කරන්න','முகவரியை நீக்கு')}</button>
          </form>
        </details>}
        <details>
          <summary>{t('New address','නව ලිපිනය','புதிய முகவரி')}</summary>
          <form onSubmit={e=>{e.preventDefault();s.addAddress(new FormData(e.currentTarget))}}>
            <AddressFields/>
            <button disabled={s.busy}>{t('Save address','ලිපිනය සුරකින්න','முகவரியைச் சேமி')}</button>
          </form>
        </details>
        {s.bag.items.length>0 && <button disabled={s.busy} onClick={s.review}>{t('Review order','ඇණවුම බලන්න','ஆர்டரைப் பார்க்கவும்')}</button>}
        {s.quote && <>
          <Summary quote={s.quote}/>
          <p>{t('Quote expires','මිල වලංගු වන්නේ','விலை காலாவதி')} · {new Date(s.quote.expires).toLocaleString()}</p>
          <p>{t('Test only. No payment, tax or delivery fee.','පරීක්ෂණයක් පමණි. ගෙවීම්, බදු හෝ බෙදාහැරීමේ ගාස්තු නැත.','சோதனை மட்டும். கட்டணம், வரி, விநியோகக் கட்டணம் இல்லை.')}</p>
          <button disabled={s.busy} onClick={s.submit}>{t('Place test order','පරීක්ෂණ ඇණවුම යවන්න','சோதனை ஆர்டர் செய்')}</button>
        </>}
        </>}
    </details>
    {s.user && <>
      <details><summary>{t('Saved items','සුරැකි අයිතම','சேமித்தவை')} · {s.saved.length}</summary>
        {s.saved.map(x=><div key={x.slug+':'+x.sku}><a href={url(x)}>{x.slug} · {x.sku}</a> <button disabled={s.busy} onClick={()=>s.toggle(x)}>{t('Remove','ඉවත් කරන්න','நீக்கு')}</button></div>)}
      </details>
      <details open={s.orders.length>0}><summary>{t('Orders','ඇණවුම්','ஆர்டர்கள்')} · {s.orders.length}</summary>
        {s.orders.map(o=>{
          const state=o.state==='pending' && Date.parse(o.expires)<=Date.now()?'expired':o.state
          return <div key={o.id} className="orderLine">
            <p>{o.id} · <strong>{state==='pending'?t('pending','අපේක්ෂිත','நிலுவை'):state==='expired'?t('expired','කල් ඉකුත් වී ඇත','காலாவதி'):t('cancelled','අවලංගුයි','ரத்து செய்யப்பட்டது')}</strong></p>
            <Summary quote={o.quote}/>
            {state==='pending' && <>
              <p>{t('Reserved until','වෙන් කර ඇත','ஒதுக்கீடு முடியும் நேரம்')} {new Date(o.expires).toLocaleString()}</p>
              <form onSubmit={e=>{e.preventDefault();s.cancel(o.id,String(new FormData(e.currentTarget).get('reason')) )}}>
                <input name="reason" required maxLength={80} placeholder={t('Cancellation reason','අවලංගු කිරීමට හේතුව','ரத்து செய்யும் காரணம்')}/>
                <button disabled={s.busy}>{t('Cancel order','ඇණවුම අවලංගු කරන්න','ஆர்டரை ரத்து செய்')}</button>
              </form>
            </>}
          </div>
        })}
      </details>
    </>}
  </div>
}
