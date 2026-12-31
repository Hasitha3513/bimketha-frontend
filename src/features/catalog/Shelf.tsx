import {imagePath} from './Asset'
import { useState } from 'react'
import { brandName } from '../../shared/brand'
import { request } from './published'

type Pack = {title:Record<'en'|'si'|'ta',string>;img:string;price:string;size:string;sku:string}
type Snapshot = {saved:string;items:Pack[];next_cursor:string|null}

export async function saveShelf(outlet:string,lang:number) {
  await navigator.serviceWorker.register('/bk-sw.js')
  const worker = (await navigator.serviceWorker.ready).active
  if (!worker) throw Error()
  const query = new URLSearchParams({outlet})
  const packs:Pack[]=[]
  let saved=""
  for (;;) {
    const page = await request<Snapshot>('shelf?'+query)
    if(!saved)saved=page.saved
    packs.push(...page.items)
    if (!page.next_cursor) break
    query.set('cursor',page.next_cursor)
  }
  const items=packs.map(({title,img,price,size,sku})=>({
    title:[title.en,title.si,title.ta], img:imagePath(img,outlet), price:Number(price), size:size+' · '+sku,
  }))
  await new Promise<void>((resolve,reject)=>{
    const channel=new MessageChannel()
    const timeout=setTimeout(()=>reject(Error()),30000)
    channel.port1.onmessage=e=>{
      clearTimeout(timeout)
      channel.port1.close()
      if(e.data===true)resolve()
      else reject(Error())
    }
    worker.postMessage({mode:'save',outlet,lang,saved,items,brand:brandName},[channel.port2])
  })
}

export function Shelf({outlet,locale}:{outlet:string;locale:string}) {
  const lang=Math.max(0,['en','si','ta'].indexOf(locale))
  const [state,set]=useState('idle')
  return <p>
    <button disabled={state==='saving'} onClick={()=>{
      set('saving')
      saveShelf(outlet,lang).then(()=>set('saved')).catch(()=>set('error'))
    }}>{['Save offline catalog','නාමාවලිය සුරකින්න','பட்டியலைச் சேமி'][lang]}</button>
    {' · '}<a href={'/offline.html?'+new URLSearchParams({outlet,locale})}>
      {['Saved prices','සුරැකි මිල','சேமித்த விலைகள்'][lang]}</a>
    <span aria-live="polite">{state==='saved'?[' ✓ Saved',' ✓ සුරැකුණා',' ✓ சேமிக்கப்பட்டது'][lang]:
      state==='error'?[' Save failed',' සුරැකිය නොහැක',' சேமிக்க முடியவில்லை'][lang]:''}</span>
  </p>
}
