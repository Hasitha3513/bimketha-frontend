import { Shelf, Recipe, type ShelfProps, type RecipeProps } from '../recipes/Kitchen'
import {
  Search,
  ProductDetail,
  Bag,
  type BagView,
  type DetailView,
  type SearchView,
} from '../catalog/Shopping'
import { useEffect, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { load } from '../../shared/runtime'
import { Filters, Products, type CatalogProps } from '../catalog/Catalog'
import { Hero, type HeroProps } from '../home/Hero'
import { SignIn, type LoginProps } from '../account/SignIn'

import { Checkout, type CheckoutProps } from '../cart/Checkout'
import { Inbox } from '../engagement/Engagement'
import { Partner } from '../partners/Network'
import { subscribe } from '../../shared/storage'
import { MemberTools, type MemberProps } from '../account/MemberTools'
import { Help } from './Help'
const roots = new WeakMap<Element, Root>()
function mount(target: Element, view: ReactNode) {
  let root = roots.get(target)
  if (!root) {
    root = createRoot(target)
    roots.set(target, root)
  }
  flushSync(() => root.render(view))
}
function renderAccount(renderView: () => ReactNode) {
  const el = document.getElementById('partnerView')!
  const render = () => mount(el, renderView())
  render()
  const off = subscribe(() =>
    queueMicrotask(() => {
      if (el.isConnected) render()
    }),
  )
  const obs = new MutationObserver(() => {
    if (!el.isConnected) {
      off()
      obs.disconnect()
      roots.get(el)?.unmount()
    }
  })
  obs.observe(document.getElementById('panel')!, { childList: true })
}
const views = {
  shelf(props: ShelfProps) {
    mount(document.getElementById('recipeView')!, <Shelf {...props} />)
  },
  recipe(props: RecipeProps) {
    mount(document.getElementById('recipeView')!, <Recipe {...props} />)
  },

  search(props: SearchView) {
    mount(document.getElementById('searchView')!, <Search {...props} />)
  },
  detail(props: DetailView) {
    mount(document.getElementById('productView')!, <ProductDetail {...props} />)
  },
  bag(props: BagView) {
    mount(document.getElementById('bagView')!, <Bag {...props} />)
  },

  help(lang: number, contact: () => void) {
    renderAccount(() => <Help lang={lang} contact={contact} />)
  },
  member(props: MemberProps) {
    renderAccount(() => <MemberTools {...props} />)
  },
  partner(apply: (n: number) => void, qr: (text: string) => string, lang: number) {
    renderAccount(() => <Partner lang={lang} apply={apply} qr={qr} />)
  },
  inbox(lang: number) {
    renderAccount(() => <Inbox lang={lang} />)
  },
  checkout(props: CheckoutProps) {
    mount(document.getElementById('checkoutView')!, <Checkout {...props} />)
  },
  hero(props: HeroProps) {
    mount(document.getElementById('hero')!, <Hero {...props} />)
  },
  catalog(props: CatalogProps) {
    mount(document.getElementById('filters')!, <Filters {...props} />)
    mount(document.getElementById('products')!, <Products {...props} />)
  },
  login(props: LoginProps) {
    mount(document.querySelector('#memberGate .mBody')!, <SignIn {...props} />)
  },
  closeLogin() {
    const target = document.querySelector('#memberGate .mBody')
    if (target) {
      roots.get(target)?.unmount()
      roots.delete(target)
    }
  },
}
declare global {
  interface Window {
    BimViews: typeof views
  }
}
export default function Storefront() {
  useEffect(() => {
    window.BimViews = views
    void load(['customer']).catch((e) => {
      document.getElementById('header')!.textContent = e.message
    })
  }, [])
  return (
    <>
      <a id="skipCatalog" href="#catalog">
        Skip to products
      </a>
      <header id="header" />
      <main>
        <section id="hero" aria-labelledby="shopHeading" />
        <div id="store" />
      </main>
      <footer id="foot" />
      <dialog id="panel" />
      <dialog id="memberGate" aria-labelledby="mHeading" aria-describedby="mWhy" />
      <div id="toast" role="status" aria-live="polite" />
    </>
  )
}
