import {SampleEarnings} from './StoreExtras'
import {useState} from 'react'
import {imagePath} from './Asset'
import type {Content} from './landing'

const locale=new URLSearchParams(location.search).get('locale')||'en'
const t=(en:string,si:string,ta:string)=>locale==='si'?si:locale==='ta'?ta:en
type Page=Content['details']
function Reading({page,outlet}:{page:Page;outlet:string}){
  return <div data-slot={page.slug} data-release={page.release}>
    {page.media&&<img loading="lazy" src={imagePath(page.media,outlet)} alt=""/>}
    <p>{page.body}</p>
    <small>{t('Revision','සංස්කරණය','பதிப்பு')} {page.release}</small>
  </div>
}

export function Policies({pages,outlet}:{pages:Page[];outlet:string}){
  return <>{pages.filter(p=>['privacy','terms','refund','shipping'].includes(p.slug)).map(p=>
    <details key={p.slug} className="storePolicy"><summary>{p.title}</summary><Reading page={p} outlet={outlet}/></details>
  )}</>
}

export function StoreInformation({pages,outlet,user}:{pages:Page[];outlet:string;user?:string}){
  const [scene,choose]=useState('')
  const [town,select]=useState('')
  const [search,filter]=useState('')
  const group=(prefix:string)=>pages.filter(p=>p.slug.startsWith(prefix+'-')).sort((a,b)=>a.slug.localeCompare(b.slug))
  const scenes=group('story'),current=scenes.find(p=>p.slug===scene)||scenes[0]
  const towns=group('outlet'),locationPage=towns.find(p=>p.slug===town)
  const matches=towns.filter(p=>p.title.toLowerCase().includes(search.trim().toLowerCase()))
  const answers=group('faq')
  const academy=pages.find(p=>p.slug==='academy'),contact=pages.find(p=>p.slug==='contact')
  const query=new URLSearchParams({outlet,locale})
  const login=t('Sign in above to continue.','ඉදිරියට යාමට ඉහළින් පිවිසෙන්න.','தொடர மேலே உள்நுழையவும்.')
  return <aside className="storeInfo" aria-label={t('Store information','වෙළඳසැල් තොරතුරු','கடைத் தகவல்')}>
    {current&&<details><summary>{t('Our story','අපේ කතාව','எங்கள் கதை')}</summary>
      <div className="scenes">{scenes.map(p=><button key={p.slug} aria-pressed={current.slug===p.slug} onClick={()=>choose(p.slug)}>{p.title}</button>)}</div>
      <Reading page={current} outlet={outlet}/>
    </details>}
    {towns.length>0&&<details><summary>{t('Find a store','වෙළඳසැලක් සොයන්න','கடையைக் கண்டறியவும்')}</summary>
      <input type="search" aria-label={t('Search towns','නගර සොයන්න','நகரங்களைத் தேடவும்')} value={search}
        onChange={e=>{filter(e.target.value);select('')}}/>
      {!matches.length&&<p role="status">{t('No matching towns','ගැළපෙන නගර නැත','பொருந்தும் நகரங்கள் இல்லை')}</p>}
      <label>{t('Town','නගරය','நகரம்')} <select value={locationPage?.slug||''} onChange={e=>select(e.target.value)}>
        <option value="">{t('Choose a town','නගරයක් තෝරන්න','நகரத்தைத் தேர்ந்தெடுக்கவும்')}</option>
        {matches.map(p=><option key={p.slug} value={p.slug}>{p.title}</option>)}
      </select></label>
      <div aria-live="polite">{locationPage&&<Reading page={locationPage} outlet={outlet}/>}</div>
    </details>}
    {academy&&<details><summary>{academy.title}</summary><Reading page={academy} outlet={outlet}/>
      {user?<a href={'/engagement.html?'+query}>{t('Open courses','පාඨමාලා බලන්න','பாடங்களைக் காண்க')}</a>:<p>{login}</p>}
    </details>}
    <SampleEarnings example={pages.find(p=>p.slug==='agent-example')}/>
    {answers.length>0&&<details><summary>{t('FAQ','නිතර අසන ප්‍රශ්න','அடிக்கடி கேட்கப்படும் கேள்விகள்')}</summary>
      {answers.map(p=><details key={p.slug}><summary>{p.title}</summary><Reading page={p} outlet={outlet}/></details>)}
    </details>}
    <details><summary>{contact?.title||t('Contact us','අප අමතන්න','தொடர்பு கொள்ளவும்')}</summary>
      {contact&&<Reading page={contact} outlet={outlet}/>}
      {user?<a href={'/operations.html?'+query+'#support'}>{t('Open support inbox','සහාය පණිවිඩ බලන්න','ஆதரவு செய்திகளைக் காண்க')}</a>:<p>{login}</p>}
    </details>
    <Policies pages={pages} outlet={outlet}/>
  </aside>
}
