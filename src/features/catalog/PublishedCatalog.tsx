import {Appearance, TeaFinder} from './StoreExtras'
import {AccountDashboard,rememberProduct} from '../account/AccountDashboard'
import {describe,route,type Content} from './landing'
import {imagePath} from './Asset'
import { Login } from '../identity/Login'
import {StoreInformation} from "./StoreInformation"
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { brandName, logo } from '../../shared/brand'
import { loadCatalog, request, type Product } from './published'
import { useShopping, CustomerBag, type Shopping } from './CustomerBag'
import { Shelf } from './Shelf'
import './published.css'

const params = new URLSearchParams(location.search)
const locale = params.get('locale') || 'en'
const outlet=params.get('outlet')||'hq'
const api=import.meta.env.MODE==='api'
const account=api&&params.has('account')
const detail = params.has('product')
const designer=api&&!detail&&params.get('discover')==='designer'
const guide=api&&!detail&&!designer&&params.get('guide')==='tea'
const catalogQuery=new URLSearchParams(params)
if(guide){
  catalogQuery.set('category','tea')
  catalogQuery.delete('offers')
  catalogQuery.delete('q')
}
const t = (en:string, si:string, ta:string) => locale === 'si' ? si : locale === 'ta' ? ta : en
document.documentElement.lang = locale

function link(changes: Record<string, string | null>) {
  const next = new URLSearchParams(params)
  for (const [key, value] of Object.entries(changes)) {
    if (value) next.set(key, value)
    else next.delete(key)
  }
  return '?' + next
}

function Card({item,shop}: {item: Product;shop:Shopping}) {
  const [index, choose] = useState(()=>Math.max(0,item.packs.findIndex(p=>p.sku===params.get("sku"))))
  const pack = item.packs[index] || item.packs[0]
  const row = {slug:item.slug, sku:pack.sku}
  const count = shop.count(row)
  const [zoomed,zoom]=useState(false)
  const viewer=useRef<HTMLDialogElement>(null)
  const photo=<img src={imagePath(item.media[0],outlet)} alt={item.name} />
  const title = <>{detail&&api?<><button className="photoZoom" aria-label={t('Enlarge photo','ඡායාරූපය විශාල කරන්න','படத்தைப் பெரிதாக்கவும்')} onClick={()=>viewer.current?.showModal()}>{photo}<span aria-hidden="true">＋</span></button>
    <dialog ref={viewer} onClose={()=>zoom(false)} className="photoViewer" aria-label={item.name}>
      <button onClick={()=>viewer.current?.close()}>{t('Close','වසන්න','மூடு')}</button>
      <button aria-pressed={zoomed} onClick={()=>zoom(!zoomed)}>2×</button>
      <div className="photoPan" tabIndex={0} data-zoom={zoomed}>{photo}</div>
    </dialog></>:photo}<small>{item.category.name}</small><h2>{item.name}</h2></>
  return <article>
    {detail ? title : <a href={link({product:item.slug,sku:pack.sku})}>{title}</a>}
    {detail && <p>{item.description}</p>}
    <select aria-label={item.name} value={pack.sku} onChange={e=>choose(e.target.selectedIndex)}>
      {item.packs.map(p=><option value={p.sku} key={p.sku}>{p.size} {p.unit}</option>)}
    </select>
    <p>{pack.promotion && <><del>LKR {pack.original}</del> · {pack.promotion} </>}<strong>LKR {pack.price}</strong></p>
    <p>{pack.available > 0
      ? t('Available', 'ලබා ගත හැකි ප්‍රමාණය', 'கிடைக்கும் அளவு') + ' · ' + pack.available
      : t('Out of stock','තොග අවසන්','இருப்பில் இல்லை')}</p>
    {shop.user && <button aria-pressed={shop.starred(row)} disabled={shop.busy} onClick={()=>shop.toggle(row)}>{shop.starred(row)?t('Saved','සුරකින ලදී','சேமிக்கப்பட்டது'):t('Save item','සුරකින්න','சேமி')}</button>}
    {(detail||designer||guide) && <>
      <button disabled={!shop.ready||shop.busy||count>=pack.available||count>=999} onClick={()=>shop.update(row,count+1)}>{designer?t('Add to gift','තෑග්ගට එක් කරන්න','பரிசில் சேர்'):t('Add to bag','බෑගයට එක් කරන්න','பையில் சேர்')}</button>
      {count>0 && <div role="status">{count} × LKR {pack.price} · <button disabled={shop.busy} onClick={()=>shop.update(row,0)}>{t('Remove','ඉවත් කරන්න','நீக்கு')}</button></div>}
    </>}
  </article>
}

