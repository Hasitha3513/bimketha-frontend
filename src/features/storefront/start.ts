export { bindActions } from './actions'
import type { Basket } from '../storefront/model'
import type { ReactElement } from 'react'
import { visit, closeRoute, restore, switchRouteLanguage } from '../catalog/navigation'
import { parseRoute } from '../catalog/discovery'
import { openLinkedGuide } from '../buying-guides/store'
import { BK, SiteModel, site } from './core'
import { custom, applyWebsite, customMenu, isPreview, beginPromotions } from './sections'
import { reserveHeader, reserveMenu, reserveHero, reserveStore } from '../home/reserve'
import { refreshTheme, openGift } from '../gifting/hamper'
import { Club } from '../explore/club'
import { footer } from './footer'
import { Flash } from '../promotions/flash'
import { Member } from '../account/membership'
import { Customer, customerInbox } from '../account/customer'
import { renderShop } from '../catalog/actions'
import { cart } from '../cart/checkout'
type Control<K extends string> = K extends 'offersBtn'
  ? HTMLButtonElement
  : K extends 'panel' | 'memberGate'
    ? HTMLDialogElement
    : K extends 'shipping' | 'gPay' | 'city'
      ? HTMLSelectElement
      : K extends 'toast' | 'header' | 'store' | 'foot' | 'hero' | 'catalog'
        ? HTMLElement
        : HTMLInputElement
const $ = <K extends string>(id: K) => document.getElementById(id) as Control<K>,
  { get, set, items: P, categories: C, escape: esc } = BK
const params = new URLSearchParams(location.search)
let revealObserver: IntersectionObserver | undefined
let lang = SiteModel.preview ? Number(params.get('lang') || 0) : (parseRoute(new URL(location.href), +get('lang', site.locale))?.lang ?? 0),
  category = -1,
  bag = get('bag', {}),
  likes = get('likes', []),
  paused = !site.motion || get('quiet', false) || matchMedia('(prefers-reduced-motion: reduce)').matches,
  filmTimer: number,
  toastTimer: number
function validBag(contents: Basket) {
  return Object.fromEntries(
    Object.entries(contents).filter(([i, n]) => P[+i] && !P[+i].hidden && Number.isInteger(n) && n > 0),
  )
}
bag = validBag(bag)
likes = likes.filter((i) => P[+i])
const orderCaptions = (items: Basket) => Object.fromEntries(Object.keys(items).map((i) => [i, P[+i].name]))
const t = (...a: string[]) => a[lang],
  tr = (a: string[]) => esc(a[lang] || a[0]),
  money = (x: number) => ['Rs. ', 'රු. ', 'ரூ. '][lang] + x.toLocaleString('en-US'),
  pic = (i: number) => P[+i].img,
  names = ['English', 'සිංහල', 'தமிழ்']
