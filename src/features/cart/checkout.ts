import {coupon} from '../promotions/coupons'
import { isPreview, discountFor, itemSubtotal, dealLine, saveDeal, usedDeal } from '../storefront/sections'
import {
  bag,
  toast,
  t,
  set,
  $,
  count,
  dlg,
  sum,
  show,
  N,
  b,
  get,
  demo,
  lang,
  money,
  orderCaptions,
  params,
  storefrontAppState,
} from '../storefront/start'
import { Club } from '../explore/club'
import { giftCartEntry } from '../gifting/hamper'
import { overlay } from '../catalog/navigation'
import { shopView } from '../catalog/details'
import { Member } from '../account/membership'
import { site, BK } from '../storefront/core'
import { Customer } from '../account/customer'
function add(i: number, n = 1) {
  if (n > 0 && (!BK.items[i] || BK.items[i].hidden)) return
  if (!isPreview && n > 0 && (bag[i] || 0) + n > (window.BimLocal.stock()[i] || 0)) {
    toast(t('Not enough stock', 'තොග ප්‍රමාණවත් නැහැ', 'போதிய இருப்பு இல்லை'))
    return
  }
  if (n > 0) Club.metric('bag')
  bag[i] = (bag[i] || 0) + n
  if (bag[i] <= 0) delete bag[i]
  set('bag', bag)
  $('count').textContent = String(count())
  if (!dlg.open && n > 0)
    toast(t('Added to bag', 'මල්ලට එක් කළා', 'பையில் சேர்க்கப்பட்டது') + ' · ' + count())
}
const bagDiscount = () => {
  const d = discountFor(sum())
  return (d?.discount ? itemSubtotal(sum()) : '') + dealLine(d)
}
const check = () => t('Checkout', 'ඇණවුම සකසන්න', 'கட்டணம் செலுத்த')
function cart() {
  overlay('bag')
  show(
    N()[7],
    '<div class="fsCart"></div><div id="bagView"></div>' +
      giftCartEntry() +
      '<div class="ccRow">' +
      Club.link('play') +
      Club.link('plans') +
      '</div>' +
      b(t('Continue shopping', 'තවත් මිලදී ගන්න', 'தொடர்ந்து வாங்குங்கள்'), 'shop()', 'filter wide'),
  )
  window.BimViews.bag({
    ...shopView(),
    bag: { ...bag },
    deal: discountFor(sum()),
    subtotal: sum(),
    adjust: (sku, n) => {
      const rows = Array.from(dlg.querySelectorAll('.cartrow'))
      const index = Object.keys(bag).indexOf(String(sku))
      const button = Array.from(rows[index].querySelectorAll('button')).indexOf(document.activeElement as HTMLButtonElement)
      const before = count()
      const scroll = dlg.scrollTop
      add(sku, n)
      if (count() === before) return
      cart()
      dlg.scrollTop = scroll
      const updated = dlg.querySelectorAll('.cartrow')
      const row = updated[Math.min(index, updated.length - 1)]
      const controls = row?.querySelectorAll('button')
      const target = controls?.[bag[sku] ? (button >= 0 ? button : n > 0 ? 2 : 1) : 0]
      target?.focus()
      const total = dlg.querySelector('.total')?.textContent || $('bagView').textContent
      if (total) toast(total)
    },
    checkout,
    buyLabel: check(),
  })
  if ($('deliveryGoal')) $('deliveryGoal').innerHTML = Club.progress(sum())
}
const stages = (pickup = false) => [
  t('Payment under review', 'ගෙවීම පරීක්ෂා කරමින්', 'கட்டணம் ஆய்வில்'),
  t('Confirmed', 'තහවුරු කළා', 'உறுதி செய்யப்பட்டது'),
  pickup ? t('Ready for pickup', 'ලබාගත හැක', 'பெறத் தயார்') : t('Dispatched', 'පිටත් කළා', 'அனுப்பப்பட்டது'),
  pickup ? t('Collected', 'ලබා ගත්තා', 'பெறப்பட்டது') : t('Delivered', 'ලබා දුන්නා', 'வழங்கப்பட்டது'),
  t('Payment rejected', 'ගෙවීම ප්‍රතික්ෂේප විය', 'கட்டணம் நிராகரிக்கப்பட்டது'),
]
function pricesUpdated() {
  alert(
    t(
      'The offer changed. Please review the updated total.',
      'දීමනාව වෙනස් වී ඇත. නව එකතුව බලන්න.',
      'சலுகை மாறிவிட்டது. புதிய மொத்தத்தைச் சரிபார்க்கவும்.',
    ),
  )
}
function checkout() {
  if (!count()) return cart()
  if (Member.block('checkout', checkout)) return
  const c = site.club,
    addresses = get('addresses', []),
    selection = JSON.stringify(bag),
    total = sum() - (discountFor(sum())?.discount || 0)
  const fee = c.delivery ? Club.deliveryFee(sum(), c.shipping) : 0
  show(
    check(),
    `<div class="stack"><p>${demo()}</p>${giftCartEntry()}${bagDiscount()}<div id="checkoutView"></div></div>`,
  )
  const container = $('checkoutView')
  window.BimViews.checkout({
    lang,
    basket:{...bag},subtotal:sum(),
    addresses,
    referral: params.get('ref') || '',
    slots: [c.slot1, c.slot2, c.slot3].filter(Boolean),
    earliest: Club.day(c.sameday ? 0 : 1),
    zone: c.zone?.[lang] || c.zone?.[0] || site.brand,
    total,
    fee,
    delivery: c.delivery,
    allowPickup: !!c.pickup,
    currency: money,
    submit: async (v) => {
      if (isPreview || !count() || !(await Member.verify(true)) || !container.isConnected || !dlg.open)
        return false
      if (selection !== JSON.stringify(bag)) {
        cart()
        toast(t('Bag updated. Please review.', 'මල්ල වෙනස් වී ඇත. පරීක්ෂා කරන්න.', 'பை மாறிவிட்டது. சரிபார்க்கவும்.'))
        return false
      }
      if (total !== sum() - (discountFor(sum())?.discount || 0)) {
        pricesUpdated()
        checkout()
        return false
      }
      const chosen=v.coupon?coupon(v.coupon,bag,sum(),sum()-total):undefined
      if(v.coupon&&(!chosen||chosen.discount!==v.saving))return false
      const { payment, redeem, referral, credit, address, date, slot } = v
      const o = {
        id: 'BK-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
        items: bag,
        names: orderCaptions(bag),
        promo: chosen||saveDeal(discountFor(sum())),
        amount: (chosen?sum()-chosen.discount:total) + v.fee,
        delivery: { address, date, slot, fee: v.fee },
        shipping: v.pickup ? 1 : 0,
        assist:v.assist,
        pickupSite:v.pickupSite||undefined,
        stage: payment.method === 'Transfer' ? 0 : 1,
        payment,
        cardId: v.cardId,
        cardAmount: v.cardAmount,
        redeem,
        referral,
        credit,
      }
      if (!(await BK.write('orders', [o, ...get('orders', [])], false, true))) return false
      if (
        !v.pickup &&
        v.save &&
        addresses.length < 8 &&
        !addresses.some((a) => a.toLowerCase() === address.toLowerCase())
      )
        set('addresses', [...addresses, address])
      Club.metric('checkout')
      if(!chosen)usedDeal(o.promo)
      storefrontAppState.bag = {}
      $('count').textContent = String(count())
      Customer.open('orders')
      return true
    },
  })
}

export { add, cart, pricesUpdated, stages, check, checkout, bagDiscount }