type Trace = {
  code: string; origin?: string; product?:string; manufactured?:string; sku: string; size_g: number; expiry?: string
  blocked: boolean; recalled: boolean
}

function Passport() {
  const [lot, setLot] = useState<Trace>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const label = t('Batch code','කාණ්ඩ අංකය','தொகுதி எண்')
  return <details className="passport">
    <summary>{t('Check a batch','කාණ්ඩයක් පරීක්ෂා කරන්න','தொகுதியைச் சரிபார்க்கவும்')}</summary>
    <form onSubmit={async event=>{
      event.preventDefault()
      const code = String(new FormData(event.currentTarget).get('code')).trim()
      setLot(undefined)
      setError('')
      setBusy(true)
      try {
        setLot(await request<Trace>('passport/' + encodeURIComponent(code)))
      } catch (e) {
        setError((e as {status?:number}).status === 404
          ? t('Batch not found','කාණ්ඩය හමු නොවීය','தொகுதி கிடைக்கவில்லை')
          : t('Lookup unavailable','පරීක්ෂා කළ නොහැක','சரிபார்க்க முடியவில்லை'))
      } finally { setBusy(false) }
    }}>
      <input name="code" required pattern="[A-Za-z0-9_\-]{1,64}" aria-label={label} placeholder={label}
        readOnly={busy} onChange={()=>{ setError(''); setLot(undefined) }}/>
      <button disabled={busy}>{t('Check','පරීක්ෂා කරන්න','சரிபார்')}</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {lot && <div role="status">
      <strong>{lot.recalled ? t('Recalled','ආපසු කැඳවා ඇත','திரும்பப் பெறப்பட்டது')
        : lot.blocked ? t('Blocked','අත්හිටුවා ඇත','தடுக்கப்பட்டது')
        : t('Released','නිකුත් කර ඇත','விடுவிக்கப்பட்டது')}</strong>
      <p>{lot.code} · {lot.sku} · {lot.size_g} g</p>
      {lot.product&&<p>{t('Product','නිෂ්පාදනය','தயாரிப்பு')} · {lot.product}</p>}
      {lot.origin&&<p>{t('Origin','සම්භවය','தோற்றம்')} · {lot.origin}</p>}
      {lot.manufactured&&<p>{t('Manufactured','නිෂ්පාදිත දිනය','தயாரித்த தேதி')} · {lot.manufactured}</p>}
      {lot.expiry&&<p>{t('Expiry','කල් ඉකුත් වීම','காலாவதி')} · {lot.expiry}</p>}
    </div>}
  </details>
}

