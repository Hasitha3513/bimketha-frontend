import type { Order, Basket, Recipient, GiftDraft } from '../storefront/model'
import { BK, site, SiteModel } from '../storefront/core'
import {
  custom,
  artSrc,
  discountFor,
  dealLine,
  isPreview,
  saveDeal,
  usedDeal,
} from '../storefront/sections'
import {
  t,
  b,
  set,
  count,
  lang,
  P,
  bag,
  $,
  tr,
  icon,
  C,
  esc,
  money,
  N,
  dlg,
  paused,
  show,
  get,
  orderCaptions,
  storefrontAppState,
  demo,
} from '../storefront/start'
import { Member } from '../account/membership'
import { units } from '../catalog/details'
import { Club } from '../explore/club'
import { Flash } from '../promotions/flash'
import { arrowArt } from '../home/reserve'
import { pricesUpdated, stages } from '../cart/checkout'
// The shop has its own appearance preference. Admin retains its independent settings.
const requestedTheme = new URLSearchParams(location.search).get('theme') || ''
let shopNight =
  (['dark', 'light'].includes(requestedTheme) ? requestedTheme : BK.get('theme', site.theme)) === 'dark'
if (SiteModel.preview) shopNight = requestedTheme === 'dark'
else if (['dark', 'light'].includes(requestedTheme)) BK.set('theme', requestedTheme)
const giftArt =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C4 8 4 3 7.4 3 10 3 11 6 12 8c1-2 2-5 4.6-5C20 3 20 8 12 8Z"/></svg>'
const moonArt =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14ZM18 3v5m-2.5-2.5h5"/></svg>'
const sunArt =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.25"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2 2m11.6 11.6 2 2m0-15.6-2 2M6.2 17.8l-2 2"/></svg>'
const giftTitle = () => custom(site.giftLabel, t('Send a gift', 'තෑග්ගක් යවන්න', 'பரிசு அனுப்புக'))
const giftEntry = (cls = '') =>
  !site.gifts ? '' : b((cls ? giftArt : '') + giftTitle(), 'openGift()', cls)
const modeLabel = () =>
  shopNight ? t('Light mode', 'ආලෝක මාදිලිය', 'ஒளி முறை') : t('Dark mode', 'අඳුරු මාදිලිය', 'இருள் முறை')
const modeControl = () => b(shopNight ? sunArt : moonArt, 'toggleTheme()', 'shopTheme', modeLabel())
const giftTools = () =>
  (site.gifts ? b(giftArt, 'openGift()', 'giftQuick', giftTitle()) : '') +
  (site.showTheme ? modeControl() : '')
function refreshTheme() {
  document.documentElement.dataset.shop = shopNight ? 'night' : 'day'
  document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!.content = shopNight
    ? '#08161d'
    : '#071f16'
  document.querySelectorAll<HTMLElement>('.shopTheme').forEach((e) => {
    e.innerHTML = shopNight ? sunArt : moonArt
    e.title = modeLabel()
    e.setAttribute('aria-label', modeLabel())
  })
}
function toggleTheme() {
  shopNight = !shopNight
  set('theme', shopNight ? 'dark' : 'light')
  refreshTheme()
  if (requestedTheme) {
    const u = new URL(location.href)
    u.searchParams.delete('theme')
    history.replaceState(null, '', u)
  }
}
const giftProduct = (i: number) =>
  !site.gifts
    ? ''
    : b(
        giftArt + t('Add to a gift', 'තෑග්ගට එක් කරන්න', 'பரிசில் சேர்க்க'),
        'openGift(' + i + ')',
        'giftLink',
      )
const giftCartEntry = () =>
  !site.gifts
    ? ''
    : count()
      ? b(
          giftArt + t('Send these items as a gift', 'මේවා තෑග්ගක් ලෙස යවන්න', 'இவற்றைப் பரிசாக அனுப்புக'),
          "openGift('bag')",
          'giftLink wide',
        )
      : giftEntry('giftLink wide')
