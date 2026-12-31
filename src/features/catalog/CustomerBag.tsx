import {PickupPass,type Pickup} from '../delivery/PickupPass'
import {TaxLine,type Breakdown} from './TaxLine'
import {StoreCredit} from './StoreCredit'
import {Policies} from './StoreInformation'
import type {Content} from './landing'
import {OrderActivity} from '../orders/OrderCenter'
import {designs,initialGift,selections,currentQuote,type Gift,type Options} from '../orders/checkoutOptions'
import { useEffect, useState, useRef } from 'react'
import { request } from './published'

type Ref = {slug: string; sku: string}
type Item = Ref & {units: number}
type Cart = {version: number; items: Item[]}
type Address = {id: string; version: number; recipient: string; phone: string; address: string}
type Quote = {version:number;options?:Options;coupon?:string;saving?:string;id: string; outlet: string; expires: string; total: string; address: Address | null
  lines: (Item & {name: string; price: string; subtotal: string;breakdown?:Breakdown})[]}
type Site = {outlet:string;name:string;location?:string}
type Zones={configured:boolean;choices:{tariff?:import('../delivery/DeliveryPolicy').Tariff|null;name:string;code:string;rate:string}[]}
type Delivery = {pickup?:Pickup|null;order_id:string; version:number; stage:string; desk:string|null; site:Site|null; tracking:string|null; events:{stage:string;at:string}[]}
type Payment = {adjustments:{tax_credit?:string;id:string;amount:string;line:number;units:number}[];id:string; order_id:string; method:string; state:string; refund:null|{state:string;tax_credit?:string}}
type Order = {id: string; state: 'cod'|'pending'|'expired'|'cancelled'|'paid'|'refunded'; quote: Quote; expires: string}
const params = new URLSearchParams(location.search)
const designer=import.meta.env.MODE==='api'&&params.get('discover')==='designer'&&!params.has('product')&&!params.has('account')
const outlet = params.get('outlet') || 'hq'
const locale = params.get('locale') || 'en'
const t = (en:string,si:string,ta:string) => locale==='si'?si:locale==='ta'?ta:en
const query = '?' + new URLSearchParams({outlet})
const storage = 'bimketha.guest.cart.' + outlet
const empty: Cart = {version:0,items:[]}
const matches = (a:Ref,b:Ref) => a.slug===b.slug && a.sku===b.sku
const referral=Object.fromEntries(['ref','assist'].flatMap(k=>params.get(k)?[[k,params.get(k)!]]:[]))
const url = (row:Ref) => '?' + new URLSearchParams({outlet,locale,...referral,product:row.slug,sku:row.sku})

