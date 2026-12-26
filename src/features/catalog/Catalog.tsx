import { smallArt } from '../../shared/brand'
import { href, navigate } from './discovery'
import {Heart,ShoppingBag,Zap} from 'lucide-react'
import type { Product } from '../catalog/types.ts'
export interface CatalogProps{
  guide?: import('react').ReactNode
  categoryOn?: (category:number) => boolean
  stock?:number[];products:Product[];categories:string[][];lang:number;order:number[];category:number;likes:number[]
  all:string;wish:string;addLabel:string;empty:string
  choose:(i:number)=>void;like:(i:number)=>void;open:(i:number)=>void;add:(i:number)=>void
  money:(amount:number)=>string;unit:(i:number)=>number
  deals:Map<number,{line:{kind:string,amount:number},discount:number}>
}
export function Filters(p:CatalogProps){
  return [p.all,...p.categories.map(c=>c[p.lang]||c[0])].map((label,n)=>
    n && p.categoryOn?.(n - 1) === false ? null : <a href={href('category',n-1,p.lang)} key={n} className={'filter '+(n-1===p.category?'active':'')} aria-current={n-1===p.category?'page':undefined}
      onClick={navigate(()=>p.choose(n-1))}>{label}</a>)
}
export function Products(p:CatalogProps){
  const shown=p.order.filter(i=>!p.products[i].hidden&&(p.category<0||p.products[i].cat===p.category))
  if(!shown.length)return <p role="status">{p.empty}</p>
  return shown.map(i=>{
    const item=p.products[i],title=item.name[p.lang]||item.name[0],liked=p.likes.includes(i),offer=p.deals.get(i)
    const soldOut=p.stock && !(p.stock[i]>0)
    const label=['Out of stock','තොග අවසන්','இருப்பில் இல்லை'][p.lang]
    return <article className="product" key={i}>
      {soldOut?<span className="fsBadge">{label}</span>:offer&&<span className="fsBadge"><Zap className="fsBolt"/>{offer.line.kind==='percent'?'−'+offer.line.amount+'%':'−'+p.money(offer.discount)}</span>}
      <a href={href('product',i,p.lang)} className="visual" onClick={navigate(()=>p.open(i))}><img src={item.img} srcSet={smallArt(item.img)} alt={title} loading="lazy" decoding="async"/></a>
      <button className={'round heart heart'+i+(liked?' liked':'')} aria-pressed={liked} aria-label={p.wish+' · '+title} onClick={()=>p.like(i)}><Heart/></button>
      <div className="row">
        <a href={href('product',i,p.lang)} className="name" onClick={navigate(()=>p.open(i))}>
          <h3>{title}</h3><small>{item.size}</small> · {offer?<span className="fsPrice"><del>{p.money(item.price)}</del> <b>{p.money(p.unit(i))}</b></span>:<b>{p.money(item.price)}</b>}
        </a>
        <button className="round smallbag" disabled={soldOut} aria-label={(soldOut?label:p.addLabel)+' · '+title} onClick={()=>p.add(i)}><ShoppingBag/></button>
      </div>
    </article>
  })
}