function Catalog() {
  const [information,setInformation]=useState<Content['details'][]>([])
  const [slot,content]=useState<Content>()
  const [feature,showFeature]=useState<{slug?:string;sku?:string}>({})
  const [partner,setPartner]=useState('')
  const [page,setPage] = useState<Awaited<ReturnType<typeof loadCatalog>>>()
  const [error,setError] = useState('')
  const [revision,change] = useState(0)
  const refresh = () => change(n=>n+1)
  const [user,identify] = useState<string>()
  const shop = useShopping(user,refresh)
  useEffect(()=>{
    const controller = new AbortController()
    let timer:number
    const onShow = () => { if (!document.hidden) refresh() }
    document.addEventListener('visibilitychange',onShow)
    window.addEventListener('pageshow',onShow)
    const code=params.get('ref')
    const store=code?request<{name:string;outlet:string}>('storefronts/'+encodeURIComponent(code),undefined,controller.signal):Promise.resolve(null)
    if(code)request<{slug?:string;sku?:string}>('storefronts/'+encodeURIComponent(code)+'/spotlight',undefined,controller.signal)
      .then(result=>{if(!controller.signal.aborted)showFeature(result)})
      .catch(()=>{if(!controller.signal.aborted)showFeature({})})
    const library=request<Content[]>('outlets/'+encodeURIComponent(outlet)+'/engagement/published?'+new URLSearchParams({locale}),undefined,controller.signal).catch(()=>[])
    Promise.all([loadCatalog(catalogQuery,controller.signal),store,library]).then(([data,agent,pages])=>{
      if(agent && agent.outlet!==(params.get('outlet')||'hq'))throw new Error()
      if(!controller.signal.aborted)setPartner(agent?.name||'')
      if(controller.signal.aborted) return
      if(detail&&data.items[0]&&data.items[0].slug!==params.get('product')){
        params.set('product',data.items[0].slug)
        history.replaceState(history.state,'',location.pathname+'?'+params+location.hash)
      }
      const block=pages.find(p=>p.kind==='page'&&p.details.slug===route(params))
      setInformation(pages.filter(p=>p.kind==='page'&&p.details.locale===locale&&p.details.release).map(p=>p.details))
      content(block)
      describe(params,data,block)
      setPage(data)
      setError('')
      const dates = data.items.flatMap(p=>[p.ends,...p.packs.map(v=>v.changes_at)])
      const delay = Math.min(60000,...dates.flatMap(d=>d ? [Date.parse(d)-Date.now()+250] : []))
      timer=window.setTimeout(refresh,Math.max(2000,delay))
    }).catch(e=>{
      if(controller.signal.aborted) return
      setInformation([]);content(undefined);describe(params)
      setPage(undefined)
      setPartner('')
      setError(e.status===404 ? t('Product unavailable','නිෂ්පාදනය ලබා ගත නොහැක','தயாரிப்பு கிடைக்கவில்லை') : t('Catalog unavailable','නාමාවලිය ලබා ගත නොහැක','பட்டியல் கிடைக்கவில்லை'))
    })
    return ()=>{
      controller.abort()
      clearTimeout(timer)
      document.removeEventListener('visibilitychange',onShow)
      window.removeEventListener('pageshow',onShow)
    }
  },[revision])
  const slug=detail?page?.items[0]?.slug:undefined
  useEffect(()=>{
    if(!api||account||!slug||!user)return
    const controller=new AbortController()
    void rememberProduct(slug,controller.signal).catch(()=>undefined)
    return ()=>controller.abort()
  },[slug,user])
  const all = link({guide:null,discover:null,account:null,memberStaff:null,q:null,category:null,product:null,cursor:null,offers:null,shop:null,sku:null})
  const cards=(items:Product[])=><section id={designer?"gift-items":undefined} className={detail?'single':''}>{items.map(item=><Card key={item.revision} item={item} shop={shop}/>)}</section>
  const theme=information.find(p=>p.slug==='seasonal-theme')
  return <main className="published" data-season={api?(theme?.body==='festive'?'festive':'classic'):undefined}>
    <header><a href={all}><img width="80" src={logo} alt={brandName}/></a>
      <nav>{['en','si','ta'].map((l,i)=><a key={l} href={link({locale:l})} aria-current={locale===l}>{['English','සිංහල','தமிழ்'][i]}</a>)}</nav>
      {api&&!account&&<Appearance/>}
      <Login refresh={refresh} identify={identify}/>
    </header>
    <nav aria-label="Store sections">
      <a href={all}>{t('Home','මුල් පිටුව','முகப்பு')}</a>
      <a href={all+'&shop=1'}>{t('Shop','වෙළඳසැල','கடை')}</a>
      <a href={all+'&offers=1'}>{t('Offers','දීමනා','சலுகைகள்')}</a>
      {api&&<>
        <a href={'/'+locale+'/guide/tea/'+all}>{t('Tea finder','තේ තෝරන්න','தேயிலை தேடல்')}</a>
        <a href={all+'&discover=designer'}>{t('Gift box builder','තෑගි පෙට්ටිය','பரிசுப் பெட்டி')}</a>
      </>}
    </nav>
    {api&&user&&!account&&<p><a href={'/?account&'+new URLSearchParams({outlet,locale})}>{t('My account','මගේ ගිණුම','எனது கணக்கு')}</a></p>}
    {account?user?<><AccountDashboard key={user} shop={shop}/><CustomerBag shop={shop} pages={information}/></>:<p>{t('Sign in to see your account.','ගිණුම බැලීමට පිවිසෙන්න.','உங்கள் கணக்கைப் பார்க்க உள்நுழையவும்.')}</p>:<>
    {slot&&<aside className="storeSlot">
      {slot.details.media&&<img src={imagePath(slot.details.media,outlet)} alt=""/>}
      <div><h2>{slot.details.title}</h2><p>{slot.details.body}</p></div>
    </aside>}
    {partner && feature.slug && feature.sku && <a href={link({product:feature.slug,sku:feature.sku})}>Featured · {feature.sku}</a>}
    {user && <a href={'controls.html?outlet='+encodeURIComponent(params.get('outlet')||'hq')}>Account and outlet controls · </a>}
    {partner && <p>{t('Storefront','වෙළඳසැල','கடை')} · <strong>{partner}</strong></p>}
    {user && <a href={'partners.html?outlet='+encodeURIComponent(params.get('outlet')||'hq')}>{t('Rewards and partners','ප්‍රතිලාභ සහ හවුල්කරුවන්','வெகுமதிகளும் கூட்டாளர்களும்')}</a>}
    {user && <span> · <a href={'operations.html?outlet='+encodeURIComponent(params.get('outlet')||'hq')}>{t('Support and operations','සහාය සහ මෙහෙයුම්','ஆதரவும் செயல்பாடுகளும்')}</a></span>}
    <span> · <a href={'engagement.html?outlet='+encodeURIComponent(params.get('outlet')||'hq')+'&locale='+locale}>{t('Community and refills','ප්‍රජාව සහ නැවත ඇණවුම්','சமூகமும் மறு ஆர்டர்களும்')}</a></span>
    {designer&&<div className="giftIntro">
      <h1>{t('Design your gift box','තෑගි පෙට්ටිය සකසන්න','பரிசுப் பெட்டியை வடிவமைக்கவும்')}</h1>
      <p>{t('Choose packs below. All bag items go into this gift. Sign in to choose wrapping and review the total.','පහතින් තෝරන්න. බෑගයේ සියල්ල තෑග්ගට ඇතුළත් වේ. සැරසිලි සහ මුළු මිල සඳහා පිවිසෙන්න.','கீழே தேர்வு செய்யவும். பையில் உள்ள அனைத்தும் பரிசில் சேரும். அலங்காரம் மற்றும் மொத்த விலைக்கு உள்நுழையவும்.')}</p>
      <a href="#gift-items">{t('Choose contents','භාණ්ඩ තෝරන්න','பொருட்களைத் தேர்ந்தெடுக்கவும்')}</a>
    </div>}
    {(!params.get('ref') || partner) && <CustomerBag shop={shop} pages={information}/>}
    {api&&<StoreInformation pages={information} outlet={outlet} user={user}/>}
    <Passport/>
    {!detail && <Shelf outlet={params.get('outlet')||'hq'} locale={locale}/> }
    {detail ? <a href={link({product:null})}>← {t('Catalog','නාමාවලිය','பட்டியல்')}</a> : designer||guide?null:<>
      <h1>{params.has('offers')?t('Offers','දීමනා','சலுகைகள்'):page?.categories.find(c=>c.slug===params.get('category'))?.name||t('Our collection','අපේ එකතුව','எங்கள் தொகுப்பு')}</h1>
      <form role="search">
        {['locale','outlet','category','ref','assist','offers','shop'].map(k=>params.has(k)&&<input key={k} type="hidden" name={k} value={params.get(k)!}/>)}
        <input name="q" maxLength={120} defaultValue={params.get('q')||''} aria-label={t('Search','සොයන්න','தேடு')}/>
        <button>{t('Search','සොයන්න','தேடு')}</button>
      </form>
      <nav><a href={all}>{t('All','සියල්ල','அனைத்தும்')}</a>
        {page?.categories.map(c=><a key={c.slug} aria-current={params.get('category')===c.slug} href={link({category:c.slug,cursor:null})}>{c.name}</a>)}</nav>
    </>}
    {error ? <p role="alert">{error} <button onClick={refresh}>{t('Retry','නැවත','மீண்டும்')}</button></p> : !page ? <p role="status">…</p> :
      guide?<TeaFinder items={page.items} render={cards}/>:!page.items.length ? <p role="status">{t('No products found','නිෂ්පාදන නැත','தயாரிப்புகள் இல்லை')}</p> :
      cards(page.items)}
    {designer&&shop.bag.items.length>0&&<a href="#my-bag">{t('Review your gift','තෑග්ග බලන්න','பரிசைப் பார்க்கவும்')}</a>}
    {page?.next_cursor && <a href={link({cursor:page.next_cursor})}>{t('Next','ඊළඟ','அடுத்து')} →</a>}
    </>}
  </main>
}

createRoot(document.getElementById('root')!).render(<Catalog/>)