const paths: Record<string, string> = {
  leaf: 'M12 22C12 13 7 9 1 9C1 14 5 19 12 19M12 19C12 11 15 6 23 4C23 12 20 17 12 19M5 13L12 19L19 9',
  globe: 'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M2 12H22M12 2C6 7 6 17 12 22C18 17 18 7 12 2',
  down: 'm6 9 6 6 6-6',
  prev: 'm15 5-7 7 7 7',
  next: 'm9 5 7 7-7 7',
  pause: 'M6 4h3v16H6zM15 4h3v16h-3z',
  play: 'M7 4l12 8-12 8z',
  search: 'M18 10.5a7.5 7.5 0 1 0-15 0 7.5 7.5 0 1 0 15 0M16 16l6 6',
  user: 'M16.3 7a4.3 4.3 0 1 0-8.6 0 4.3 4.3 0 1 0 8.6 0M4 21v-1a8 6 0 0 1 16 0v1z',
  bag: 'M4 7h16l1 14H3L4 7zM8 9V6a4 4 0 1 1 8 0v3',
  heart: 'M12 21 3 12C-3 5 7-1 12 6C17-1 27 5 21 12Z',
  menu: 'M2 5h20M2 12h20M2 19h20',
  close: 'M5 5l14 14M19 5 5 19',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  check: 'm3 12 6 6L21 6',
  pin: 'M12 22S4 14 4 10a8 8 0 1 1 16 0c0 4-8 12-8 12M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
}
const icon = (k: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`,
  b = (s: string, a: string, c = '', label = '') =>
    `<button class="${c}" data-shop-click="${a}" ${label ? 'aria-label="' + label + '"' : ''}>${s}</button>`
const N = () => [
  t('Home', 'මුල් පිටුව', 'முகப்பு'),
  custom(site.shopLabel, t('Shop', 'වෙළඳසැල', 'கடை')),
  custom(site.storyLabel, t('Our story', 'අපේ කතාව', 'எங்கள் கதை')),
  t('Find an outlet', 'අලෙවිසැල්', 'கடைகள்'),
  t('Partner with us', 'අප හා එක්වන්න', 'கூட்டாளராக'),
  t('Search', 'සොයන්න', 'தேடல்'),
  t('My account', 'මගේ ගිණුම', 'என் கணக்கு'),
  t('Shopping bag', 'බඩු මල්ල', 'பை'),
]
const all = () => t('All products', 'සියලු නිෂ්පාදන', 'அனைத்துப் பொருட்களும்'),
  addText = () => t('Add to bag', 'මල්ලට එක් කරන්න', 'பையில் சேர்க்க'),
  wish = () => t('Wishlist', 'ප්‍රියතම දේ', 'விருப்பப் பட்டியல்'),
  demo = () =>
    t(
      'Sample only. No real payment or delivery.',
      'ආදර්ශයක් පමණි. සැබෑ ගෙවීමක් හෝ බෙදාහැරීමක් සිදු නොවේ.',
      'மாதிரி மட்டும். உண்மையான கட்டணம் அல்லது விநியோகம் இல்லை.',
    ),
  empty = () => t('Nothing here yet', 'තවම කිසිවක් නැහැ', 'இன்னும் எதுவும் இல்லை')
const sum = () => Object.entries(bag).reduce((a, [i, n]) => a + P[+i].price * n, 0),
  count = () => Object.values(bag).reduce((a, n) => a + n, 0)
function pop(title: string, id: string, list: string, css = '') {
  return `<div class="pop"><button class="${css}" aria-label="${id === 'language' ? names[lang] : N()[1]}" aria-haspopup="true" aria-expanded="false" data-shop-click="toggle('${id}')">${title}${icon('down')}</button><div hidden class="drop" id="${id}">${list}</div></div>`
}
function dismiss() {
  document.querySelectorAll<HTMLElement>('.drop').forEach((x) => {
    x.hidden = true
    x.previousElementSibling?.setAttribute('aria-expanded', 'false')
  })
}
function toggle(id: string) {
  const open = $(id).hidden
  dismiss()
  $(id).hidden = !open
  $(id).previousElementSibling?.setAttribute('aria-expanded', String(open))
}
document.addEventListener('click', (e) => {
  if (!(e.target as Element).closest('.pop>button')) dismiss()
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') dismiss()
  if (e.key === 'Tab' && dlg.open && !$('memberGate').open) {
    const scope = dlg.querySelector('dialog[open]') || dlg
    const controls = Array.from(scope.querySelectorAll<HTMLElement>(
      'a[href],button:enabled,input:enabled,select:enabled,textarea:enabled,[tabindex]',
    )).filter(el => el.tabIndex >= 0 && el.getClientRects().length)
    const first = controls[0], last = controls.at(-1)
    if (first && last && document.activeElement === (e.shiftKey ? first : last)) {
      e.preventDefault()
      ;(e.shiftKey ? last : first).focus()
    }
  }
})
function header() {
  reserveHeader()
  refreshTheme()
}
function menu() {
  reserveMenu()
  if (site.club.mobile === false || dlg.open)
    dlg
      .querySelector<HTMLElement>('.list')
      ?.insertAdjacentHTML('afterbegin', b(Club.art('discover') + Club.name(), 'Club.home()', 'ccBtn'))
}
function home() {
  shut()
  category = -1
  renderShop()
  visit('home', -1)
  window.scrollTo(0, 0)
}
function switchLang(l: number) {
  if (![0,1,2].includes(l)) return
  switchRouteLanguage(l)
  lang = l
  set('lang', lang)
  void Club.saveCatalog().catch(() => {})
  draw()
  openLocation()
}
function draw(renderCatalog = true) {
  document.documentElement.lang = ['en', 'si', 'ta'][lang]
  $('skipCatalog').textContent = t('Skip to products', 'නිෂ්පාදන වෙත යන්න', 'பொருட்களுக்குச் செல்லவும்')
  header()
  reserveHero()
  reserveStore(renderCatalog)
  footer()
  applyWebsite()
  Club.drawExtra()
  Flash.mount()
  Member.mark()
}

const dlg = $('panel')
let opener: HTMLElement | null
function shut() {
  clearInterval(filmTimer)
  dlg.close()
}
dlg.onclose = () => {
  closeRoute()
  if ($('toast')?.parentElement === dlg) document.body.append($('toast'))
  if (!dlg.open) {
    clearInterval(filmTimer)
    Customer.clear()
    if (!document.querySelector('dialog[open]') && document.activeElement === document.body)
      (opener?.isConnected ? opener : document.querySelector<HTMLElement>('#filters .active, #skipCatalog'))?.focus({preventScroll:true})
    if (dlg.matches('.aAccount,.cuHome,.cuPage')) {
      window.BimViews.closeDialog()
      dlg.replaceChildren()
    }
  }
}
dlg.onclick = (e) => {
  if (e.target === dlg) {
    let r = dlg.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) shut()
  }
}
function show(title: string, body: string | ReactElement, cl = '') {
  if (!dlg.open && document.activeElement instanceof HTMLElement && document.activeElement !== document.body) opener = document.activeElement
  dlg.removeAttribute('aria-label')
  clearInterval(filmTimer)
  dismiss()
  dlg.setAttribute('aria-labelledby','panelHeading')
  dlg.className = cl
  window.BimViews.dialog(dlg, title, body, t('Close', 'වසන්න', 'மூடுக'), shut)
  const menu = dlg.querySelector<HTMLElement>('.list')
  if (menu) customMenu(menu, true)
  if (!dlg.open) dlg.showModal()
  else dlg.querySelector<HTMLElement>('.dhead button')?.focus({preventScroll:true})
  dlg.scrollTop = 0
}
function toast(s: string) {
  let x = $('toast')
  if (!x) {
    x = document.createElement('div')
    x.id = 'toast'
    x.setAttribute('role', 'status')
  }
  if (dlg.open) dlg.append(x)
  else document.body.append(x)
  x.textContent = s
  x.className = 'up'
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (x.className = ''), 2100)
}

function shopHelp() {
  show(t('Help & FAQs', 'සහාය සහ ප්‍රශ්න', 'உதவி மற்றும் கேள்விகள்'), '<div id="partnerView"></div>')
  window.BimViews.help(lang, customerInbox)
}
function account() {
  if (Member.block('account', account)) return
  Customer.open('home')
}

const storefrontAppState = {
  get paused() {
    return paused
  },
  set paused(v: typeof paused) {
    paused = v
  },
  get bag() {
    return bag
  },
  set bag(v: typeof bag) {
    bag = v
  },
  get likes() {
    return likes
  },
  set likes(v: typeof likes) {
    likes = v
  },
  get category() {
    return category
  },
  set category(v: typeof category) {
    category = v
  },
  get filmTimer() {
    return filmTimer
  },
  set filmTimer(v: typeof filmTimer) {
    filmTimer = v
  },
}

window.addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload()
})
function openLocation() {
  restore(n => { category = n }, n => { lang = n; draw() })
}
export function startStore() {
  // Direct public routes resolve availability and filter before rendering cards.
  const initialRoute = parseRoute(new URL(location.href))
  // A fresh home can paint the header and hero before the below-fold grid.
  // Hash navigation and browser history still need synchronous scroll targets.
  draw(isPreview || !initialRoute || (initialRoute.kind === 'home' && !!location.hash))
  openLocation()
  if (!isPreview) window.addEventListener('popstate', openLocation)
  if (site.gifts && !isPreview && !params.has('discover') && params.get('gift') === '1') openGift()
  Club.init()
  Flash.init()
  if (!isPreview && !params.has('discover') && !dlg.open && params.has('guide')) {
    openLinkedGuide(params.get('guide')!)
  }
  if (!params.has('discover') && !params.has('providerReturn')) beginPromotions()
}
function reveal() {
  revealObserver?.disconnect()
  if (paused) return
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const obs = revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries)
      if (entry.isIntersecting) {
        const el = entry.target as HTMLElement
        // Keep the hit areas stationary when a shopper taps during the entrance.
        const timing = { duration: 540, easing: 'ease-out', fill: 'backwards' as const, delay: Number(el.dataset.delay) }
        el.animate([{ opacity: 0 }, { opacity: 1 }], timing)
        el.querySelector('.visual img')?.animate([{ translate: '0 26px' }, { translate: '0 0' }], timing)
        obs.unobserve(el)
      }
  })
  document.querySelectorAll<HTMLElement>('.product').forEach((el, i) => {
    el.dataset.delay = String((i % 3) * 70)
    obs.observe(el)
  })
}
window.addEventListener('storage', (e) => {
  if (isPreview) return
  if (['bimketha.browser.categories', 'bimketha.browser.items'].includes(e.key || '')) {
    location.reload()
    return
  }
  if (
    !isPreview &&
    ['bimketha.web.1.operations', 'bimketha.web.1.journal', 'bimketha.web.1.accounts'].includes(e.key || '')
  )
    renderShop()
  if (e.key === 'bimketha.browser.records' && Member.active()) syncCustomer()
  if (e.key === 'bimketha.browser.liveRevision') {
    const active = $('memberGate').open ? $('memberGate') : dlg
    if (!active.open || active.querySelector('#productView,.bgReader')) location.reload()
    else active.addEventListener('close', () => location.reload(), { once: true })
  }
  if (e.key && e.key === BK.storageKey('likes')) {
    likes = get('likes', []).filter((i) => P[+i])
    renderShop()
  }
  if (e.key === 'bimketha.browser.bag' && !Member.active()) {
    bag = validBag(get('bag', {}))
    $('count').textContent = String(count())
    if (dlg.open && ($('pay') || dlg.querySelector<HTMLElement>('.cartrow'))) cart()
  }
  if (e.key === 'bimketha.browser.lang') {
    if ($('memberGate').open) return
    switchLang(+get('lang', 0))
  }
  if (e.key && e.key === BK.storageKey('orders') && dlg.open && dlg.classList.contains('cuHome')) account()
})

async function syncCustomer() {
  if (isPreview || !Member.active()) return
  try {
    await BK.refresh()
    likes = get('likes', []).filter((i) => P[+i])
    bag = validBag(get('bag', {}))
    $('count').textContent = String(count())
    if (dlg.open && dlg.classList.contains('cuHome')) account()
    if (dlg.open && dlg.querySelector<HTMLElement>('.cartrow')) cart()
  } catch (error) {
    const e = error as Error & { status?: number; reason?: string }
    if (e.status === 401) Member.reset()
  }
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) syncCustomer()
})

window.addEventListener('store-failure', ({ detail: e }) => {
  if (e?.status === 401) return Member.reset()
  if (e?.reason === 'stock')
    return alert(
      t(
        'Not enough stock. Please check quantities.',
        'තොග ප්‍රමාණය පරීක්ෂා කරන්න.',
        'இருப்பைச் சரிபார்க்கவும்.',
      ),
    )
  toast(
    e?.message ||
      t('Could not sync. Refresh the page.', 'පිටුව නැවත පූරණය කරන්න.', 'பக்கத்தைப் புதுப்பிக்கவும்.'),
  )
})

export {
  t,
  show,
  P,
  tr,
  esc,
  money,
  icon,
  addText,
  $,
  N,
  names,
  b,
  lang,
  pop,
  all,
  C,
  count,
  wish,
  shut,
  paused,
  storefrontAppState,
  get,
  toast,
  set,
  bag,
  dlg,
  orderCaptions,
  demo,
  params,
  dismiss,
  validBag,
  likes,
  account,
  empty,
  pic,
  sum,
  switchLang,
  draw,
  category,
  reveal,
  filmTimer,
  toastTimer,
  paths,
  toggle,
  header,
  menu,
  home,
  shopHelp,
  syncCustomer,
}
