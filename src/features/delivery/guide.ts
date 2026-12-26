import { orderStatus } from '../orders/status'
import type { Order } from '../storefront/model'
import { opts, c, s, F, day, line, openBox, L, action, bagBtn, art, save } from '../explore/club'
import { esc, $, sum, get, tr, money, toast, set, lang, icon, dlg, P } from '../storefront/start'
import { deliveryFee } from '../rewards/rewards'
import { tomorrowLK, gCostLabel, gDateLabel, gTotalLabel, gAddressText } from '../gifting/hamper'
import { Member } from '../account/membership'
import { discountFor } from '../storefront/sections'
import { stages, add, cart } from '../cart/checkout'
import { places } from '../partners/enrol'
import { BK } from '../storefront/core'
const slotOpts = (v?: string | null) =>
  opts(
    [c.slot1, c.slot2, c.slot3].filter(Boolean).map((x) => [x, esc(x)]),
    v || '',
  )
const collect = () => s('Collect in store', 'වෙළඳසැලෙන් ලබාගන්න', 'கடையில் பெறுக')
const addressName = () => s('Delivery address', 'බෙදාහැරීමේ ලිපිනය', 'விநியோக முகவரி')
const fee = () => (F('delivery') && !$('shipping')?.selectedIndex ? deliveryFee(sum(), c.shipping) : 0)
const earliest = () => (c.sameday ? day() : tomorrowLK())
function shipping() {
  const book = Member.active() ? get('addresses', []) : []
  return `<div class="ccStack"><label>${gCostLabel()}<select id="shipping" data-shop-change="shipping"><option>${s('Home delivery', 'නිවසට ගෙන්වා ගන්න', 'வீட்டு விநியோகம்')}</option>${c.pickup ? '<option>' + collect() + ' · ' + tr(c.zone) + '</option>' : ''}</select></label>
   <div id="ccAddr"><label>${addressName()}<input id="ccStreet" maxlength="150" list="ccAddresses" required value="${esc(book[0] || '')}" placeholder="${s('Sample address only', 'ආදර්ශ ලිපිනයක් පමණි', 'மாதிரி முகவரி மட்டும்')}"></label><datalist id="ccAddresses">${book.map((x) => `<option value="${esc(x)}"></option>`).join('')}</datalist><label class="ccCheck"><input id="ccKeep" type="checkbox">${s('Save address to my account', 'ලිපිනය මගේ ගිණුමේ සුරකින්න', 'முகவரியை எனது கணக்கில் சேமி')}</label></div>
   <div class="ccRow"><label>${gDateLabel()}<input id="ccDay" type="date" min="${earliest()}" value="${earliest()}" required></label><label>${s('Time slot', 'වේලාව', 'நேரம்')}<select id="ccSlot">${slotOpts()}</select></label></div></div>`
}
function shipSummary() {
  return (
    line(gCostLabel(), money(fee())) +
    line(gTotalLabel(), money(sum() - (discountFor(sum())?.discount || 0) + fee()))
  )
}
function shipChange() {
  $('ccAddr').hidden = !!$('shipping').selectedIndex
  $('ccNet').innerHTML = shipSummary()
}
function address() {
  if (!Member.active()) return null
  if (!F('delivery')) return {}
  const pick = $('shipping').selectedIndex,
    street = $('ccStreet')
  if (!pick) {
    street.setCustomValidity(street.value.trim().length >= 4 ? '' : addressName())
    if (!street.reportValidity()) return null
  }
  if (!$('ccDay').reportValidity()) return null
  if (!pick && $('ccKeep').checked) {
    const list = get('addresses', []),
      a = street.value.trim()
    if (!list.some((x) => x.toLowerCase() === a.toLowerCase())) {
      if (list.length >= 8) {
        toast(
          s(
            'Address book full. Uncheck Save to continue.',
            'ලිපින 8 ම පිරී ඇත. සුරැකීම ඉවත් කරන්න.',
            'முகவரி பட்டியல் நிரம்பியது. சேமிப்பை நீக்கவும்.',
          ),
        )
        return null
      }
      set('addresses', [...list, a])
    }
  }
  return {
    date: $('ccDay').value,
    slot: $('ccSlot').value,
    address: pick ? c.zone[lang] || c.zone[0] : street.value.trim(),
    fee: fee(),
  }
}
function delivery(i = 0) {
  if (Member.block('delivery', () => delivery(i))) return
  const orders = get('orders', []),
    o = orders[i]
  if (!o)
    return openBox(
      L('delivery'),
      `<p>${s('No demo orders yet. Try a sample delivery.', 'තවම ඇණවුම් නැහැ. ආදර්ශයක් බලන්න.', 'ஆர்டர்கள் இல்லை. மாதிரியைப் பார்க்கவும்.')}</p>` +
        action(s('View demo tracking', 'ආදර්ශය බලන්න', 'மாதிரியைப் பார்'), 'sample(2)', 'primary') +
        bagBtn(),
    )
  track(o, orders, i)
}
function sample(stage = 2) {
  if (Member.block('delivery', () => sample(stage))) return
  track(
    {
      id: 'BK-DEMO',
      items: {},
      amount: 0,
      stage,
      delivery: { date: tomorrowLK(), slot: c.slot1, address: c.zone[lang] || c.zone[0] },
    },
    [],
    -1,
  )
}
function track(o: Order, orders: Order[], i: number) {
  const status = orderStatus(o, lang)
  if (status.cancelled)
    return openBox(
      L('delivery'),
      '<p>' + esc(o.id) + ' · ' + status.summary + '</p>',
    )
  const r = o.gift?.recipient || o.delivery || {},
    slot = o.gift?.slot || r.slot || '',
    p = [4, 28, 72, 97, 0][o.stage] || 0
  const labels = stages(!!o.shipping).slice(0, 4)
  const place = o.gift ? gAddressText(r) : esc(r.address || places()[o.shipping ?? 0] || '')
  openBox(
    L('delivery'),
    `<small>${s('Demo route · Status updates from the admin order queue.', 'ආදර්ශ මාර්ගයකි · තත්ත්වය Admin මඟින් යාවත්කාලීන වේ.', 'மாதிரி வழி · நிர்வாகி நிலையைப் புதுப்பிப்பார்.')}</small>
   ${
     i >= 0
       ? `<select aria-label="${L('delivery')}" data-shop-change="track">${opts(
           orders.map((x, n) => [n, esc(x.id) + ' · ' + (x.stage === 0 || x.stage === 4 || x.cancellation || x.claim?.state === 'Refunded' ? orderStatus(x, lang).summary : stages(!!x.shipping)[x.stage])]),
           i,
         )}</select>`
       : '<b>BK-DEMO</b>'
   }
   ${
     o.stage === 4
       ? '<b>' + stages()[4] + '</b>'
       : `<div class="ccRoute" style="--prog:${p}%"><div></div><b>${art('delivery')}</b></div>
   <div class="ccTrack">${labels.map((l, n) => `<div class="${n <= o.stage ? 'passed' : ''}">${n <= o.stage ? icon('check') : '○'} ${l}</div>`).join('')}</div>`
   }
   ${line(o.shipping ? collect() : addressName(), place)}${line(gDateLabel(), esc((r.date || '—') + ' · ' + slot))}
   ${i < 0 ? `<div class="ccRow">${labels.map((l, n) => action(l, 'sample(' + n + ')', n === o.stage ? 'primary' : 'ccBtn')).join('')}</div>` : `<div class="ccRow">${action(s('Refresh', 'යාවත්කාලීන කරන්න', 'புதுப்பி'), 'delivery(' + i + ')')}${action(s('Order again', 'නැවත ගන්න', 'மீண்டும் வாங்கு'), 'reorder(' + i + ')')}</div>`}
   ${i >= 0 && o.stage < 2 && o.cancellation?.status !== 'Pending' && r.date ? `<label>${s('Reschedule', 'දිනය වෙනස් කරන්න', 'தேதியை மாற்று')}<input type="date" id="changeDate" min="${o.gift ? tomorrowLK() : earliest()}" required value="${esc(r.date)}"></label><select id="changeTime">${slotOpts(slot)}</select>${action(save(), 'reschedule(' + i + ')')}` : ''}`,
  )
}
async function reschedule(i: number) {
  if (Member.block('delivery', () => delivery(i))) return
  const input = $('changeDate')
  if (!input?.reportValidity() || !(await Member.verify()) || !input.isConnected || !dlg.open) return
  const orders = get('orders', []),
    o = orders[i]
  if (!o || o.stage >= 2) return delivery()
  const r = o.gift?.recipient || o.delivery
  if (!r) return delivery()
  r.date = $('changeDate').value
  ;(o.gift || r)!.slot = $('changeTime').value
  if (await BK.write('orders', orders)) delivery(i)
}
function reorder(i: number) {
  if (Member.block('delivery', () => delivery(i))) return
  const o = get('orders', [])[i]
  if (!o) return
  for (const [j, n] of Object.entries(o.items)) if (P[+j] && !P[+j].hidden) add(+j, n)
  cart()
}

export { delivery, shipping, shipSummary, shipChange, fee, address, sample, reschedule, reorder, slotOpts }