export function useShopping(user:string|undefined,refresh:()=>void) {
  const [bag,setBag] = useState<Cart>(empty)
  const [saved,setSaved] = useState<Ref[]>([])
  const [addresses,setAddresses] = useState<Address[]>([])
  const [deliveries,setDeliveries] = useState<Delivery[]>([])
  const [localPickup,setLocalPickup]=useState(true)
  const [sites,setSites] = useState<Site[]>([])
  const [payments,setPayments] = useState<Payment[]>([])
  const [orders,setOrders] = useState<Order[]>([])
  const [address,select] = useState('')
  const [gift,setGift]=useState<Gift>()
  const inFlight=useRef(false)
  const [coupon,setCoupon]=useState('')
  const [quote,setQuote] = useState<(Quote & {key:string})>()
  useEffect(()=>{
    if(!quote)return
    const expire=()=>{
      if(!currentQuote(quote,bag.version)){
        setQuote(undefined)
        setError('Quote expired or the bag changed. Review your order again.')
      }
    }
    const timer=setTimeout(expire,Math.max(0,Date.parse(quote.expires)-Date.now()+50))
    document.addEventListener('visibilitychange',expire)
    return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',expire)}
  },[quote,bag.version])
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(true)
  const [revision,reload] = useState(0)
  const [ready,setReady] = useState(false)
  const [cod,setCod]=useState(false)
  const [slot,setSlot]=useState('')
  const [zone,pickZone]=useState('')
  const [zones,setZones]=useState<Zones>()
  const destination=addresses.find(a=>a.id===address)
  useEffect(()=>{
    if(!destination)return
    const controller=new AbortController()
    request<Zones>('delivery-zones'+query+'&address_id='+destination.id,undefined,controller.signal)
      .then(v=>{if(!controller.signal.aborted)setZones(v)})
      .catch(()=>{if(!controller.signal.aborted)setError('Refresh to check available delivery zones.')})
    return ()=>controller.abort()
  },[destination])
  function resetRoute(){
    setZones(undefined)
    setCod(false);setSlot('');pickZone('')
    setQuote(undefined)
  }
  useEffect(()=>{
    let active=true
    setBusy(true)
    setReady(false)
    setBag(empty)
    setOrders([])
    setPayments([])
    setDeliveries([])
    setSites([])
    resetRoute()
    setSaved([])
    setAddresses([])
    setGift(designer?initialGift:undefined)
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
      const [stars,book,history,transactions,routes,locations,localAvailable] = await Promise.all([request<Ref[]>('saved'+query),request<Address[]>('addresses'),request<Order[]>('orders'),request<Payment[]>('payments'),request<Delivery[]>('deliveries'),request<Site[]>('collection-sites'+query),request<boolean>('local-pickup'+query)])
      if (active) {
        const giftId=params.get('gift')
        if(giftId&&cart.items.length){
          type Source={id:string;kind:string;state:string;details:{recipient:string;message:string;cart_version:number}}
          const mine=await request<Source[]>('outlets/'+encodeURIComponent(outlet)+'/engagement/mine')
          if(!active)return
          const source=mine.find(r=>r.kind==='gift'&&r.state==='collected'&&r.id===giftId&&r.details.cart_version===cart.version)
          if(source)setGift({...initialGift,recipient:source.details.recipient,message:source.details.message})
          else setError('This gift has changed. Check the bag before adding gift details.')
        }
        setBag(cart)
        setSaved(stars)
        setAddresses(book)
        setOrders(history)
        setPayments(transactions)
        setDeliveries(routes)
        setSites(locations)
        setLocalPickup(localAvailable)
      }
    }
    if (user!==undefined) load().then(()=>{if(active) setReady(true)})
      .catch(()=>{if(active) setError(t('Cannot load your bag.','බෑගය විවෘත කළ නොහැක.','பையைத் திறக்க முடியவில்லை.'))})
      .finally(()=>{if(active) setBusy(false)})
    return ()=>{active=false}
  },[user,revision])
  async function run(operation:()=>Promise<void>){
    if (busy || !ready || inFlight.current) return
    inFlight.current=true
    setBusy(true)
    setError('')
    try { await operation() }
    catch(e){
      const status=(e as {status?:number}).status
      if(status===409 || status===404 || status===403) setQuote(undefined)
      setError(coupon && (status===409 || status===403) ? t('Check coupon eligibility and prices, or remove the code.','කූපනය සහ මිල පරීක්ෂා කරන්න හෝ කේතය ඉවත් කරන්න.','கூப்பன் மற்றும் விலையைச் சரிபார்க்கவும் அல்லது குறியீட்டை அகற்றவும்.') : status===409 ? t('Stock, prices or your bag changed. Refresh and review.','මිල හෝ තොග වෙනස් වී ඇත. නැවත බලන්න.','விலை அல்லது இருப்பு மாறிவிட்டது. மீண்டும் பார்க்கவும்.')
        : t('Request failed. Check your order history before retrying.','නැවත උත්සාහයට පෙර ඇණවුම් බලන්න.','மீண்டும் முயலும் முன் ஆர்டர்களைப் பார்க்கவும்.'))
    } finally {inFlight.current=false;setBusy(false)}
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
  const site=sites.find(item=>'site:'+item.outlet===address)
  return {localPickup,cod,slot,changeCod:(v:boolean)=>{setCod(v);setQuote(undefined)},changeSlot:(v:string)=>{setSlot(v);setQuote(undefined)},
    zone,zones,chooseZone:(code:string)=>{setCod(false);setSlot('');pickZone(code);setQuote(undefined)},gift,design:(value?:Gift)=>{setQuote(undefined);setGift(value)},coupon,changeCoupon:(value:string)=>{setCoupon(value);setQuote(undefined)},bag,user,saved,addresses,orders,payments,deliveries,sites,site,address,quote,busy,ready,error,run,update,toggle,
    count:(row:Ref)=>bag.items.find(x=>matches(x,row))?.units||0,
    starred:(row:Ref)=>saved.some(x=>matches(x,row)),
    retry:()=>{reload(n=>n+1); refresh()},
    choose:(id:string)=>{select(id);resetRoute()},
    removeAddress:(entry:Address)=>run(async()=>{
      await request('addresses/'+entry.id+'?version='+entry.version,undefined,undefined,'DELETE')
      setAddresses(addresses.filter(a=>a.id!==entry.id))
      select('')
      setQuote(undefined)
    }),
    editAddress:(entry:Address,values:FormData)=>run(async()=>{
      const next=await request<Address>('addresses/'+entry.id,{...Object.fromEntries(values),version:entry.version},undefined,'PATCH')
      resetRoute()
      setAddresses(addresses.map(a=>a.id===entry.id ? next : a))
      setQuote(undefined)
    }),
    addAddress:(values:FormData)=>run(async()=>{
      const next=await request<Address>('addresses',{...Object.fromEntries(values),key:crypto.randomUUID()})
      setAddresses([...addresses,next])
      resetRoute()
      select(next.id)
      setQuote(undefined)
    }),
    review:()=>run(async()=>{
      const result=await request<Quote>('quotes',{selected:{...selections(params,site?.outlet,gift),cod:!!destination&&cod,slot:destination&&slot?slot:null,zone:destination?zone||null:null},coupon:coupon.trim()||null,outlet,locale,address_id:site?null:address||null,version:bag.version,key:crypto.randomUUID()})
      setQuote({...result,key:crypto.randomUUID()})
    }),
    submit:()=>run(async()=>{
      if (!quote || !currentQuote(quote,bag.version)){setQuote(undefined);setError('Review the current bag before placing the order.');return}
      const order=await request<Order>('orders',{quote_id:quote.id,key:quote.key})
      setOrders([order,...orders.filter(o=>o.id!==order.id)])
      if(site) setDeliveries([{order_id:order.id,site,desk:site.outlet,version:0,stage:'queued',tracking:null,events:[]},...deliveries.filter(d=>d.order_id!==order.id)])
      setBag({version:bag.version+1,items:[]})
      setCoupon('')
      setGift(designer?initialGift:undefined)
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

function Summary({quote,site}:{quote:Quote;site?:Site|null}){
  const opts=quote.options
  const terms=opts?.delivery_terms
  const gift=opts?.selected.gift
  return <div>
    {quote.lines.map(x=><p key={x.slug+':'+x.sku}>{x.name} · {x.sku} · {x.units} × {x.price} = LKR {x.subtotal}<TaxLine part={x.breakdown}/></p>)}
    <p>{quote.address ? quote.address.recipient+' · '+quote.address.address : t('Collection','ලබා ගැනීම','நேரில் பெறுதல்')} · {opts?.site_name || site?.name || quote.outlet}</p>
    {gift&&<div className="giftSummary">
      <p>{gift.quantity} × {gift.kind} · {gift.box} · {gift.ribbon} · {gift.card} · LKR {opts?.packaging}</p>
      <p>{gift.recipient} · {gift.surprise?'Anonymous · ':''}{gift.message}</p>
    </div>}
    {opts?.partner_name&&<p>Referral · {opts.partner_name}</p>}
    {opts?.zone_name&&<p>Delivery · {opts.zone_name} · LKR {Number(opts.delivery_fee).toFixed(2)}</p>}
    {terms&&<div>
      <p>{terms.grams} g · Shipping LKR {Number(terms.shipping).toFixed(2)} {opts?.selected.cod&&<>· COD fee LKR {Number(terms.cod_fee).toFixed(2)}</>}</p>
      <p>{terms.earliest}–{terms.latest} working days · {opts?.selected.slot} · Up to {terms.attempts} attempts</p>
      <p>Returns within {terms.return_days} days. Report damage preferably within {terms.damage_hours} hours. {terms.evidence&&'Evidence reference required.'}</p>
      <p>{terms.wording}</p>
    </div>}
    {quote.coupon && <p>{quote.coupon} · − LKR {quote.saving}</p>}
    <strong>{quote.lines[0]?.breakdown?'Total':t('Subtotal','එකතුව','கூட்டுத்தொகை')} · LKR {quote.total}</strong>
  </div>
}

function GiftSetup({shop:s}:{shop:Shopping}){
  const g=s.gift
  const count=s.bag.items.reduce((n,i)=>n+i.units,0)
  return <fieldset disabled={s.busy} className="giftSetup">
    <legend>{designer?<>Gift box builder</>:<label><input type="checkbox" checked={!!g} disabled={s.busy} onChange={e=>s.design(e.target.checked?initialGift:undefined)}/> Send as a gift</label>}</legend>
    {g&&<>
      <label>Gift style<select value={g.kind} onChange={e=>s.design({...g,kind:e.target.value as Gift['kind']})}>
        <option value="giftpack">Gift pack</option><option value="hamper">Hamper</option>
      </select></label>
      <label>Packages<input type="number" min="1" max={Math.min(999,count)} value={g.quantity||''} onChange={e=>s.design({...g,quantity:Number(e.target.value)})}/></label>
      {(['box','ribbon','card'] as const).map(k=><label key={k}>Gift {k}<select value={g[k]} onChange={e=>s.design({...g,[k]:e.target.value})}>
        {designs[k].map(v=><option key={v}>{v}</option>)}
      </select></label>)}
      <label>Gift recipient<input value={g.recipient} maxLength={80} onChange={e=>s.design({...g,recipient:e.target.value})}/></label>
      <label>Gift message<input value={g.message} maxLength={4000} onChange={e=>s.design({...g,message:e.target.value})}/></label>
      <label><input type="checkbox" checked={g.surprise} onChange={e=>s.design({...g,surprise:e.target.checked})}/>Hide sender on card</label>
      <small>Split the items already in your bag across up to {Math.min(999,count)} packages. Review for the sandbox price.</small>
    </>}
  </fieldset>
}

export function CustomerBag({shop:s,pages=[]}:{shop:Shopping;pages?:Content['details'][]}){
  const tariff=s.zones?.choices.find(z=>z.code===s.zone)?.tariff
  const selected=s.addresses.find(a=>a.id===s.address)
  return <div className="customerBag">
    {s.error && <p role="alert">{s.error} <button onClick={s.retry}>{t('Refresh','නැවත බලන්න','புதுப்பி')}</button></p>}
    <details id="my-bag" open={designer||params.has('gift')||undefined}>
      <summary>{t('Bag','බෑගය','பை')} · {s.bag.items.reduce((n,x)=>n+x.units,0)}</summary>
      {s.bag.items.map(x=><div className="bagLine" key={x.slug+':'+x.sku}>
        <a href={url(x)}>{x.slug} · {x.sku}</a>
        <button disabled={s.busy} onClick={()=>s.update(x,x.units-1)}>−</button>
        {x.units}
        <button disabled={s.busy||x.units>=999} onClick={()=>s.update(x,x.units+1)}>+</button>
        <button disabled={s.busy} onClick={()=>s.update(x,0)}>{t('Remove','ඉවත් කරන්න','நீக்கு')}</button>
      </div>)}
      <Policies pages={pages} outlet={outlet}/>
      {!s.user ? <p>{t('Sign in to check out.','ඇණවුම සඳහා පිවිසෙන්න.','ஆர்டர் செய்ய உள்நுழைக.')}</p> :
        <>
        <select disabled={s.busy} aria-label={t('Delivery address','ලිපිනය','முகவரி')} value={s.address} onChange={e=>s.choose(e.target.value)}>
          <option disabled={!s.localPickup} value="">{!s.localPickup?'Local pickup unavailable':t('Collection','ලබා ගැනීම','நேரில் பெறுதல்')}</option>
          {s.addresses.map(a=><option key={a.id} value={a.id}>{a.recipient} · {a.address}</option>)}
          {s.sites.map(site=><option key={site.outlet} value={'site:'+site.outlet}>{t('Collect at','ලබා ගන්න','பெறுமிடம்')} · {site.name} {site.location}</option>)}
        </select>
        {selected&&s.zones?.configured&&<label>Delivery zone<select value={s.zone} onChange={e=>s.chooseZone(e.target.value)} disabled={s.busy}>
          <option value="">{s.zones.choices.length?'Choose a delivery zone':'No service available for this address'}</option>
          {s.zones.choices.map(z=><option key={z.code} value={z.code}>{z.name} · LKR {z.rate}</option>)}
        </select></label>}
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
        {s.bag.items.length>0&&<GiftSetup shop={s}/>}
        {s.bag.items.length>0 && <label>{t('Coupon','කූපනය','கூப்பன்')}<input value={s.coupon} maxLength={64} disabled={s.busy} onChange={e=>s.changeCoupon(e.target.value)}/></label>}
        {selected&&tariff&&<fieldset disabled={s.busy}>
          <legend>Delivery preferences</legend>
          <p>LKR {tariff.first} first kg · LKR {tariff.extra} per extra started kg · {tariff.earliest}–{tariff.latest} working days</p>
          {tariff.slots.length>0&&<label>Delivery time<select value={s.slot} onChange={e=>s.changeSlot(e.target.value)}><option value="">Choose a time</option>{tariff.slots.map(v=><option key={v}>{v}</option>)}</select></label>}
          {tariff.cod&&<label><input type="checkbox" checked={s.cod} onChange={e=>s.changeCod(e.target.checked)}/>Cash on delivery</label>}
        </fieldset>}
        {s.bag.items.length>0 && <button disabled={s.busy||(!s.address&&!s.localPickup)||!!selected&&!!tariff?.slots.length&&!s.slot||!!selected&&(!s.zones||s.zones.configured&&!s.zone)||!!s.gift&&(!s.gift.recipient.trim()||!Number.isInteger(s.gift.quantity)||s.gift.quantity<1||s.gift.quantity>Math.min(999,s.bag.items.reduce((n,i)=>n+i.units,0)))} onClick={s.review}>{t('Review order','ඇණවුම බලන්න','ஆர்டரைப் பார்க்கவும்')}</button>}
        {s.quote && <>
          <p>Bag v{s.quote.version} · Stock at review {s.quote.lines.map((line,i)=>line.sku+' × '+s.quote?.options?.availability[i]).join(', ')}</p>
          <Summary quote={s.quote} site={s.site}/>
          <p>{t('Quote expires','මිල වලංගු වන්නේ','விலை காலாவதி')} · {new Date(s.quote.expires).toLocaleString()}</p>
          <p>{t('Test only. No real payment.','පරීක්ෂණයක් පමණි. සැබෑ ගෙවීමක් නැත.','சோதனை மட்டும். உண்மையான கட்டணம் இல்லை.')}</p>
          <button disabled={s.busy} onClick={s.submit}>{t('Place test order','පරීක්ෂණ ඇණවුම යවන්න','சோதனை ஆர்டர் செய்')}</button>
        </>}
        </>}
    </details>
    {s.user && <>
      <details id="my-stars"><summary>{t('Saved items','සුරැකි අයිතම','சேமித்தவை')} · {s.saved.length}</summary>
        {s.saved.map(x=><div key={x.slug+':'+x.sku}><a href={url(x)}>{x.slug} · {x.sku}</a> <button disabled={s.busy} onClick={()=>s.toggle(x)}>{t('Remove','ඉවත් කරන්න','நீக்கு')}</button></div>)}
      </details>
      <StoreCredit key={s.user} member={s.user} outlet={outlet}/>
      <details id="my-orders" open={s.orders.length>0}><summary>{t('Orders','ඇණවුම්','ஆர்டர்கள்')} · {s.orders.length}</summary>
        {s.orders.map(o=>{
          const state=o.state==='pending' && Date.parse(o.expires)<=Date.now()?'expired':o.state
          const payment=s.payments.find(p=>p.order_id===o.id)
          return <div key={o.id} className="orderLine">
            <p>{o.id} · <strong>{state==='cod'?'Cash due on handover':state==='pending'?t('pending','අපේක්ෂිත','நிலுவை'):state==='expired'?t('expired','කල් ඉකුත් වී ඇත','காலாவதி'):state==='paid'?t('paid','ගෙවා ඇත','செலுத்தப்பட்டது'):state==='refunded'?t('refunded','මුදල් ආපසු ගෙවා ඇත','திருப்பிச் செலுத்தப்பட்டது'):t('cancelled','අවලංගුයි','ரத்து செய்யப்பட்டது')}</strong></p>
            <Summary quote={o.quote} site={s.deliveries.find(d=>d.order_id===o.id)?.site}/>
            <OrderActivity key={o.id+state} id={o.id}/>
            <TestPayment quote={o.quote} shop={s} order={o.id} state={state} payment={payment}/>
            {state==='pending' && <>
              <p>{t('Reserved until','වෙන් කර ඇත','ஒதுக்கீடு முடியும் நேரம்')} {new Date(o.expires).toLocaleString()}</p>
              {o.quote.options?.delivery_terms?.cancellations!==false&&<form onSubmit={e=>{e.preventDefault();s.cancel(o.id,String(new FormData(e.currentTarget).get('reason')) )}}>
                <input name="reason" required maxLength={80} placeholder={t('Cancellation reason','අවලංගු කිරීමට හේතුව','ரத்து செய்யும் காரணம்')}/>
                <button disabled={s.busy}>{t('Cancel order','ඇණවුම අවලංගු කරන්න','ஆர்டரை ரத்து செய்')}</button>
              </form>}
            </>}
          </div>
        })}
      </details>
    </>}
  </div>
}

function TestPayment({shop,order,state,payment,quote}:{quote:Quote;shop:Shopping;order:string;state:string;payment:Payment|undefined}) {
  const [invoice,show] = useState<{id:string;snapshot:Quote}>()
  const [line,choose]=useState('')
  const path='payments/'+payment?.id
  const delivery=shop.deliveries.find(d=>d.order_id===order)
  if(state==='cod')return delivery?<DeliveryStatus shop={shop} delivery={delivery} terms={quote.options?.delivery_terms}/>:<button onClick={shop.retry}>Refresh status</button>
  if(state==='pending'){
    if(payment?.state==='late') return <p>{t('Payment under review','ගෙවීම පරීක්ෂා කෙරේ','கட்டணம் பரிசீலனையில் உள்ளது')}</p>
    const active=payment && ['approved','pending'].includes(payment.state)
    if(active && payment.method!=='sandbox') return <p>{t('Awaiting review','පරීක්ෂාව සඳහා යොමු කර ඇත','பரிசீலனைக்காக காத்திருக்கிறது')} · {payment.method} <button disabled={shop.busy} onClick={shop.retry}>Refresh payment</button></p>
    const simulate=(result:string)=>shop.run(async()=>{
      const intent=active?payment:await request<Payment>('payments',{order_id:order,key:crypto.randomUUID(),method:'sandbox'})
      await request('payments/'+intent.id+'/'+result,{})
      shop.retry()
    })
    const submit=(method:string,fields:object={})=>shop.run(async()=>{
      await request('payments',{order_id:order,key:crypto.randomUUID(),method,...fields})
      shop.retry()
    })
    if(quote.options?.delivery_terms&&quote.options.selected.cod)return <button disabled={shop.busy} onClick={()=>submit('cod')}>Cash on handover</button>
    return <>
      {payment && ['failed','rejected'].includes(payment.state)&&<p>Payment {payment.state}. Try again with a new reference or another method.</p>}
      <button disabled={shop.busy} onClick={()=>simulate('simulate')}>{t('Simulate payment','පරීක්ෂණ ගෙවීම කරන්න','சோதனைக் கட்டணம் செலுத்து')}</button>
      <button disabled={shop.busy} onClick={()=>simulate('decline')}>Simulate decline</button>
      {!active&&<>
        {!quote.options?.delivery_terms&&!delivery?.site&&!quote.options?.selected.collection_site&&<button disabled={shop.busy} onClick={()=>submit('cod')}>Cash on handover</button>}
        <button disabled={shop.busy} onClick={()=>submit('cash')}>Request cash review</button>
        <details><summary>Bank transfer · sandbox</summary>
          <form onSubmit={e=>{e.preventDefault();void submit('transfer',Object.fromEntries(new FormData(e.currentTarget)))}}>
            <label>Transfer reference<input name="reference" required pattern="[A-Z0-9][A-Z0-9\-]{3,63}" placeholder="TEST-1234"/></label>
            <label>Receipt total (LKR)<input name="receipt_total" type="number" required step=".01" min=".01" defaultValue={quote.total}/></label>
            <label>Slip evidence<input name="evidence" required minLength={4} maxLength={180} placeholder="Test slip number and date"/></label>
            <small>Use sample details only. Never enter bank credentials.</small>
            <button disabled={shop.busy}>Submit transfer</button>
          </form>
        </details>
      </>}
    </>
  }
  if(!payment || (state!=='paid' && state!=='refunded')) return null
  return <>
    <button disabled={shop.busy} onClick={()=>shop.run(async()=>{
      show(await request<{id:string;snapshot:Quote}>(path+'/invoice'))
    })}>{t('View test invoice','පරීක්ෂණ ඉන්වොයිසිය බලන්න','சோதனை விலைப்பட்டியல்')}</button>
    {invoice && <div><p>{t('Test invoice','පරීක්ෂණ ඉන්වොයිසිය','சோதனை விலைப்பட்டியல்')} · {invoice.id}</p><Summary quote={invoice.snapshot} site={delivery?.site}/></div>}
    {delivery && (state==='paid' || delivery.stage==='refunded') && <DeliveryStatus shop={shop} delivery={delivery} terms={quote.options?.delivery_terms}/>}
    {payment.refund?.state==="refunded"&&payment.refund.tax_credit&&<p>Tax credit · LKR {payment.refund.tax_credit}</p>}
    {payment.adjustments.map(a=><p key={a.id}>Credited · {quote.lines[a.line].sku} × {a.units} · LKR {a.amount}{a.tax_credit&&" · Tax credit "+a.tax_credit}</p>)}
    {state==='paid' && delivery?.stage==='queued' && (payment.refund && !['partial','rejected'].includes(payment.refund.state)
      ? <p>{t('Refund requested','මුදල් ආපසු ඉල්ලා ඇත','திருப்பித் தரக் கோரப்பட்டது')}</p>
      : <form onSubmit={e=>{
          e.preventDefault()
          const fields=new FormData(e.currentTarget)
          const reason=String(fields.get('reason'))
          void shop.run(async()=>{
            await request(path+'/refunds',{key:crypto.randomUUID(),reason,...(line===''?{}:{line:Number(line),units:Number(fields.get('units'))})})
            shop.retry()
          })
        }}>
        <label>Refund scope<select value={line} onChange={e=>choose(e.target.value)}>
          <option value="">Full remaining balance</option>
          {quote.lines.map((x,i)=><option key={i} value={i}>{x.sku} · {x.name}</option>)}
        </select></label>
        {line!==''&&<label>Refund units<input required type="number" name="units" min="1" max={quote.lines[Number(line)].units} defaultValue="1"/></label>}
        <input required maxLength={80} name="reason" placeholder={t('Refund reason','ආපසු ඉල්ලීමට හේතුව','திருப்பிக் கோருவதற்கான காரணம்')}/>
        <button disabled={shop.busy}>{line!==''?'Request partial refund':t('Request full refund','සම්පූර්ණ මුදල ආපසු ඉල්ලන්න','முழுத் தொகையையும் திரும்பக் கோரவும்')}</button>
      </form>)}
  </>
}

const stages:Record<string,string> = {
  queued:t('Awaiting picking','භාණ්ඩ සූදානම් කිරීමට නියමිතයි','தயாரிப்புக்காகக் காத்திருக்கிறது'),
  picked:t('Picked','භාණ්ඩ තෝරා ඇත','தேர்ந்தெடுக்கப்பட்டது'),
  packed:t('Packed','ඇසුරුම් කර ඇත','பொதியிடப்பட்டது'),
  pickup_transit:t('On the way to collection desk','ලබාගැනීමේ ස්ථානය වෙත යමින්','பெறுமிடத்திற்குச் செல்கிறது'),
  pickup_return:t('Returning to store','වෙළඳසැලට ආපසු යවමින්','கடைக்குத் திரும்புகிறது'),
  pickup_issue:t('Collection under review','පරීක්ෂා කරමින්','சரிபார்ப்பில் உள்ளது'),
  ready:t('Ready for collection','ලබා ගැනීමට සූදානම්','பெறத் தயார்'),
  dispatched:t('In transit','ප්‍රවාහනය වෙමින් පවතී','பயணத்தில்'),
  delivered:t('Handed over','භාර දී ඇත','ஒப்படைக்கப்பட்டது'),
  cancel_requested:'Cancellation requested',
  failed:t('Delivery failed','භාර දීම අසාර්ථකයි','விநியோகம் தோல்வி'),
  requested:t('Return requested','ආපසු භාර දීමට ඉල්ලා ඇත','திருப்பி அனுப்பக் கோரப்பட்டது'),
  authorized:t('Return authorized','ආපසු භාර දීමට අවසර ඇත','திருப்பி அனுப்ப அனுமதி'),
  held:t('Received for inspection','පරීක්ෂාවට ලැබී ඇත','ஆய்வுக்குப் பெறப்பட்டது'),
  inspected:t('Inspected','පරීක්ෂා කර ඇත','ஆய்வு முடிந்தது'),
  approved:t('Refund approved','ආපසු ගෙවීම අනුමතයි','பணம் திரும்ப வழங்க அனுமதி'),
  refunded:t('Refund complete','මුදල් ආපසු ගෙවා ඇත','பணம் திரும்ப வழங்கப்பட்டது'),
}

function DeliveryStatus({shop,delivery:d,terms}:{shop:Shopping;delivery:Delivery;terms?:Options['delivery_terms']}) {
  const cancel=terms?.cancellations&&['queued','picked','packed'].includes(d.stage)
  return <>
    <p>{d.tracking || t('Order status','ඇණවුමේ තත්ත්වය','ஆர்டர் நிலை')} · <strong>{stages[d.stage]}</strong></p>
    {d.pickup&&d.stage==="ready"&&<PickupPass key={d.order_id+d.version} pickup={d.pickup} order={d.order_id} version={d.version}/>}
    {d.events.length>0 && <details>
      <summary>{t('Track order','ඇණවුමේ ප්‍රගතිය','ஆர்டர் நிலை')}</summary>
      <ol>{d.events.map((e,i)=><li key={i}>{stages[e.stage]} · {new Date(e.at).toLocaleString()}</li>)}</ol>
    </details>}
    <button disabled={shop.busy} onClick={shop.retry}>{t('Refresh status','තත්ත්වය යාවත්කාලීන කරන්න','நிலையைப் புதுப்பி')}</button>
    {(cancel||d.stage==='delivered') && <form onSubmit={e=>{
      e.preventDefault()
      const fields=new FormData(e.currentTarget)
      void shop.run(async()=>{
        await request('orders/'+d.order_id+'/returns',{key:crypto.randomUUID(),version:d.version,reason:fields.get('reason'),kind:cancel?'cancel':fields.get('kind')||'standard',evidence:fields.get('evidence')||null})
        shop.retry()
      })
    }}>
      {terms&&!cancel&&<>
        <label>Return type<select name="kind"><option value="standard">Standard</option><option value="damage">Damaged</option><option value="wrong">Wrong item</option><option value="quality">Quality issue</option></select></label>
        <label>Evidence reference<input required={terms.evidence} name="evidence" maxLength={80}/></label>
      </>}
      <input required name="reason" maxLength={80} placeholder={cancel?'Cancellation reason':t('Return reason','ආපසු භාර දීමට හේතුව','திருப்பும் காரணம்')}/>
      <button disabled={shop.busy}>{cancel?'Request cancellation':t('Request return','ආපසු භාර දීමට ඉල්ලන්න','திருப்பி அனுப்பக் கோரவும்')}</button>
    </form>}
  </>
}
