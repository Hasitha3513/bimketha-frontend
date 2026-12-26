import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { brandName, logo } from '../../shared/brand'
import { loadCatalog, request, type Product } from './published'
import './published.css'

const params = new URLSearchParams(location.search)
const locale = params.get('locale') || 'en'
const detail = params.has('product')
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

function Login({ refresh }: { refresh: () => void }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    request<{name:string}>('auth/me').then(p => setName(p.name)).catch(e => setError(e.status !== 401))
  }, [])
  return <form onSubmit={async e => {
    e.preventDefault()
    const values = new FormData(e.currentTarget)
    setBusy(true)
    setError(false)
    try {
      if (name) {
        await request('auth/logout', {})
        setName('')
      } else if (email) {
        const p = await request<{name:string}>('auth/verify', {email, code: values.get('code')})
        setName(p.name)
        setEmail('')
      } else {
        await request('auth/challenge', {purpose:'login', email:values.get('email')})
        setEmail(String(values.get('email')))
      }
      refresh()
    } catch { setError(true) }
    finally { setBusy(false) }
  }}>
    {name || (email
      ? <input key="code" name="code" autoComplete="one-time-code" required placeholder={t('Email code','ඊමේල් කේතය','மின்னஞ்சல் குறியீடு')} />
      : <input key="email" name="email" type="email" autoComplete="email" required placeholder={t('Email','ඊමේල්','மின்னஞ்சல்')} />)}
    <button disabled={busy}>{name ? t('Sign out','ඉවත් වන්න','வெளியேறு') : email ? t('Verify','තහවුරු කරන්න','சரிபார்') : t('Sign in','පිවිසෙන්න','உள்நுழை')}</button>
    {email && <button type="button" onClick={()=>setEmail('')}>{t('Cancel','අවලංගු කරන්න','ரத்து செய்')}</button>}
    {error && <span role="alert">{t('Check your details or retry later.','විස්තර පරීක්ෂා කරන්න.','விவரங்களைச் சரிபார்க்கவும்.')}</span>}
  </form>
}

function Card({item}: {item: Product}) {
  const [index, choose] = useState(0)
  const [bag, setBag] = useState<Record<string,number>>({})
  const pack = item.packs[index] || item.packs[0]
  const count = Math.min(bag[pack.sku] || 0, pack.available)
  const title = <><img src={item.media[0]} alt={item.name} /><small>{item.category.name}</small><h2>{item.name}</h2></>
  return <article>
    {detail ? title : <a href={link({product:item.slug})}>{title}</a>}
    {detail && <p>{item.description}</p>}
    <select aria-label={item.name} value={pack.sku} onChange={e=>choose(e.target.selectedIndex)}>
      {item.packs.map(p=><option value={p.sku} key={p.sku}>{p.size} {p.unit}</option>)}
    </select>
    <p>{pack.promotion && <><del>LKR {pack.original}</del> · {pack.promotion} </>}<strong>LKR {pack.price}</strong></p>
    <p>{pack.available > 0
      ? t('Available', 'ලබා ගත හැකි ප්‍රමාණය', 'கிடைக்கும் அளவு') + ' · ' + pack.available
      : t('Out of stock','තොග අවසන්','இருப்பில் இல்லை')}</p>
    {detail && <>
      <button disabled={count >= pack.available} onClick={()=>setBag({...bag,[pack.sku]:count+1})}>{t('Add to bag','බෑගයට එක් කරන්න','பையில் சேர்')}</button>
      {count>0 && <div role="status">{count} × LKR {pack.price} · <button onClick={()=>setBag({...bag,[pack.sku]:0})}>{t('Remove','ඉවත් කරන්න','நீக்கு')}</button></div>}
    </>}
  </article>
}

type Trace = {
  code: string; source: string; sku: string; size_g: number; expiry: string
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
      <p>{t('Source lot','මුල් කාණ්ඩය','மூலத் தொகுதி')} · {lot.source}</p>
      <p>{t('Expiry','කල් ඉකුත් වීම','காலாவதி')} · {lot.expiry}</p>
    </div>}
  </details>
}

function Catalog() {
  const [page,setPage] = useState<Awaited<ReturnType<typeof loadCatalog>>>()
  const [error,setError] = useState('')
  const [revision,change] = useState(0)
  const refresh = () => change(n=>n+1)
  useEffect(()=>{
    const controller = new AbortController()
    let timer:number
    const onShow = () => { if (!document.hidden) refresh() }
    document.addEventListener('visibilitychange',onShow)
    window.addEventListener('pageshow',onShow)
    loadCatalog(params,controller.signal).then(data=>{
      if(controller.signal.aborted) return
      setPage(data)
      setError('')
      const dates = data.items.flatMap(p=>[p.ends,...p.packs.map(v=>v.changes_at)])
      const delay = Math.min(60000,...dates.flatMap(d=>d ? [Date.parse(d)-Date.now()+250] : []))
      timer=window.setTimeout(refresh,Math.max(2000,delay))
    }).catch(e=>{
      if(controller.signal.aborted) return
      setPage(undefined)
      setError(e.status===404 ? t('Product unavailable','නිෂ්පාදනය ලබා ගත නොහැක','தயாரிப்பு கிடைக்கவில்லை') : t('Catalog unavailable','නාමාවලිය ලබා ගත නොහැක','பட்டியல் கிடைக்கவில்லை'))
    })
    return ()=>{
      controller.abort()
      clearTimeout(timer)
      document.removeEventListener('visibilitychange',onShow)
      window.removeEventListener('pageshow',onShow)
    }
  },[revision])
  const all = link({q:null,category:null,product:null,cursor:null})
  return <main className="published">
    <header><a href={all}><img width="80" src={logo} alt={brandName}/></a>
      <nav>{['en','si','ta'].map((l,i)=><a key={l} href={link({locale:l})} aria-current={locale===l}>{['English','සිංහල','தமிழ்'][i]}</a>)}</nav>
      <Login refresh={refresh}/>
    </header>
    <Passport/>
    {detail ? <a href={link({product:null})}>← {t('Catalog','නාමාවලිය','பட்டியல்')}</a> : <>
      <h1>{t('Our collection','අපේ එකතුව','எங்கள் தொகுப்பு')}</h1>
      <form role="search">
        {['locale','outlet','category'].map(k=>params.has(k)&&<input key={k} type="hidden" name={k} value={params.get(k)!}/>)}
        <input name="q" maxLength={120} defaultValue={params.get('q')||''} aria-label={t('Search','සොයන්න','தேடு')}/>
        <button>{t('Search','සොයන්න','தேடு')}</button>
      </form>
      <nav><a href={all}>{t('All','සියල්ල','அனைத்தும்')}</a>
        {page?.categories.map(c=><a key={c.slug} aria-current={params.get('category')===c.slug} href={link({category:c.slug,cursor:null})}>{c.name}</a>)}</nav>
    </>}
    {error ? <p role="alert">{error} <button onClick={refresh}>{t('Retry','නැවත','மீண்டும்')}</button></p> : !page ? <p role="status">…</p> :
      !page.items.length ? <p role="status">{t('No products found','නිෂ්පාදන නැත','தயாரிப்புகள் இல்லை')}</p> :
      <section className={detail?'single':''}>{page.items.map(item=><Card key={item.revision} item={item}/>)}</section>}
    {page?.next_cursor && <a href={link({cursor:page.next_cursor})}>{t('Next','ඊළඟ','அடுத்து')} →</a>}
  </main>
}

createRoot(document.getElementById('root')!).render(<Catalog/>)
