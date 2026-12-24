import {useEffect,type ReactNode} from 'react'
import {createRoot,type Root} from 'react-dom/client'
import {flushSync} from 'react-dom'
import {load} from '../shared/runtime'
import {Filters,Products,type CatalogProps} from './Catalog'
import {Hero,type HeroProps} from './Hero'
import {SignIn,type LoginProps} from './SignIn'

const roots=new WeakMap<Element,Root>()
function mount(target:Element,view:ReactNode){
  let root=roots.get(target)
  if(!root){root=createRoot(target);roots.set(target,root)}
  flushSync(()=>root.render(view))
}
const views={
  hero(props:HeroProps){mount(document.getElementById('hero')!,<Hero {...props}/>)},
  catalog(props:CatalogProps){
    mount(document.getElementById('filters')!,<Filters {...props}/>)
    mount(document.getElementById('products')!,<Products {...props}/>)
  },
  login(props:LoginProps){mount(document.querySelector('#memberGate .mBody')!,<SignIn {...props}/>)},
  closeLogin(){
    const target=document.querySelector('#memberGate .mBody')
    if(target){roots.get(target)?.unmount();roots.delete(target)}
  }
}
declare global{interface Window{BimViews:typeof views}}
export default function Storefront(){
  useEffect(()=>{
    window.BimViews=views
    void load(['trio','reserve','gifting','flash','storefront','membership','season-art','club','account','customer','app'])
      .catch(e=>{document.getElementById('header')!.textContent=e.message})
  },[])
  return <>
    <a id="skipCatalog" href="#catalog">Skip to products</a>
    <header id="header"/>
    <main>
      <section id="hero" aria-labelledby="shopHeading"/>
      <div id="store"/>
    </main>
    <footer id="foot"/>
    <dialog id="panel"/>
    <dialog id="memberGate" aria-labelledby="mHeading" aria-describedby="mWhy"/>
    <div id="toast" role="status" aria-live="polite"/>
  </>
}