const giftKind = (k: string) =>
  k === 'hamper'
    ? t('Hamper', 'තෑගි කූඩය', 'பரிசுக் கூடை')
    : t('Gift pack', 'තෑගි පෙට්ටිය', 'பரிசுப் பெட்டி')
const giftKinds = ['giftpack', 'hamper']
// Sample LKR charges for this prototype. Snapshot them with each order.
const giftRates: Record<string, number> = {
  giftpack: site.giftpack,
  hamper: site.hamper,
  delivery: site.delivery,
}
const wrapArt = (key: string) => artSrc(key === 'giftpack' ? site.packPhoto : site.basketPhoto)
const gTotalLabel = () => t('Total', 'මුළු මුදල', 'மொத்தம்')
const gCostLabel = () => t('Delivery', 'බෙදාහැරීම', 'விநியோகம்')
const gDateLabel = () => t('Preferred delivery date', 'ලැබිය යුතු දිනය', 'விருப்ப விநியோகத் தேதி')
const gMessageLabel = () => t('Gift message', 'සුබ පැතුම', 'வாழ்த்துச் செய்தி')
const gBackLabel = () => t('Back', 'ආපසු', 'பின்')
const gFromLabel = () => t('From', 'යවන්නා', 'அனுப்புபவர்')
const gNoPrices = () =>
  t(
    'No prices or invoice inside the gift.',
    'තෑග්ග සමඟ මිල ගණන් හෝ බිල්පත යවන්නේ නැහැ.',
    'பரிசில் விலை அல்லது விலைப்பட்டியல் சேர்க்கப்படாது.',
  )
const gSample = () =>
  t(
    'Use sample details only. Demo orders are saved to your account. No real payment or delivery.',
    'ආදර්ශ තොරතුරු පමණක් යොදන්න. ඇණවුම ගිණුමේ සුරැකේ. සැබෑ ගෙවීමක් හෝ බෙදාහැරීමක් සිදු නොවේ.',
    'மாதிரி விவரங்களை மட்டும் பயன்படுத்தவும். ஆர்டர் உங்கள் கணக்கில் சேமிக்கப்படும். உண்மையான கட்டணம் அல்லது விநியோகம் இல்லை.',
  )
const gItemsLabel = () => t('Products', 'නිෂ්පාදන', 'பொருட்கள்')
const tomorrowLK = () => new Date(Date.now() + (24 + 5.5) * 3600000).toISOString().slice(0, 10)
const gFmtDate = (v: string) =>
  new Date(v + 'T12:00:00Z').toLocaleDateString(['en-GB', 'si-LK', 'ta-LK'][lang], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Colombo',
  })
const gSelection = (items: Basket) =>
  Object.fromEntries(
    Object.entries(items || {}).filter(([i, n]) => P[+i]?.price && Number.isSafeInteger(n) && n > 0),
  )
function giftInitial(): GiftDraft {
  const old = BK.get<Partial<GiftDraft>>('giftDraft', {})
  return {
    kind: old.kind === 'hamper' ? 'hamper' : 'giftpack',
    items: gSelection(old.items || {}),
    source: gSelection(old.source || {}),
    design: old.design,
    slot: site.club.delivery ? site.club.slot1 : null,
    recipient: {},
    pay: 0,
  }
}
let gOrder: GiftDraft,
  gBusy = false
