import {imagePath} from './Asset'
import type {Page,Category} from './published'

export type Content = {kind:string;details:{title:string;body:string;slug:string;media?:string;release?:number;locale?:string}}
export function route(params:URLSearchParams) {
  if(params.has('product'))return 'product-'+params.get('product')
  if(params.get('discover')==='designer')return 'gift-designer'
  if(params.get('guide')==='tea')return 'guide-tea'
  if(params.has('offers'))return 'offers'
  if(params.has('category'))return 'category-'+params.get('category')
  if(params.has('q')||params.has('shop'))return 'shop'
  return 'home'
}

export function describe(params:URLSearchParams,page?:Page&{categories:Category[]},slot?:Content){
  const lang=params.get('locale')||'en'
  const outlet=params.get('outlet')||'hq'
  const item=params.has('product')?page?.items[0]:undefined
  const category=page?.categories.find(c=>c.slug===params.get('category'))
  const valid=!!page&&(!params.has('product')||!!item)&&(!params.has('category')||!!category||!!item)
  const language=['en','si','ta'].indexOf(lang)
  const feature=route(params)
  const heading=feature==='guide-tea'?['Tea finder','තේ තෝරන්න','தேயிலை தேடல்'][language]:
    feature==='gift-designer'?['Gift box builder','තෑගි පෙට්ටිය','பரிசுப் பெட்டி'][language]:undefined
  const title=!valid?['Unavailable','ලබා ගත නොහැක','கிடைக்கவில்லை'][language]:
    item?.name||slot?.details.title||heading||category?.name||(params.has('offers')?['Offers','දීමනා','சலுகைகள்']:['Our collection','අපේ එකතුව','எங்கள் தொகுப்பு'])[language]
  const description=valid?(item?.description||slot?.details.body||page?.items.map(v=>v.name).join(', ')||title):title
  document.title=title+' · BIMKETHA'
  const meta=(key:string,value:string)=>{
    const attr=key.startsWith('og:')?'property':'name'
    const el=document.querySelector<HTMLMetaElement>('meta['+attr+'="'+key+'"]')||document.createElement('meta')
    el.setAttribute(attr,key);el.content=value;document.head.append(el)
  }
  meta('description',description.slice(0,320));meta('og:title',document.title);meta('og:description',description.slice(0,320))
  meta('og:image',new URL(imagePath(item?.media[0]||slot?.details.media||'/media/bimketha-seal.webp',outlet),location.origin).href)
  meta('robots',valid&&!['q','cursor','assist','ref','preview','account'].some(k=>params.has(k))?'index,follow':'noindex,nofollow')
  document.head.querySelectorAll('link[data-api],meta[property="og:url"]').forEach(el=>el.remove())
  if(!valid)return
  for(const locale of [lang,'en','si','ta']){
    const clean=new URLSearchParams({outlet,locale})
    if(item)clean.set('product',item.slug)
    else if(feature==='guide-tea')clean.set('guide','tea')
    else if(feature==='gift-designer')clean.set('discover','designer')
    else for(const k of ['category','offers','shop'])if(params.has(k))clean.set(k,params.get(k)!)
    const el=document.createElement('link')
    el.dataset.api='true';el.href=new URL('/?'+clean,location.origin).href
    if(!document.head.querySelector('link[data-api]')){el.rel='canonical';meta('og:url',el.href)}
    else{el.rel='alternate';el.hreflang=locale}
    document.head.append(el)
  }
}
