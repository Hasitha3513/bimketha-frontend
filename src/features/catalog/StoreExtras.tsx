import {useEffect, useState} from 'react'
import {Garden} from '../ambience/Garden'
import {parseMode,resolveLight,watchClock} from '../ambience/clock'
import {tea, gradeIntro} from '../buying-guides/tea'
import {words} from '../buying-guides/model'
import {examplesFor} from '../buying-guides/photos'
import {PhotoCompare} from '../buying-guides/PhotoCompare'
import type {Content} from './landing'
import type {Product} from './published'

const locale=new URLSearchParams(location.search).get('locale')
const lang=locale==='si'?1:locale==='ta'?2:0
const say=words(lang)
const preference='bk.api.appearance'

function readPreference(){
  try{return parseMode(localStorage.getItem(preference))}
  catch{return parseMode(null)}
}

export function Appearance(){
  const [mode,choose]=useState(readPreference)
  const [light,change]=useState(()=>resolveLight(mode))
  useEffect(()=>{
    const events=new AbortController()
    watchClock(()=>change(resolveLight(mode)),events.signal)
    window.addEventListener('storage',e=>{
      if(!e.key||e.key===preference)choose(readPreference())
    },{signal:events.signal})
    return ()=>events.abort()
  },[mode])
  const night=light==='dark'
  return <div data-shop={night?'night':'day'}>
    <Garden night={night}/>
    <label>{say(['Appearance','පෙනුම','தோற்றம்'])} <select value={mode} onChange={event=>{
      const next=parseMode(event.target.value)
      choose(next)
      try{localStorage.setItem(preference,next)}catch{/* Session-only preference */}
    }}>
      <option value="auto">{say(['Device clock','උපාංගයේ වේලාව','சாதன நேரம்'])}</option>
      <option value="light">{say(['Day','දවල්','பகல்'])}</option>
      <option value="dark">{say(['Night','රාත්‍රිය','இரவு'])}</option>
    </select></label>
  </div>
}

export function SampleEarnings({example}:{example?:Content['details']}){
  const [amount,set]=useState('')
  const valid=/^(0|[1-9][0-9]{0,8})([.][0-9]{1,2})?$/.test(amount)
  const rate=example&&/^(100|[1-9][0-9]?)$/.test(example.body)?Number(example.body):5
  const cents=Math.round(Number(amount)*100)
  return <details>
    <summary>{say(['Sample agent earnings','නියෝජිත ආදායම් උදාහරණය','முகவர் வருமான உதாரணம்'])}</summary>
    <p>{say(['Illustration only. No payment or entitlement.','උදාහරණයක් පමණි. ගෙවීමක් හෝ හිමිකමක් නැත.','உதாரணம் மட்டும். பணம் அல்லது உரிமை இல்லை.'])} · {rate}%</p>
    <label>{say(['Sample sales','ආදර්ශ අලෙවිය','மாதிரி விற்பனை'])} (LKR)
      <input type="number" min="0" max="999999999.99" step="0.01" value={amount} onChange={e=>set(e.target.value)}/>
    </label>
    <output>{valid?'LKR '+(Math.round(cents*rate/100)/100).toFixed(2):'—'}</output>
  </details>
}

const samples=examplesFor({topic:'tea',photos:[],on:true,intro:['','',''],checks:['','','']},[],0,lang,src=>src)

const pairKey='bk.api.tea.samples'
function savedPair():number[]|undefined{
  try{return JSON.parse(sessionStorage.getItem(pairKey)||'null')??undefined}
  catch{return undefined}
}

function rememberSamples({pair}:{pair:number[]}){
  history.replaceState({...history.state,pair},'')
  try{sessionStorage.setItem(pairKey,JSON.stringify(pair))}catch{/* History still holds the pair */}
}

export function TeaFinder({items,render}:{items:Product[];render:(items:Product[])=>React.ReactNode}){
  const [choice,pick]=useState(0)
  const lesson=tea.choices[choice]
  const matches=items.filter(item=>{
    if(item.category.slug!=='tea'||!item.packs.some(p=>p.available>0))return false
    // Use only explicit style labels. Never infer a grade from a stock photo.
    const label=item.slug+' '+item.name
    const grade=label.match(/\b(BOPF|BOP|OP1|OP|PEKOE)\b/i)?.[1].toUpperCase()
    const style=/\bgreen\b|හරිත|பச்சை/i.test(label)?'green':grade||(/\bblack\b|කළු|கறுப்பு/i.test(label)?'black':'')
    return !style||lesson.styles?.some(s=>s===style)
  })
  return <div className="teaFinder">
    <h1>{say(tea.title)}</h1>
    <nav>{tea.choices.map((c,i)=><button key={i} aria-pressed={choice===i} onClick={()=>pick(i)}>{say(c.label)}</button>)}</nav>
    <p>{say(lesson.tip)}</p>
    <details id="comparison">
      <summary>{say(['Compare tea photos','තේ ඡායාරූප සසඳන්න','தேயிலைப் படங்களை ஒப்பிடுக'])}</summary>
      <p>{say(gradeIntro)}</p>
      <PhotoCompare examples={samples} tea lang={lang} savedPair={savedPair()} remember={rememberSamples}/>
    </details>
    <p>{say(['Check the pack for the actual grade. Unspecified styles are included.','ශ්‍රේණිය පැකට්ටුවෙන් බලන්න. වර්ගය සඳහන් නොකළ තේ ද ඇතුළත්ය.','தரத்தைப் பொதியில் சரிபார்க்கவும். வகை குறிப்பிடாத தேயிலையும் அடங்கும்.'])}</p>
    {matches.length?render(matches):<p role="status">{say(['No available matches on this page','මෙම පිටුවේ ගැළපෙන තේ නැත','இந்தப் பக்கத்தில் பொருத்தம் இல்லை'])}</p>}
  </div>
}