function gSave() {
  // Unsubmitted addresses, names, messages and phone numbers stay in memory.
  const { kind, items, source } = gOrder
  set('giftDraft', { kind, items, source, design: gOrder.design })
}
function openGift(start?: number | 'bag') {
  if (Member.block('designer', () => openGift(start))) return
  if (!gOrder) gOrder = giftInitial()
  if (!gOrder.slot && site.club.delivery) gOrder.slot = site.club.slot1
  if (start === 'bag' && count()) {
    gOrder.items = { ...bag }
    gOrder.source = { ...bag }
  } else if (typeof start === 'number' && Number.isInteger(start) && P[start]) {
    gOrder.items[start] = (gOrder.items[start] || 0) + units
  }
  gSave()
  giftStep(0)
}
function gPrices() {
  const lines = Object.entries(gOrder.items)
  const copies = 1 + (gOrder.others?.length || 0)
  const qty = lines.reduce((a, [i, n]) => a + n, 0) * copies,
    goods = lines.reduce((a, [i, n]) => a + P[+i].price * n, 0) * copies
  const wrapping = giftRates[gOrder.kind] * copies,
    delivery = Club.deliveryFee(goods / copies, giftRates.delivery) * copies
  const deal = discountFor(goods, qty, gOrder.items, copies)
  return {
    copies,
    goods,
    qty,
    wrapping,
    delivery,
    deal,
    total: goods + wrapping + delivery - (deal?.discount || 0),
  }
}
function gChange(i: number, n: number) {
  if (!P[+i]) return
  const q = (gOrder.items[i] || 0) + n
  if (q <= 0) delete gOrder.items[i]
  else gOrder.items[i] = q
  gSave()
  const row = $('gQ' + i)
  if (row) {
    row.innerHTML = gCounter(i)
    row.closest('.gitem')!.classList.toggle('chosen', q > 0)
  }
  gRefresh()
}
function gPick(kind: string) {
  gOrder.kind = kind
  gSave()
  for (const key of giftKinds) $('g' + key).setAttribute('aria-pressed', String(key === kind))
  gRefresh()
}
function gCounter(i: number) {
  const q = gOrder.items[i] || 0,
    label = tr(P[+i].name)
  return (
    (q
      ? b(
          icon('minus'),
          'gChange(' + i + ',-1)',
          'gminus',
          t('Decrease', 'අඩු කරන්න', 'குறைக்க') + ' · ' + label,
        ) +
        '<b>' +
        q +
        '</b>'
      : '') +
    b(icon('plus'), 'gChange(' + i + ',1)', 'gplus', t('Add', 'එක් කරන්න', 'சேர்க்க') + ' · ' + label)
  )
}
function gProductList(term = '') {
  const ids = P.map((_, i) => i).filter(
    (i) =>
      !P[+i].hidden &&
      [...P[+i].name, ...C[P[+i].cat]].join(' ').toLowerCase().includes(term.toLowerCase().trim()),
  )
  return (
    ids
      .map(
        (i) =>
          `<div draggable="${!!site.club.designer}" ondragstart="event.dataTransfer.setData(\x27text/plain\x27,\x27${i}\x27)" class="gitem ${gOrder.items[i] ? 'chosen' : ''}"><img alt="" src="${P[+i].img}" loading="lazy"><div class="gitemname">${tr(P[+i].name)}<small>${esc(P[+i].size)} &nbsp; · &nbsp; ${Flash.price(i)}</small></div><div class="gcounter" id="gQ${i}">${gCounter(i)}</div></div>`,
      )
      .join('') || t('No matching products', 'ගැළපෙන නිෂ්පාදන නැහැ', 'பொருத்தமான பொருட்கள் இல்லை')
  )
}
function gBuild() {
  return `<div class="grow"><h3>${t('Choose the packaging', 'ඇසුරුම තෝරන්න', 'பொதியைத் தேர்ந்தெடுக்கவும்')}</h3></div>
 <div class="gwraps">${giftKinds.map((key) => `<button id="g${key}" aria-pressed="${gOrder.kind === key}" onclick="gPick('${key}')"><img src="${wrapArt(key)}" alt=""><span>${giftKind(key)}<small>${money(giftRates[key])}</small></span><i>${icon('check')}</i></button>`).join('')}</div>
 ${Club.designer()}${site.club.designer ? '<div id="ccMini">' + Club.giftArtLive() + '</div>' : ''}<div class="grow gadd"><h3>${t('Fill your gift', 'නිෂ්පාදන තෝරන්න', 'பரிசில் சேர்க்கவும்')}</h3><label>${icon('search')}<input id="gLookup" type="search" aria-label="${N()[5]}" placeholder="${N()[5]}" oninput="$('gProducts').innerHTML=gProductList(this.value)"></label></div>
 <div id="gProducts">${gProductList()}</div>`
}
function gSummary(step: number) {
  const { copies, goods, qty, wrapping, delivery, total } = gPrices(),
    kind = gOrder.kind
  return `${site.club.designer ? Club.giftArtLive() : `<figure class="gphoto"><img src="${wrapArt(kind)}" alt="${giftKind(kind)}"><figcaption>${t('Packaging example', 'ඇසුරුම් ආදර්ශය', 'மாதிரிப் பொதி')}</figcaption></figure>`}
 <div class="gsummarybody"><div class="grow"><h3>${giftKind(kind)} <span>· ${qty}</span></h3>${qty ? b(step === 0 ? t('Clear', 'හිස් කරන්න', 'அழி') : t('Edit', 'වෙනස් කරන්න', 'மாற்றுக'), step === 0 ? 'gClear()' : 'giftStep(0)', 'gtext') : ''}</div>
 ${copies > 1 ? '<strong>' + copies + ' × ' + giftKind(kind) + '</strong>' : ''}<div class="gcontents">${
   qty
     ? Object.entries(gOrder.items)
         .map(
           ([i, n]) =>
             `<div class="grow"><span>${tr(P[+i].name)} × ${n * copies}</span><span>${money(P[+i].price * n * copies)}</span>${step === 0 ? b(icon('close'), 'gChange(' + i + ',-' + n + ')', 'gremove', t('Remove', 'ඉවත් කරන්න', 'நீக்கு') + ' · ' + tr(P[+i].name)) : ''}</div>`,
         )
         .join('')
     : t(
         'Add their favourites using the + buttons.',
         '+ බොත්තමෙන් කැමති දේ එක් කරන්න.',
         '+ பொத்தானால் பொருட்களைச் சேர்க்கவும்.',
       )
 }</div>
 <div class="gfees"><div class="grow"><span>${gItemsLabel()}</span>${money(goods)}</div>${dealLine(discountFor(goods, qty, gOrder.items, copies))}
 <div class="grow"><span>${t('Packaging', 'ඇසුරුම', 'பொதி')}</span>${money(wrapping)}</div>
 <div class="grow"><span>${gCostLabel()}</span>${money(delivery)}</div></div>
 <div class="grow gtotal"><strong>${gTotalLabel()}</strong><strong>${money(total)}</strong></div>
 <small>${step === 0 ? t('Sample prices including packaging and delivery.', 'ඇසුරුම් හා ප්‍රවාහන ගාස්තු සහිත ආදර්ශ මිල ගණන්.', 'பொதி மற்றும் விநியோகம் உட்பட மாதிரி விலைகள்.') : gNoPrices()}</small></div>`
}
function gClear() {
  gOrder.items = {}
  gOrder.source = {}
  gSave()
  $('gProducts').innerHTML = gProductList($('gLookup').value)
  gRefresh()
}
function gJumpSummary() {
  const summary = $('gSummary'),
    content = dlg.querySelector<HTMLElement>('.gcols')!
  if (innerWidth <= 760)
    content.scrollTo({
      top:
        content.scrollTop > 0 &&
        summary.getBoundingClientRect().top < content.getBoundingClientRect().bottom - 30
          ? 0
          : dlg.querySelector<HTMLElement>('.gmain')!.offsetHeight,
      behavior: paused ? 'instant' : 'smooth',
    })
  else
    summary.scrollTo({
      top: summary.scrollTop ? 0 : summary.scrollHeight,
      behavior: paused ? 'instant' : 'smooth',
    })
}
function gRefresh() {
  const { qty, total } = gPrices()
  $('gSummary').innerHTML = gSummary(0)
  if ($('ccMini')) $('ccMini').innerHTML = Club.giftArtLive()
  $('gNext').disabled = !qty
  $('gLive').textContent = gTotalLabel() + ' · ' + money(total)
}
function gFields(): Record<string, [string, number]> {
  return {
    name: [t('Recipient name', 'ලබන්නාගේ නම', 'பெறுநர் பெயர்'), 80],
    phone: [t('Recipient phone', 'ලබන්නාගේ දුරකථන අංකය', 'பெறுநர் தொலைபேசி எண்'), 22],
    address: [
      t('House number, street and area', 'නිවසේ අංකය, වීදිය සහ ප්‍රදේශය', 'வீட்டு எண், தெரு மற்றும் பகுதி'),
      200,
    ],
    city: [t('Town or city', 'නගරය', 'நகரம்'), 70],
    postcode: [t('Postal code', 'තැපැල් කේතය', 'அஞ்சல் குறியீடு'), 5],
    date: [gDateLabel(), 10],
    from: [t('Your name', 'ඔබේ නම', 'உங்கள் பெயர்'), 80],
    message: [gMessageLabel(), 240],
    note: [t('Delivery instructions', 'බෙදාහැරීම සඳහා උපදෙස්', 'விநியோக வழிமுறைகள்'), 180],
  }
}
function gDelivery() {
  const fields = gFields(),
    r = gOrder.recipient
  const field = (key: string) => {
    const [label, len] = fields[key],
      opt = ['note', 'message', 'postcode'].includes(key)
    const attr = `id="g-${key}" name="${key}" autocomplete="off" maxlength="${len}" ${opt ? '' : 'required'} oninput="this.setCustomValidity('');gOrder.recipient[this.name]=this.value"`
    const value = esc(r[key] || '')
    return `<label class="gf-${key}">${label} ${opt ? '<small>(' + t('optional', 'අවශ්‍ය නම්', 'விருப்பம்') + ')</small>' : ''}
  ${['note', 'message'].includes(key) ? `<textarea rows="2" ${attr}>${value}</textarea>` : `<input ${attr} type="${key === 'date' ? 'date' : key === 'phone' ? 'tel' : 'text'}" ${key === 'date' ? 'min="' + tomorrowLK() + '"' : key === 'postcode' ? 'inputmode="numeric"' : key === 'phone' ? 'placeholder="07X XXX XXXX"' : ''} value="${value}">`}</label>`
  }
  return `<form id="gAddress" onsubmit="event.preventDefault();gProceed()" novalidate>
 <div class="grow"><h3>${t('Delivery in Sri Lanka', 'ශ්‍රී ලංකාව තුළ බෙදාහැරීම', 'இலங்கையில் விநியோகம்')}</h3><button class="gtext" type="button" onclick="gExample()">${t('Use sample details', 'ආදර්ශ දත්ත යොදන්න', 'மாதிரி விவரங்கள்')}</button></div>
 <p class="ginfo">${gSample()}</p><div class="gfields">${['name', 'phone', 'address', 'city', 'postcode', 'date', 'from', 'message', 'note'].map(field).join('')}</div>
 ${Club.giftExtra()}<p class="ginfo">${gNoPrices()}</p></form>`
}
function gExample() {
  const values = {
    name: 'A. Sample',
    phone: '077 000 0000',
    address: '12, Sample Lane',
    city: 'Colombo',
    postcode: '00100',
    date: tomorrowLK(),
    from: 'N. Sample',
    message: t(
      'Happy birthday! Enjoy a little taste of home.',
      'සුබ උපන් දිනයක්! ගෙදර රස මතක් වෙන්න පුංචි තෑග්ගක්.',
      'இனிய பிறந்தநாள் வாழ்த்துகள்! அன்புடன் ஒரு சிறு பரிசு.',
    ),
    note: '',
  }
  for (const [key, v] of Object.entries(values)) {
    const el = $('g-' + key)
    if (!el.value) {
      el.value = v
      el.setCustomValidity('')
      gOrder.recipient[key] = v
    }
  }
}
function gValidate(key: string, v: string) {
  if (!['note', 'message', 'postcode'].includes(key) && !v)
    return t('Please fill in this field.', 'මෙම කොටස පුරවන්න.', 'இந்தப் புலத்தை நிரப்பவும்.')
  if (key === 'phone' && !/^(?:0|\+94)[1-9]\d{8}$/.test(v.replace(/[\s()-]/g, '')))
    return t(
      'Enter a Sri Lankan number starting with 0 or +94.',
      '0 හෝ +94 න් ඇරඹෙන ශ්‍රී ලංකා අංකයක් ඇතුළත් කරන්න.',
      '0 அல்லது +94 இல் தொடங்கும் இலங்கை எண்ணை உள்ளிடவும்.',
    )
  if (key === 'date' && (!/^\d{4}-\d\d-\d\d$/.test(v) || v < tomorrowLK()))
    return t(
      'Choose tomorrow or a later date.',
      'හෙට හෝ ඊට පසු දිනයක් තෝරන්න.',
      'நாளை அல்லது அதற்குப் பிந்தைய தேதியைத் தேர்ந்தெடுக்கவும்.',
    )
  if (key === 'postcode' && v && !/^\d{5}$/.test(v))
    return t(
      'Enter 5 digits or leave this blank.',
      'ඉලක්කම් 5ක් යොදන්න හෝ හිස්ව තබන්න.',
      '5 இலக்கங்களை உள்ளிடவும் அல்லது காலியாக விடவும்.',
    )
  if (['name', 'city', 'from', 'address'].includes(key) && !/[\p{L}]/u.test(v))
    return t('Please include a name in this field.', 'මෙහි නම ඇතුළත් කරන්න.', 'பெயரை உள்ளிடவும்.')
  return ''
}
function gProceed() {
  if (Member.block('designer', () => giftStep(1))) return
  const form = $('gAddress')
  if (!form) return
  for (const key of Object.keys(gFields())) {
    const el = $('g-' + key),
      value = el.value.trim()
    gOrder.recipient[key] = value
    el.setCustomValidity(gValidate(key, value))
  }
  if (gOrder.design?.surprise) {
    gOrder.recipient.from = t('Anonymous', 'නිර්නාමික', 'பெயரில்லா')
    $('g-from').setCustomValidity('')
    $('g-from').required = false
  }
  if (!Club.updateGroup()) $('ccGroup').closest('details')!.open = true
  if (!form.reportValidity()) return
  giftStep(2)
}
function gAddressText(r: { address?: string; city?: string; postcode?: string }) {
  return [r.address, r.city, r.postcode, t('Sri Lanka', 'ශ්‍රී ලංකාව', 'இலங்கை')]
    .filter(Boolean)
    .map(esc)
    .join(', ')
}
function gRecipient(r: Partial<import('../orders/fulfillment').Recipient>) {
  return `<div class="gRecipient"><strong>${esc(r.name)}</strong><p>${esc(r.phone)}</p><p>${gAddressText(r)}</p>
 <p>${gDateLabel()} · ${gFmtDate(r.date || '')}</p>
 ${r.note ? `<p>${gFields().note[0]} · ${esc(r.note)}</p>` : ''}
 <div class="gCard">${icon('leaf')}${r.message ? `<p>${esc(r.message)}</p>` : ''}<b>${gFromLabel()} · ${esc(r.from)}</b></div></div>`
}
function gReview() {
  return `<div class="grow"><h3>${t('Deliver to', 'ලබන්නා', 'பெறுநர்')}</h3>${b(t('Edit', 'වෙනස් කරන්න', 'மாற்றுக'), 'giftStep(1)', 'gtext')}</div>
 ${gRecipient(gOrder.recipient)}${Club.addresses(gOrder.others)}${Club.giftReview()}
 <label class="gpayment">${t('Payment method', 'ගෙවීමේ ක්‍රමය', 'கட்டண முறை')}
 <select id="gPay" onchange="gOrder.pay=this.selectedIndex;$('gBank').hidden=!gOrder.pay"><option>${t('Online payment', 'මාර්ගගත ගෙවීම', 'இணையக் கட்டணம்')}</option><option ${gOrder.pay ? 'selected' : ''}>${t('Bank transfer', 'බැංකු හුවමාරුව', 'வங்கிப் பரிமாற்றம்')}</option></select></label>
 <p id="gBank" ${gOrder.pay ? '' : 'hidden'}>${t('Sample bank slip attached', 'ආදර්ශ බැංකු රිසිට්පත අමුණා ඇත', 'மாதிரி வங்கி ரசீது இணைக்கப்பட்டது')} · BK-081</p>
 <p class="ginfo">${gSample()}</p>
 `
}
function giftStep(step: number) {
  if (Member.block('designer', () => giftStep(step))) return
  if (!gOrder) gOrder = giftInitial()
  if (!gOrder.slot && site.club.delivery) gOrder.slot = site.club.slot1
  const prices = gPrices()
  if (step && !prices.qty) step = 0
  if (step === 2 && Object.keys(gFields()).some((k) => gValidate(k, gOrder.recipient[k] || ''))) step = 1
  if (step === 2) gOrder.reviewedTotal = prices.total
  const steps = [t('Build', 'තේරීම', 'தேர்வு'), gCostLabel(), t('Review', 'තහවුරු කිරීම', 'சரிபார்ப்பு')]
  const labels = [
    t('Delivery details', 'ලිපිනය ඇතුළත් කරන්න', 'விநியோக விவரங்கள்'),
    t('Review gift', 'තෑග්ග බලන්න', 'பரிசைச் சரிபார்'),
    t('Place demo gift order', 'ආදර්ශ ඇණවුම යවන්න', 'மாதிரி ஆர்டர் செய்க'),
  ]
  const actions = ['giftStep(1)', 'gProceed()', 'gPlace()']
  const tabs = steps
    .map(
      (s, i) =>
        `<button ${i >= step ? 'disabled' : ''} class="${i === step ? 'now' : ''}" onclick="giftStep(${i})"><i>${i < step ? icon('check') : i + 1}</i>${s}</button>`,
    )
    .join('')
  const view = [gBuild, gDelivery, gReview][step]()
  const caption = `<span class="gTitle">${giftArt}${giftTitle()}</span>`
  show(
    caption,
    `<div class="gsteps">${tabs}</div>
 <div class="gcols"><section class="gmain">${view}</section>
 <aside id="gSummary">${gSummary(step)}</aside></div>
 <div class="gbottom">${step ? b(icon('prev') + gBackLabel(), 'giftStep(' + (step - 1) + ')', 'gback') : ''}
 <button type="button" class="gsummaryJump" onclick="gJumpSummary()"><span id="gLive" aria-live="polite">${gTotalLabel()} · ${money(prices.total)}</span>${icon('down')}</button>
 <button id="gNext" class="primary" onclick="${actions[step]}" ${!prices.qty ? 'disabled' : ''}>${labels[step]}${arrowArt}</button></div>`,
    'gstudio gstep' + step,
  )
  if (step === 1 && gOrder.design?.surprise) {
    $('g-from').closest('label')!.hidden = true
    $('g-from').required = false
  }
  if (!site.showTheme) return
  dlg.querySelector<HTMLElement>('.dhead h3')!.insertAdjacentHTML('afterend', modeControl())
  dlg.querySelector<HTMLElement>('.dhead .shopTheme')!.title = modeLabel()
}
async function gPlace() {
  if (isPreview || !gOrder || gBusy || !gPrices().qty) return
  if (Member.block('designer', () => giftStep(2))) return
  const btn = $('gNext'),
    current = gOrder
  if (!btn || btn.disabled) return
  btn.disabled = true
  const valid = await Member.verify(true)
  btn.disabled = false
  if (!valid || !btn.isConnected || !dlg.open || gOrder !== current || gBusy) return
  if (Object.keys(gFields()).some((k) => gValidate(k, gOrder.recipient[k] || ''))) return giftStep(1)
  if (gOrder.reviewedTotal !== gPrices().total) {
    pricesUpdated()
    return giftStep(2)
  }
  gBusy = true
  const prices = gPrices(),
    orders = get('orders', [])
  const { kind, recipient, pay, source, items } = gOrder
  const o = {
    id: 'BK-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
    items: Object.fromEntries(Object.entries(items).map(([i, n]) => [i, n * prices.copies])),
    names: orderCaptions(items),
    amount: prices.total,
    promo: saveDeal(prices.deal),
    shipping: 0,
    stage: pay ? 0 : 1,
    gift: {
      kind,
      others: gOrder.others,
      slot: gOrder.slot,
      design: gOrder.design,
      attachment: gOrder.attachment,
      recipient: { ...recipient, name: recipient.name, address: recipient.address, city: recipient.city },
      payment: pay,
      packaging: prices.wrapping,
      delivery: prices.delivery,
    },
  }
  orders.unshift(o)
  if (!(await BK.write('orders', orders))) {
    gBusy = false
    return alert(
      t(
        'Storage unavailable. Your gift was not submitted.',
        'සුරැකීමට නොහැක. ඇණවුම යවා නැත.',
        'சேமிக்க முடியவில்லை. பரிசு ஆர்டர் பதிவாகவில்லை.',
      ),
    )
  }
  // Only items explicitly transferred from the shopping bag leave it on checkout.
  if (Object.keys(source).length) {
    storefrontAppState.bag = get('bag', bag)
    for (const [id, q] of Object.entries(source)) {
      if (!bag[id] || !items[id]) continue
      bag[id] -= Math.min(items[id], q)
      if (bag[id] <= 0) delete bag[id]
    }
    set('bag', bag)
    $('count').textContent = String(count())
  }
  Club.metric('gift')
  usedDeal(o.promo)
  giftingGiftingState.clearGift()
  set('giftDraft', null)
  gBusy = false
  show(
    t('Gift order saved', 'තෑගි ඇණවුම සුරැකුණා', 'பரிசு ஆர்டர் சேமிக்கப்பட்டது'),
    `<div class="stack gdone">
 <img src="${wrapArt(kind)}" alt=""><h3>${esc(o.id)} · ${giftKind(kind)}</h3>
 <div class="grow"><strong>${stages()[o.stage]}</strong>${money(o.amount)}</div>
 ${gRecipient(recipient)}<small>${demo()}</small>
 ${b(t('View my orders', 'මගේ ඇණවුම් බලන්න', 'என் ஆர்டர்கள்'), "Customer.open('orders')", 'primary')}${b(giftTitle(), 'openGift()', 'filter')}</div>`,
  )
}
function giftTracking(o: Order) {
  const g = o.gift
  if (!g) return ''
  const r = g.recipient
  return `<details class="gtrack"><summary>${giftArt} ${t('Gift for', 'තෑග්ග ලබන්නේ', 'பரிசு பெறுபவர்')} · ${esc(r.name)}</summary>
 ${gRecipient(r)}${Club.addresses(g.others)}${Club.giftReview(g.design, g.attachment, g.slot)}
 <div class="grow"><span>${giftKind(g.kind)}</span>${money(g.packaging || 0)}</div>
 <div class="grow"><span>${gCostLabel()}</span>${money(g.delivery || 0)}</div>
 <small>${gNoPrices()}</small></details>`
}

