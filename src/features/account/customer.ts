import type { Basket, Order } from '../storefront/model'
import {
  t,
  b,
  icon,
  get,
  likes,
  P,
  all,
  dlg,
  N,
  show,
  tr,
  names,
  lang,
  esc,
  wish,
  demo,
  $,
  money,
  count,
  toast,
  account,
  addText,
  storefrontAppState,
  switchLang,
  set,
  draw,
} from '../storefront/start'
import { Club } from '../explore/club'
import { isPreview, available, dealLine, offerLabel } from '../storefront/sections'
import { Member } from './membership'
import { site, BK, ClubData } from '../storefront/core'
import { stages, add } from '../cart/checkout'
import { giftKind, gCostLabel, giftTracking, wrapArt, giftTitle } from '../gifting/hamper'
import { shopNight, toggleTheme, chooseTheme, appearance } from '../ambience/appearance'
import { mini, detail } from '../catalog/details'
import { like } from '../catalog/actions'
import { Flash } from '../promotions/flash'
// The account home uses the shop's existing data, rules, and feature switches.
const Customer = (() => {
  const T = (...a: string[]) => t(...a)
  const paths: Record<string, string> = {
    order: 'm12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5',
    address: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    edit: 'm15 5 4 4M4 16 17 3a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 20l-5 1z',
    award: 'M8 4h8l5 6-9 11L3 10zM3 10h18M12 21 9 10l3-6 3 6z',
    saved: 'M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z',
    shield: 'M12 2c2 2 6 3 8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5c2 0 6-1 8-3ZM8 12l3 3 5-6',
    tune: 'M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM17 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
    exit: 'M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5M9 12h12m-5-5 5 5-5 5',
    plus: 'M12 5v14M5 12h14',
    tag: 'M3 3h9l10 10-9 9L3 12ZM9 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z',
    empty: 'M3 8h18l-3-5H6zM4 8v13h16V8M9 12h6',
  }
  const art = (k: string) =>
    paths[k]
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[k] + '"/></svg>'
      : Club.art(k)
  const labels = () => ({
    orders: T('My orders', 'මගේ ඇණවුම්', 'என் ஆர்டர்கள்'),
    addresses: T('Addresses', 'ලිපින', 'முகவரிகள்'),
    rewards: T('Rewards & offers', 'තෑගි සහ දීමනා', 'பரிசுகளும் சலுகைகளும்'),
    collection: T(
      'Saved recipes & gifts',
      'සුරැකි වට්ටෝරු සහ තෑගි',
      'சேமித்த சமையல் குறிப்புகளும் பரிசுகளும்',
    ),
    gifts: T('My gifts', 'මගේ තෑගි', 'என் பரிசுகள்'),
    recipes: T('Saved recipes', 'සුරැකි වට්ටෝරු', 'சேமித்த குறிப்புகள்'),
    security: T('Security & devices', 'ආරක්ෂාව සහ උපාංග', 'பாதுகாப்பும் சாதனங்களும்'),
    preferences: T('Preferences', 'මනාප', 'விருப்பங்கள்'),
    edit: T('Edit', 'සංස්කරණය', 'திருத்து'),
    remove: T('Remove', 'ඉවත් කරන්න', 'நீக்கு'),
    save: T('Save', 'සුරකින්න', 'சேமி'),
    cancel: T('Cancel', 'අවලංගු කරන්න', 'ரத்துசெய்'),
    primary: T('Default', 'ප්‍රධාන', 'முதன்மை'),
    again: T('Buy again', 'නැවත ගන්න', 'மீண்டும் வாங்கு'),
    add: T('Add address', 'ලිපිනයක් එක් කරන්න', 'முகவரி சேர்'),
    editAddress: T('Edit address', 'ලිපිනය වෙනස් කරන්න', 'முகவரியைத் திருத்து'),
  })
  const go = (k: string) => "Customer.open('" + k + "')"
  const button = (txt: string, js: string, cls = 'cuText') => b(txt, js, cls)
  const row = (k: string, label: string, js: string, info = '') =>
    b(
      art(k) +
        '<strong>' +
        label +
        '</strong>' +
        (info ? '<small>' + info + '</small>' : '') +
        icon('next'),
      js,
      'cuRow',
    )
  const quick = (k: string, label: string, js: string, n?: number) =>
    b(
      '<span>' + art(k) + (n ? '<small>' + n + '</small>' : '') + '</span><strong>' + label + '</strong>',
      js,
      'cuFast',
    )
  const ready = () => !isPreview && Member.active()
  const hasGift = () => site.gifts
  const book = () => get('addresses', [])
  const orders = () => get('orders', [])
  const visibleLikes = () => likes.filter((i) => P[+i] && !P[+i].hidden)
  const dataCount = (v: { items?: Basket } | false | null | undefined) =>
    Object.values((v && v.items) || {}).reduce((a, n) => a + n, 0)
  const howMany = (n: number) => (n ? String(n) : '')
  const emptyState = (k: string, title: string, action = all(), cmd = 'shop()') =>
    '<div class="cuEmpty">' +
    art(k) +
    '<strong>' +
    title +
    '</strong>' +
    b(action, cmd, 'primary') +
    '</div>'
  const profile = () => "Account.open('profile')"
  function focusTitle() {
    const title = dlg.querySelector<HTMLElement>('.dhead h3')!
    title.id = 'cuHeading'
    title.tabIndex = -1
    dlg.setAttribute('aria-labelledby', 'cuHeading')
    title.focus({ preventScroll: true })
    dlg.scrollTop = 0
  }
  function back(js = 'account()', name = N()[6]) {
    const head = dlg.querySelector<HTMLElement>('.dhead')
    if (!head || head.querySelector<HTMLElement>('.cuBack')) return
    head.insertAdjacentHTML('afterbegin', b(icon('prev'), js, 'round cuBack', name))
    focusTitle()
  }
  function page(title: string, body: string, cmd = 'account()', label = N()[6]) {
    show(title, '<div class="cuBody">' + body + '</div>', 'cuPage')
    back(cmd, label)
  }
  // Related shop views retain a route back to My account when entered from it.
  let fromAccount = false
  function related(fn: () => void) {
    fromAccount = true
    fn()
  }
  function clubBack() {
    if (fromAccount && ready()) back()
  }
  function clear() {
    fromAccount = false
    addressSnapshot = null
    orderView = []
  }
  function home() {
    const L = labels(),
      c = site.club,
      name = BK.member.displayName || '',
      profileLabel = T('Edit profile', 'විස්තර වෙනස් කරන්න', 'சுயவிவரத்தைத் திருத்து')
    const initials = name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((x) => Array.from(x)[0])
      .join('')
      .toUpperCase()
    const list = orders(),
      active = list.findIndex((o) => o.stage < 3 && o.cancellation?.status !== 'Cancelled'),
      deals = available().length
    const recipes = c.kitchen ? get('cookbook', []).filter((i) => c.recipes[i]?.on).length : 0
    const gifts = hasGift()
      ? [get('giftDraft', null), c.designer && get('myDesign', null)].filter(dataCount).length
      : 0
    const readyPlans =
      typeof window !== 'undefined' && c.plans && !isPreview ? window.BimLocal?.readyCount?.() || 0 : 0
    const rows = [
      row('award', L.rewards, go('rewards'), deals ? deals + ' ' + T('live', 'සක්‍රියයි', 'நடப்பில்') : ''),
      c.kitchen || hasGift()
        ? row(
            'saved',
            c.kitchen && hasGift() ? L.collection : c.kitchen ? L.recipes : L.gifts,
            go('collection'),
            howMany(recipes + gifts),
          )
        : '',
      c.plans
        ? row(
            'plans',
            tr(ClubData.labels.plans),
            "Customer.feature('plans')",
            readyPlans ? readyPlans + ' ' + T('ready', 'සූදානම්', 'தயார்') : '',
          )
        : '',
      isPreview || site.showPartners === false
        ? ''
        : row(
            'discover',
            T('Partner workspace', 'හවුල්කරු පිටුව', 'கூட்டாளர் பகுதி'),
            'partnerWorkspace()',
          ),
      isPreview
        ? ''
        : row(
            'award',
            T(
              'Wallet, invoices & alerts',
              'ගිණුම, ඉන්වොයිසි සහ දැනුම්දීම්',
              'பணப்பை, ரசீதுகள், அறிவிப்புகள்',
            ),
            'memberTools()',
          ),
      isPreview
        ? ''
        : row(
            'discover',
            T('Inbox, help & learning', 'පණිවිඩ, සහාය සහ පාඩම්', 'செய்திகள், உதவி மற்றும் பாடங்கள்'),
            'customerInbox()',
          ),
      isPreview ? '' : row('shield', L.security, "Account.open('security')"),
      row('tune', L.preferences, go('preferences'), names[lang]),
    ]
    const track =
      c.delivery && active !== -1
        ? b(
            art('delivery') +
              '<span><b>' +
              esc(list[active].id) +
              '</b> · ' +
              stages(!!list[active].shipping)[list[active].stage] +
              '</span>' +
              icon('next'),
            'Customer.delivery(' + active + ')',
            'cuTrack',
          )
        : ''
    show(
      N()[6],
      `<div class="cuHomeBody">
   <div class="cuQuick">${quick('order', L.orders, go('orders'), list.length)}${quick('heart', wish(), 'saved()', visibleLikes().length)}${quick('address', L.addresses, go('addresses'), book().length)}</div>
   ${track}<div class="cuRows">${rows.join('')}</div>
   <div class="cuFoot">${button(art('discover') + Club.name(), 'Customer.club()')}${isPreview ? '' : button(T('Switch account','ගිණුම මාරු කරන්න','கணக்கை மாற்று'),'Member.switchAccount(this)') + button(art('exit') + T('Sign out', 'ඉවත් වන්න', 'வெளியேறு'), 'Member.leave(this)')}</div>
   </div>`,
      'cuHome',
    )
    const h = dlg.querySelector<HTMLElement>('h3')!
    h.setAttribute('aria-label', N()[6] + (name ? ' · ' + name : ''))
    h.innerHTML =
      '<span class="cuAvatar" aria-hidden="true">' +
      (initials ? esc(initials) : icon('user')) +
      '</span><span class="cuIdentity"><span class="cuName">' +
      esc(name || N()[6]) +
      '</span>' +
      (isPreview ? '' : button(art('edit') + profileLabel, profile(), 'cuEdit')) +
      '</span>'
    focusTitle()
  }
  function open(k: string) {
    if (Member.block('account', () => open(k))) return
    fromAccount = false
    const actions: Record<string, () => void> = {
      orders: orderPage,
      collection,
      rewards,
      addresses,
      preferences,
      wishlist,
    }
    if (Object.hasOwn(actions, k)) actions[k]()
    else home()
  }
  function orderPage() {
    const L = labels(),
      list = orders()
    const tabs = [
      allOrders(),
      T('In progress', 'සැකසෙමින්', 'நடப்பில்'),
      T('Delivered', 'ලැබුණු', 'வழங்கியவை'),
      L.again,
    ]
    const buttons = tabs
      .map(
        (label, i) =>
          '<button aria-pressed="' +
          (i === 0) +
          '" data-shop-click="Customer.filter(' +
          i +
          ')">' +
          label +
          '</button>',
      )
      .join('')
    page(
      L.orders,
      (list.length
        ? '<div class="cuFilter">' +
          buttons +
          '</div><div id="cuOrders"></div><small>' +
          demo() +
          '</small>'
        : emptyState('order', T('No orders yet', 'තවම ඇණවුම් නැහැ', 'இன்னும் ஆர்டர்கள் இல்லை'))) +
        (site.club.delivery && !list.length
          ? button(
              art('delivery') +
                T('Preview delivery tracking', 'ආදර්ශ බෙදාහැරීමක් බලන්න', 'விநியோக மாதிரியைக் காண்க'),
              'Customer.sample(2)',
            )
          : ''),
    )
    if (list.length) filter(0)
  }
  function allOrders() {
    return T('All', 'සියල්ල', 'அனைத்தும்')
  }
  let orderView: Order[] = []
  function filter(i: number) {
    if (!Member.active() || !$('cuOrders')) return
    dlg
      .querySelectorAll<HTMLButtonElement>('.cuFilter button')
      .forEach((e, j) => e.setAttribute('aria-pressed', String(i === j)))
    const list = (orderView = orders())
    let body = ''
    $('cuCart')?.remove()
    if (i === 3) {
      const ids = [
        ...new Set(list.filter((o) => o.stage !== 4).flatMap((o) => Object.keys(o.items).map(Number))),
      ].filter((j) => P[+j] && !P[+j].hidden)
      body = ids.map((j) => product(j, false)).join('')
    } else
      list.forEach((o, n) => {
        if (
          (i === 1 && (o.stage >= 3 || o.cancellation?.status === 'Cancelled')) ||
          (i === 2 && o.stage !== 3)
        )
          return
        const canBuy = Object.keys(o.items).some((j) => P[+j] && !P[+j].hidden)
        const items = Object.entries(o.items)
          .map(
            ([j, q]) =>
              '<div class="cuLine">' +
              (P[+j] ? '<img src="' + esc(P[+j].img) + '" alt="">' : art('order')) +
              '<span>' +
              tr(o.names?.[j] || P[+j]?.name || ['—']) +
              '</span><b>× ' +
              q +
              '</b></div>',
          )
          .join('')
        body += `<section class="cuOrder"><div class="row"><strong>${esc(o.id)}</strong><b>${money(o.amount)}</b></div>
    <small>${o.cancellation?.status === 'Cancelled' ? T('Cancelled', 'අවලංගු කළා', 'ரத்து செய்யப்பட்டது') : stages(!!o.shipping)[o.stage]} · ${o.gift ? giftKind(o.gift.kind) : o.shipping ? T('Pickup', 'ලබාගැනීම', 'கடையில் பெறுதல்') : gCostLabel()}</small>
    ${items}${o.promo ? dealLine({ ...o.promo, name: esc(o.promo.label) }) : ''}${o.gift ? giftTracking(o) : ''}
    ${o.stage < 4 ? '<ol class="trackingSteps">' + stages(!!o.shipping).slice(0,4).map((label,step) =>
      '<li' + (step === o.stage ? ' aria-current="step"' : '') + '>' +
      (step < o.stage ? '✓ ' : '') + (step === o.stage ? '<strong>'+esc(label)+'</strong>' : esc(label)) + '</li>').join('')+'</ol>' : ''}
    ${o.pickupSite?'<p>'+esc(o.pickupSite)+'</p>':''}
    ${o.stops?.map(s=>'<p>'+esc(new Date(s.at).toLocaleString())+' · '+esc(s.note)+'</p>').join('')||''}
    ${o.tracking ? '<p>' + esc(o.courier) + ' · ' + esc(o.tracking) + '</p>' : ''}
    ${o.issue ? '<p>' + esc(o.issue) + '</p>' : ''}
    ${o.proof ? '<p>' + esc(o.proof) + '</p>' : ''}
    ${o.cancellation?.status === 'Pending' ? '<p>' + T('Cancellation under review', 'අවලංගු කිරීම සලකා බලමින්', 'ரத்து கோரிக்கை பரிசீலனையில்') + '</p>' : ''}
    ${o.cancellation?.status === 'Declined' ? '<p>' + T('Cancellation declined', 'අවලංගු කිරීම ප්‍රතික්ෂේප විය', 'ரத்து கோரிக்கை நிராகரிக்கப்பட்டது') + '</p>' : ''}
    ${o.stage < 2 && !o.cancellation ? button(T('Cancel order', 'ඇණවුම අවලංගු කරන්න', 'ஆர்டரை ரத்து செய்க'), 'Customer.request(' + n + ',false,true)', 'ccBtn') : ''}
    ${o.claim ? '<small>' + T('Return', 'ආපසු යැවීම', 'திரும்பப் பெறுதல்') + ' · ' + esc({ Requested: T('Requested', 'ඉල්ලීම ලැබුණා', 'கோரப்பட்டது'), Approved: T('Approved', 'අනුමතයි', 'அங்கீகரிக்கப்பட்டது'), Declined: T('Declined', 'ප්‍රතික්ෂේප විය', 'நிராகரிக்கப்பட்டது'), Refunded: T('Refunded', 'මුදල් ආපසු දුන්නා', 'திருப்பித் தரப்பட்டது') }[o.claim.state] || o.claim.state) + '</small>' : ''}
    ${o.payment?.correction ? '<p>' + esc(o.payment.correction) + '</p>' + button(T('Correct payment reference', 'බැංකු අංකය නිවැරදි කරන්න', 'வங்கி எண்ணைத் திருத்தவும்'), 'Customer.request(' + n + ',true)', 'ccBtn') : ''}
    ${o.stage === 3 && !o.claim ? button(T('Request a return', 'ආපසු යැවීම ඉල්ලන්න', 'திருப்பிக் கொடுக்கவும்'), 'Customer.request(' + n + ',false)', 'ccBtn') : ''}
    <div class="cuActions">${site.club.delivery && o.cancellation?.status !== 'Cancelled' ? button(art('delivery') + tr(ClubData.labels.delivery), 'Customer.orderAction(' + n + ',false)', 'ccBtn') : ''}
     ${canBuy ? button(art('plans') + labels().again, 'Customer.orderAction(' + n + ',true)', 'ccBtn') : ''}</div></section>`
      })
    if (i === 3 && body && count()) $('cuOrders').insertAdjacentHTML('afterend', bagButton())
    $('cuOrders').innerHTML =
      body ||
      emptyState('order', T('Nothing here yet', 'තවම මෙහි කිසිවක් නැහැ', 'இங்கே இன்னும் எதுவும் இல்லை'))
  }
  async function request(n: number, bank?: boolean, cancel = false) {
    const id = orderView[n]?.id
    if (!id || isPreview || !(await Member.verify())) return
    const value = prompt(
      cancel
        ? T('Reason for cancellation', 'අවලංගු කිරීමට හේතුව', 'ரத்து செய்வதற்கான காரணம்')
        : bank
          ? T('New demo reference', 'නව ආදර්ශ යොමුව', 'புதிய மாதிரி குறிப்பு')
          : T('Reason for return', 'ආපසු යැවීමට හේතුව', 'திருப்பிக் கொடுப்பதற்கான காரணம்'),
    )
    if (!value?.trim()) return
    try {
      await BK.wait()
      window.BimLocal.customerAction(id, cancel ? 'Cancel' : bank ? 'Resubmit' : 'Return', value.trim())
      await BK.refresh()
      orderPage()
    } catch (error) {
      const e = error as Error & { status?: number; reason?: string }
      toast(e.message)
    }
  }
  function orderAction(i: number, reorder?: boolean) {
    if (!Member.active()) return account()
    const index = orders().findIndex((o) => o.id === orderView[i]?.id)
    if (index < 0) return orderPage()
    if (reorder) Club.reorder(index)
    else if (site.club.delivery) related(() => Club.delivery(index))
  }
  function product(i: number, removable: boolean) {
    const p = P[+i],
      name = tr(p.name)
    return (
      '<div class="cuProduct">' +
      mini(i) +
      b(art('plus'), 'Customer.addOne(' + i + ')', 'round cuAdd', addText() + ' · ' + name) +
      (removable
        ? b(icon('close'), 'Customer.removeLike(' + i + ',this)', 'round', labels().remove + ' · ' + name)
        : '') +
      '</div>'
    )
  }
  function addOne(i: number) {
    if (!Member.active() || !P[+i] || P[+i].hidden) return
    add(i)
    toast(T('Added to bag', 'මල්ලට එක් කළා', 'பையில் சேர்க்கப்பட்டது') + ' · ' + count())
    const view = $('cuBagCount')
    if (view) view.textContent = String(count())
    if (!$('cuCart') && $('cuOrders')) $('cuOrders').insertAdjacentHTML('afterend', bagButton())
  }
  async function removeLike(i: number, el: HTMLButtonElement) {
    if (!Member.active() || el.disabled) return
    if (isPreview) {
      like(i)
      return wishlist()
    }
    const controls = dlg.querySelectorAll<HTMLButtonElement>('.cuProduct button')
    controls.forEach((x) => (x.disabled = true))
    const next = likes.filter((x) => x !== i)
    if (await BK.write('likes', next)) {
      storefrontAppState.likes = next
      document.querySelectorAll<HTMLElement>('.heart' + i).forEach((x) => x.classList.remove('liked'))
      if (el.isConnected && dlg.open) wishlist()
    } else controls.forEach((x) => (x.disabled = false))
  }
  const bagButton = () =>
    '<button id="cuCart" class="primary" data-shop-click="cart()">' +
    icon('bag') +
    N()[7] +
    ' (<span id="cuBagCount">' +
    count() +
    '</span>)</button>'
  function wishlist() {
    const ids = visibleLikes()
    page(
      wish(),
      ids.length
        ? '<div>' + ids.map((i) => product(i, true)).join('') + '</div>' + bagButton()
        : emptyState(
            'heart',
            T('Your wishlist is empty', 'ඔබේ ලැයිස්තුව හිස්', 'விருப்பப் பட்டியல் காலியாக உள்ளது'),
          ),
    )
  }
  function collection() {
    const L = labels(),
      c = site.club,
      draft = get('giftDraft', null),
      design = get('myDesign', null)
    let body = ''
    const cover = (src: string, label: string, js: string) =>
      button('<img src="' + esc(src) + '" alt=""><span>' + label + '</span>' + icon('next'), js, 'cuCover')
    if (hasGift()) {
      if (dataCount(draft))
        body += cover(
          wrapArt(draft?.kind || 'giftpack'),
          T('Continue your gift', 'තෑග්ග සකසා අවසන් කරන්න', 'பரிசைத் தொடரவும்'),
          'openGift()',
        )
      if (dataCount(design) && c.designer)
        body += cover(
          wrapArt(design?.kind || 'giftpack'),
          T('Open saved design', 'සුරැකි නිර්මාණය බලන්න', 'சேமித்த வடிவத்தைத் திறக்கவும்'),
          'Club.loadDesign()',
        )
      if (!dataCount(draft) && !(dataCount(design) && c.designer))
        body += cover(wrapArt('hamper'), giftTitle(), 'openGift()')
    }
    if (c.kitchen) {
      const saved = get('cookbook', []).filter((i) => c.recipes[i]?.on)
      body += cover(
        'media/kitchen.webp',
        saved.length ? L.recipes + ' (' + saved.length + ')' : tr(ClubData.labels.kitchen),
        'Customer.kitchen(' + !!saved.length + ')',
      )
    }
    if (!body) return home()
    page(c.kitchen && hasGift() ? L.collection : c.kitchen ? L.recipes : L.gifts, body)
  }
  function rewards() {
    const wallet =
      typeof window === 'undefined' || isPreview
        ? { loyalty: 0, referrals: 0, available: 0, ref: '' }
        : window.BimLocal.balance()
    const c = site.club,
      p = get('dailyPrize', null)
    const live = c.play && p?.day === Club.day() && !p.used
    const current = available()
    page(
      labels().rewards,
      `<div class="cuBalance"><span>${T('Sample points', 'ආදර්ශ ලකුණු', 'மாதிரிப் புள்ளிகள்')}</span><div><strong>${wallet.loyalty}</strong> ${T('Loyalty', 'සාමාජික', 'விசுவாசம்')}</div><div><strong>${wallet.referrals}</strong> ${T('Referrals', 'හඳුන්වාදීම්', 'பரிந்துரைகள்')}</div></div>
   <div class="cuLine"><b>${T('Available points', 'භාවිත කළ හැකි ලකුණු', 'கிடைக்கும் புள்ளிகள்')} · ${wallet.available}</b></div>
   <p>${T('Referral ID', 'යොමු අංකය', 'பரிந்துரை எண்')} · ${esc(wallet.ref || '—')}</p>
   ${c.play ? row('award', tr(ClubData.labels.play), "Customer.feature('play')", live ? Math.min(c.prize, p.value) + '%' : '') : ''}
   ${current.length ? current.map((o, i) => row('tag', tr(o.title) || offerLabel(), 'offerShow(' + i + ')', o.kind === 'percent' ? o.amount + '%' : o.kind === 'fixed' ? money(o.amount) : '')).join('') : '<small>' + T('No active offers today.', 'අදට සක්‍රිය දීමනා නැහැ.', 'இன்று சலுகைகள் இல்லை.') + '</small>'}`,
    )
  }
  let addressSnapshot: string[] | null = null
  function addresses() {
    if (isPreview) return page(labels().addresses, demo())
    const L = labels(),
      list = (addressSnapshot = book())
    const controls = (a: string, i: number) =>
      '<section class="cuAddress"><div class="cuLine">' +
      art('address') +
      '<span>' +
      esc(a) +
      '</span>' +
      (i === 0 ? '<small>' + L.primary + '</small>' : '') +
      '</div><div class="cuActions">' +
      button(L.edit, 'Customer.editAddress(' + i + ')') +
      (i
        ? button(
            T('Make default', 'ප්‍රධාන ලිපිනය කරන්න', 'முதன்மையாக்கு'),
            `Customer.saveAddress(this,${i},'default')`,
          )
        : '') +
      button(L.remove, 'Customer.confirmRemove(' + i + ')') +
      '</div></section>'
    page(
      L.addresses,
      list.length
        ? '<small>' +
            T(
              'Your default address is filled in at checkout.',
              'ඇණවුම් කරන විට ප්‍රධාන ලිපිනය පිරවෙයි.',
              'ஆர்டர் செய்யும்போது முதன்மை முகவரி நிரப்பப்படும்.',
            ) +
            '</small>' +
            list.map(controls).join('') +
            (list.length < 8
              ? button(art('plus') + L.add, 'Customer.editAddress(-1)', 'primary')
              : '<small>' +
                T('Address book full (8/8)', 'ලිපින 8 ම පිරී ඇත', '8 முகவரிகளும் நிரம்பின') +
                '</small>')
        : emptyState(
            'address',
            T('No saved addresses', 'සුරැකි ලිපින නැහැ', 'சேமித்த முகவரிகள் இல்லை'),
            L.add,
            'Customer.editAddress(-1)',
          ),
    )
  }
  function editAddress(i: number) {
    if (!addressSnapshot || !ready()) return
    const L = labels(),
      a = addressSnapshot[i] || ''
    page(
      a ? L.editAddress : L.add,
      `<form class="aForm" data-shop-submit="address:${i}">
    <label>${T('Delivery address', 'බෙදාහැරීමේ ලිපිනය', 'விநியோக முகவரி')}<input name="street" autocomplete="street-address" required minlength="4" maxlength="150" value="${esc(a)}"></label>
    ${i !== 0 && addressSnapshot.length ? '<label class="cuCheck"><input name="primary" type="checkbox">' + T('Use as default', 'ප්‍රධාන ලිපිනය ලෙස තබන්න', 'முதன்மை முகவரியாக்கு') + '</label>' : ''}
    <button class="primary">${L.save}</button>
   </form>`,
      go('addresses'),
      L.addresses,
    )
  }
  function confirmRemove(i: number) {
    if (!addressSnapshot?.[i] || !ready()) return
    const L = labels()
    page(
      T('Remove this address?', 'මේ ලිපිනය ඉවත් කරන්නද?', 'இந்த முகவரியை நீக்கவா?'),
      '<p>' +
        esc(addressSnapshot[i]) +
        '</p>' +
        button(L.remove, `Customer.saveAddress(this,${i},'remove')`, 'primary') +
        button(L.cancel, go('addresses')),
      go('addresses'),
      L.addresses,
    )
  }
  async function saveAddress(el: HTMLButtonElement, i: number, op: string) {
    if (!ready() || !addressSnapshot || el.disabled) return
    if (JSON.stringify(addressSnapshot) !== JSON.stringify(book())) {
      addresses()
      return toast(
        T(
          'The list changed. Try again.',
          'ලිපින වෙනස් වී ඇත. නැවත උත්සාහ කරන්න.',
          'பட்டியல் மாறியது. மீண்டும் முயலவும்.',
        ),
      )
    }
    const list = addressSnapshot.slice(),
      f = el.form!
    if (op === 'default') list.unshift(...list.splice(i, 1))
    if (op === 'remove') list.splice(i, 1)
    if (op === 'edit') {
      const input = (f.elements as HTMLFormControlsCollection & { street: HTMLInputElement }).street,
        a = input.value.trim().replace(/\s+/g, ' ')
      if (a.length < 4 || list.some((x, j) => i !== j && x.toLowerCase() === a.toLowerCase())) {
        input.setCustomValidity(
          a.length < 4
            ? T('Enter a complete address', 'සම්පූර්ණ ලිපිනය දෙන්න', 'முழு முகவரியை உள்ளிடவும்')
            : T('Address already saved', 'ලිපිනය දැනටමත් සුරැකී ඇත', 'முகவரி ஏற்கனவே உள்ளது'),
        )
        input.oninput = () => input.setCustomValidity('')
        input.reportValidity()
        return
      }
      const index = i < 0 ? list.length : i
      list[index] = a
      if ((f.elements as HTMLFormControlsCollection & { primary?: HTMLInputElement }).primary?.checked)
        list.unshift(...list.splice(index, 1))
    }
    el.disabled = true
    const success = await BK.write('addresses', list)
    if (el.isConnected && dlg.open) {
      addresses()
      toast(
        success
          ? T('Addresses updated', 'ලිපින යාවත්කාලීන කළා', 'முகவரிகள் புதுப்பிக்கப்பட்டன')
          : T(
              'Could not save. Check your addresses.',
              'සුරැකිය නොහැකි විය. ලිපින පරීක්ෂා කරන්න.',
              'சேமிக்க முடியவில்லை. முகவரிகளைச் சரிபார்க்கவும்.',
            ),
      )
    }
  }
  function preferences() {
    const toggle = (key: string, label: string, on: boolean) =>
      '<button class="cuRow" data-preference="' +
      key +
      '" role="switch" aria-checked="' +
      on +
      '" data-shop-click="Customer.setting(\'' +
      key +
      '\')"><strong>' +
      label +
      '</strong><span class="cuSwitch"></span></button>'
    const languages = names
      .map(
        (name, i) =>
          '<button lang="' +
          ['en', 'si', 'ta'][i] +
          '" aria-pressed="' +
          (lang === i) +
          '" data-shop-click="Customer.setting(\'lang\',' +
          i +
          ')">' +
          name +
          '</button>',
      )
      .join('')
    page(
      labels().preferences,
      `
   ${site.showLang ? '<strong>' + T('Language', 'භාෂාව', 'மொழி') + '</strong><div class="cuFilter">' + languages + '</div>' : ''}
   <div>
    ${site.showTheme ? toggle('theme', T('Dark mode', 'අඳුරු මාදිලිය', 'இருள் முறை'), shopNight) : ''}
    ${site.showTheme ? toggle('automatic', T('Use device time · 6 am / 6 pm', 'උපාංගයේ වේලාව අනුව · උදේ 6 / සවස 6', 'சாதன நேரம் · காலை 6 / மாலை 6'), appearance() === 'auto') : ''}
    ${site.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches ? toggle('quiet', T('Reduce motion', 'චලන අඩු කරන්න', 'அசைவுகளைக் குறை'), get('quiet', false)) : ''}
    ${site.popup ? toggle('deals', T('Offer pop-ups', 'දීමනා ස්වයංක්‍රීයව පෙන්වන්න', 'சலுகை அறிவிப்புகள்'), !get('hideOffers', false)) : ''}
    ${site.club.seasons ? row('seasons', tr(ClubData.labels.seasons), "Customer.feature('seasons')") : ''}
    ${site.club.mobile ? row('mobile', tr(ClubData.labels.mobile), "Customer.feature('mobile')") : ''}
   </div>
   <small>${T('Display choices are saved on this device.', 'පෙනුමට අදාළ මනාප මේ උපාංගයේ සුරැකේ.', 'தோற்ற விருப்பங்கள் இந்தச் சாதனத்தில் சேமிக்கப்படும்.')}</small>`,
    )
  }
  function setting(key: string, i: number) {
    if (!Member.active()) return
    const active = document.activeElement?.getAttribute('data-shop-click')
    if (key === 'lang') switchLang(i)
    if (key === 'theme') toggleTheme()
    if (key === 'automatic') chooseTheme(appearance() === 'auto' ? (shopNight ? 'dark' : 'light') : 'auto')
    if (key === 'deals') set('hideOffers', !get('hideOffers', false))
    if (key === 'quiet') {
      set('quiet', !get('quiet', false))
      storefrontAppState.paused =
        !site.motion || get('quiet', false) || matchMedia('(prefers-reduced-motion: reduce)').matches
      draw()
    }
    preferences()
    Array.from(dlg.querySelectorAll<HTMLButtonElement>('button'))
      .find((el) => el.getAttribute('data-shop-click') === active)
      ?.focus({ preventScroll: true })
  }
  return {
    request,
    home,
    open,
    back,
    related,
    clubBack,
    clear,
    editAddress,
    confirmRemove,
    saveAddress,
    setting,
    filter,
    orderAction,
    addOne,
    removeLike,
  }
})()

function customerInbox() {
  if (Member.block('account', customerInbox) || isPreview) return
  show(
    t('Inbox & learning', 'පණිවිඩ සහ පාඩම්', 'செய்திகள் மற்றும் பாடங்கள்'),
    '<div id="partnerView"></div>',
  )
  window.BimViews.inbox(lang)
}

function memberTools() {
  if (Member.block('account', memberTools) || isPreview) return
  show(t('My wallet', 'මගේ ගිණුම', 'எனது பணப்பை'), '<div id="partnerView"></div>')
  window.BimViews.member({ lang, open: detail, price: Flash.unit, currency: money, qr: Club.qr })
}

export { Customer, customerInbox, memberTools }
