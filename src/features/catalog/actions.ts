import { site, SiteModel } from '../storefront/core'
import { visit } from './navigation'
import { guideEntry } from '../buying-guides/store'
import {
  P,
  C,
  lang,
  category,
  likes,
  all,
  wish,
  addText,
  empty,
  money,
  reveal,
  shut,
  storefrontAppState,
  $,
  set,
  toast,
  t,
} from '../storefront/start'
import { isPreview } from '../storefront/sections'
import { detail } from './details'
import { add } from '../cart/checkout'
import { Flash } from '../promotions/flash'
import { Member } from '../account/membership'
function renderShop() {
  const chosen = site.order.map(SiteModel.idx)
  const newest = P.slice(12)
    .map((p, i) => 12 + i)
    .reverse()
  const order = [...chosen, ...newest.filter((i) => !chosen.includes(i))].filter((i) => P[+i])
  window.BimViews.catalog({
    guide: guideEntry(category),
    categoryOn: SiteModel.categoryOn,
    products: P,
    categories: C,
    lang,
    order,
    category,
    likes,
    all: all(),
    wish: wish(),
    addLabel: addText(),
    stock: isPreview ? undefined : window.BimLocal.stock(),
    empty: empty(),
    choose: shop,
    like,
    open: detail,
    add,
    money,
    unit: Flash.unit,
    deals: Flash.offers(),
  })
  reveal()
}
function shop(c = -1, replace = false) {
  shut()
  storefrontAppState.category = C[c] && SiteModel.categoryOn(c) ? c : -1
  visit('category',category,replace)
  renderShop()
  // Resolving a linked guide selects its background category. The reader
  // takes focus immediately, without starting an unrelated smooth scroll.
  if (!replace) $('catalog').scrollIntoView()
}
function like(i: number) {
  if (Member.block('wishlist', () => like(i))) return
  let has = likes.includes(i)
  storefrontAppState.likes = has ? likes.filter((a) => a !== i) : likes.concat(i)
  set('likes', likes)
  renderShop()
  toast(
    has
      ? t('Removed', 'ඉවත් කළා', 'நீக்கப்பட்டது')
      : t('Saved to wishlist', 'ප්‍රියතම ලැයිස්තුවට එක් කළා', 'விருப்பப் பட்டியலில் சேர்த்தது'),
  )
}

export { shop, renderShop, like }