const giftingGiftingState = {
  clearGift() {
    gOrder = giftInitial()
  },
  get gOrder() {
    return gOrder
  },
  set gOrder(v: typeof gOrder) {
    gOrder = v
  },
  get shopNight() {
    return shopNight
  },
  set shopNight(v: typeof shopNight) {
    shopNight = v
  },
}

export {
  giftEntry,
  giftTools,
  giftTitle,
  giftArt,
  giftStep,
  openGift,
  giftingGiftingState,
  giftRates,
  giftKind,
  gBackLabel,
  gOrder,
  gSave,
  gRefresh,
  gChange,
  gValidate,
  gFields,
  gSummary,
  gTotalLabel,
  gPrices,
  gAddressText,
  tomorrowLK,
  gCostLabel,
  gDateLabel,
  giftTracking,
  wrapArt,
  shopNight,
  toggleTheme,
  refreshTheme,
  giftProduct,
  giftCartEntry,
  requestedTheme,
  moonArt,
  sunArt,
  modeLabel,
  modeControl,
  giftKinds,
  gMessageLabel,
  gFromLabel,
  gNoPrices,
  gSample,
  gItemsLabel,
  gFmtDate,
  gSelection,
  giftInitial,
  gBusy,
  gPick,
  gCounter,
  gProductList,
  gBuild,
  gClear,
  gJumpSummary,
  gDelivery,
  gExample,
  gProceed,
  gRecipient,
  gReview,
  gPlace,
}
