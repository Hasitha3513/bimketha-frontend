import {
  P,
  b,
  tr,
  esc,
  money,
  lang,
  show,
  N,
  $,
  C,
  addText,
  wish,
  likes,
  count,
  demo,
} from '../storefront/start'
import { Flash } from '../promotions/flash'
import { visit, remember, overlay } from './navigation'
import { detailGuide } from '../buying-guides/store'
import { Member } from '../account/membership'
import { Customer } from '../account/customer'
import { isPreview } from '../storefront/sections'
import { like } from './actions'
import { add, checkout, cart } from '../cart/checkout'
import { giftProduct } from '../gifting/hamper'
import { Club } from '../explore/club'
function mini(i: number, original = false) {
  let p = P[+i]
  return b(
    `<img src="${p.img}" alt=""><div>${tr(p.name)}<br><small>${esc(p.size)} · ${original ? money(p.price) : Flash.price(i)}</small></div>`,
    'detail(' + i + ')',
    'mini',
  )
}
const shopView = () => ({ lang, products: P, price: (i: number) => Flash.unit(i), money, detail })
function searchBox(query = '', scroll = 0) {
  overlay('search')
  show(N()[5], '<div id="searchView"></div>')
  results(query)
  $('q').focus({preventScroll:true})
  $('panel').scrollTop = scroll
}
function results(query: string) {
  window.BimViews.search({ ...shopView(), query, categories: C,
    stock: isPreview ? undefined : window.BimLocal.stock(),
    sort: history.state?.sort, inStock: history.state?.inStock,
    preferences: (sort, inStock) => remember({sort, inStock}),
    detail: i => {
      remember({query:$('q').value, panelScroll:$('panel').scrollTop})
      detail(i)
    } })
}
function saved() {
  if (Member.block('wishlist', saved)) return
  Customer.open('wishlist')
}
let units = 1
function followPrice(i: number) {
  if (Member.block('wishlist', () => followPrice(i)) || isPreview) return
  window.BimLocal.toggleAlert(i, Flash.unit(i))
  detail(i)
}
function detail(i: number, initial = 1) {
  if (!P[i] || P[i].hidden) return
  if (!isPreview) { window.BimLocal.remember(i); Club.metric('product.'+i) }
  visit('product',i)
  remember({quantity:initial})
  units = initial
  const p = P[+i]
  show(tr(C[p.cat]), '<div id="productView"></div>', 'big')
  window.BimViews.detail({
    ...shopView(),
    i,
    guide: detailGuide(i, () => units),
    initial,
    setUnits: (n) => { units = n; remember({quantity:n}) },
    addLabel: addText(),
    wish: wish(),
    liked: likes.includes(i),
    like: () => {
      like(i)
      return likes.includes(i)
    },
    watch: isPreview ? undefined : () => followPrice(i),
    watching: !isPreview && window.BimLocal.alerts().some((x) => x.sku === i),
    buy: (n, now) => {
      const before = count()
      add(i, n)
      if (count() > before) now ? checkout() : cart()
    },
  })
  $('detailExtras').innerHTML = giftProduct(i) + Club.detailLinks(i) + '<small>' + demo() + '</small>'
}

export { detail, units, results, saved, mini, shopView, searchBox, followPrice }
