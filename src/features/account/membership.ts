import { BK, site, ClubData, SiteModel } from '../storefront/core'
import { isPreview, storefrontStorefrontState } from '../storefront/sections'
import {
  params,
  t,
  wish,
  tr,
  N,
  icon,
  esc,
  lang,
  dismiss,
  storefrontAppState,
  validBag,
  get,
  $,
  count,
  P,
  likes,
  shut,
  dlg,
  toast,
} from '../storefront/start'
import { check } from '../cart/checkout'
import { giftTitle, giftingGiftingState } from '../gifting/hamper'
import { renderShop } from '../catalog/actions'
import { Flash } from '../promotions/flash'
import { bimPortrait } from '../assistant/identity'
// Use one gate for the header, Explore, product cards, deep links and actions.
// The dialog overlays the current step so cancellation never discards a form.
const Member = (() => {
  const state = BK.member,
    box = document.getElementById('memberGate') as HTMLDialogElement
  const lock =
    '<svg class="mLock" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg>'
  let nextAction: (() => void) | null = null,
    busy = false,
    timer: number,
    checking = false
  let previewEntered = false
  const active = () =>
    isPreview ? previewEntered || params.get('guest') !== '1' : !!(state.scope && state.until > Date.now())
  const needs = (k: string) =>
    k === 'assistant'
      ? site.club.memberAssistant !== false
      : k === 'community'
        ? !!site.club.memberCommunity
        : [
            'play',
            'designer',
            'plans',
            'delivery',
            'wishlist',
            'account',
            'checkout',
            'offer',
            'collect',
            'post',
            'partner',
          ].includes(k)
  const sign = () => t('Sign in', 'පිවිසෙන්න', 'உள்நுழையவும்')
  const close = () => t('Close', 'වසන්න', 'மூடுக')
  const feature = (k: string) =>
    ({
      account: t('My account', 'මගේ ගිණුම', 'என் கணக்கு'),
      checkout: check(),
      wishlist: wish(),
      designer: giftTitle(),
      offer: t('Claim your offer', 'ඔබේ දීමනාව ලබාගන්න', 'சலுகையைப் பெறுங்கள்'),
      collect: t('Saved recipes', 'සුරැකි වට්ටෝරු', 'சேமித்த சமையல் குறிப்புகள்'),
      post: tr(ClubData.labels.community),
      partner: N()[4],
    })[k] || tr(ClubData.labels[k as keyof typeof ClubData.labels])
  const reason = (k: string) =>
    ({
      account: t(
        'See your orders, saved favourites and rewards.',
        'ඔබේ ඇණවුම්, ප්‍රියතම දේ සහ තෑගි බලන්න.',
        'உங்கள் ஆர்டர்கள், விருப்பங்கள், வெகுமதிகளைப் பாருங்கள்.',
      ),
      checkout: t(
        'Your bag is ready. Sign in to choose delivery and payment.',
        'ඔබේ මල්ල සූදානම්. බෙදාහැරීම සහ ගෙවීම තෝරන්න පිවිසෙන්න.',
        'உங்கள் பை தயார். விநியோகத்தையும் கட்டண முறையையும் தேர்வு செய்ய உள்நுழையவும்.',
      ),
      wishlist: t(
        'Sign in to save your favourite products and find them again.',
        'ඔබ කැමති භාණ්ඩ සුරැකීමට සහ නැවත බැලීමට පිවිසෙන්න.',
        'விருப்பமான பொருட்களைச் சேமித்து மீண்டும் பார்க்க உள்நுழையவும்.',
      ),
      assistant: t(
        'Sign in for personal suggestions based on your tastes and budget.',
        'ඔබේ රුචියට සහ අයවැයට ගැළපෙන භාණ්ඩ සොයාගන්න පිවිසෙන්න.',
        'உங்கள் விருப்பத்திற்கும் பட்ஜெட்டுக்கும் ஏற்ற பரிந்துரைகளைப் பெற உள்நுழையவும்.',
      ),
      designer: t(
        'Sign in to build your gift, add a message and choose where to send it.',
        'තෑග්ග සකස් කර පණිවිඩයක් එක් කරන්නත්, යවන ලිපිනය තෝරන්නත් පිවිසෙන්න.',
        'பரிசை வடிவமைத்து, வாழ்த்துச் செய்தியையும் முகவரியையும் சேர்க்க உள்நுழையவும்.',
      ),
      plans: t(
        'Sign in to create a refill or manage your next order.',
        'නැවත ඇණවුම් සැලසුම් කරන්න හෝ වෙනස් කරන්න පිවිසෙන්න.',
        'அடுத்த ஆர்டரைத் திட்டமிட அல்லது மாற்ற உள்நுழையவும்.',
      ),
      delivery: t(
        'Sign in to see where your order is and manage delivery.',
        'ඔබේ ඇණවුම තිබෙන තැන බලන්න සහ බෙදාහැරීම වෙනස් කරන්න පිවිසෙන්න.',
        'உங்கள் ஆர்டரின் நிலையைப் பார்த்து விநியோகத்தை நிர்வகிக்க உள்நுழையவும்.',
      ),
      play: t(
        'Sign in to play today’s game and keep your reward.',
        'අද තරගයට සහභාගී වී තෑග්ග ලබාගන්න පිවිසෙන්න.',
        'இன்றைய விளையாட்டில் பங்கேற்று வெகுமதியைப் பெற உள்நுழையவும்.',
      ),
      collect: t(
        'Sign in to keep your favourite recipes together.',
        'කැමති වට්ටෝරු එකම තැනක සුරකින්න පිවිසෙන්න.',
        'பிடித்த சமையல் குறிப்புகளைச் சேமிக்க உள்நுழையவும்.',
      ),
      post: t(
        'Sign in to vote, share a recipe or post a review.',
        'ඡන්දය දෙන්න, වට්ටෝරුවක් බෙදාගන්න හෝ අදහස් පළ කරන්න පිවිසෙන්න.',
        'வாக்களிக்க, சமையல் குறிப்பைப் பகிர அல்லது மதிப்பிட உள்நுழையவும்.',
      ),
      partner: t(
        'Sign in to start a partner application.',
        'හවුල්කාර අයදුම්පත පිරවීමට පිවිසෙන්න.',
        'கூட்டாளர் விண்ணப்பத்தைத் தொடங்க உள்நுழையவும்.',
      ),
      offer: t(
        'Sign in to apply this discount to your order.',
        'ඔබේ ඇණවුමට මේ වට්ටම ලබාගන්න පිවිසෙන්න.',
        'உங்கள் ஆர்டருக்கு இந்தத் தள்ளுபடியைப் பெற உள்நுழையவும்.',
      ),
    })[k] || t('Sign in to continue.', 'ඉදිරියට යන්න පිවිසෙන්න.', 'தொடர உள்நுழையவும்.')
  function badge(k: string) {
    return needs(k) && !active()
      ? '<span class="mBadge" title="' +
          sign() +
          '" role="img" aria-label="' +
          sign() +
          '">' +
          lock +
          '</span>'
      : ''
  }
  function block(k: string, fn: () => void) {
    if (!needs(k) || active()) return false
    if (state.scope) {
      reset()
      return true
    }
    if (box.open) return true
    nextAction = fn
    const headline = feature(k)
    const pic = ['designer', 'offer', 'play'].includes(k)
      ? 'hamper.webp'
      : ['collect', 'post', 'community'].includes(k)
        ? 'scene2.webp'
        : 'valley.webp'
    const hint = t('Preview only', 'පෙරදසුන පමණි', 'முன்னோட்டம் மட்டும்')
    box.innerHTML = `<div class="mScape" style="background-image:linear-gradient(0deg,#06291dc7,transparent 98%),url(${SiteModel.photo("media/" + pic)})">
    <button class="mClose" aria-label="${close()}" type="button">${icon('close')}</button>
    <div>${k === 'assistant' ? bimPortrait : ''}${lock}<span>${esc(site.brand)}</span></div>
   </div><div class="mBody"><h2 id="mHeading">${headline}</h2>
   <p id="mWhy">${reason(k)}</p>
   <div class="mError" role="alert" hidden></div>
   <button class="primary mEnter" autofocus>${icon('user')}${sign()}</button>
   <small>${hint}</small>
   <button class="mLater">${t('Continue as guest', 'ආගන්තුකයෙකු ලෙස ඉදිරියට යන්න', 'விருந்தினராகத் தொடரவும்')}</button></div>`
    box.querySelector<HTMLElement>('.mClose')!.onclick = box.querySelector<HTMLElement>(
      '.mLater',
    )!.onclick = cancel
    box.querySelector<HTMLElement>('.mEnter')!.onclick = enter
    if (!isPreview) window.BimViews.login({ title: headline, reason: reason(k), lang, complete, cancel })
    dismiss()
    box.showModal()
    box.scrollTop = 0
    return true
  }
  function cancel() {
    if (!busy) {
      nextAction = null
      box.close()
      window.BimViews.closeLogin()
    }
  }
  box.oncancel = (e) => {
    e.preventDefault()
    cancel()
  }
  box.onclick = (e) => {
    if (e.target !== box) return
    const r = box.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) cancel()
  }
  const problem = () =>
    t(
      'Could not confirm your account. Check your connection and allow site cookies, then try again.',
      'ගිණුම තහවුරු කළ නොහැක. සම්බන්ධතාව සහ cookies පරීක්ෂා කර නැවත උත්සාහ කරන්න.',
      'கணக்கை உறுதிப்படுத்த முடியவில்லை. இணைப்பையும் குக்கீகளையும் சரிபார்த்து மீண்டும் முயலவும்.',
    )
  async function request(op: string) {
    return window.BimLocal.shop(op, undefined, state.scope) as import('../catalog/storeData').MemberSession
  }
  function notify() {
    try {
      localStorage.setItem('bimketha.browser.shopUpdate', crypto.randomUUID())
    } catch {}
  }
  function mark() {
    document.body.classList.toggle('storeMember', active())
    const el = document.querySelector<HTMLElement>('#header .acc')
    if (el) {
      const label = active() ? feature('account') : sign()
      el.title = label
      el.setAttribute('aria-label', label)
    }
    clearTimeout(timer)
    if (active() && !isPreview) timer = setTimeout(reset, Math.max(0, state.until - Date.now() + 10))
  }
  async function enter() {
    if (busy || !box.open) return
    if (isPreview) {
      previewEntered = true
      const resume = nextAction
      cancel()
      mark()
      if (resume) resume()
      return
    }
  }
  async function complete() {
    const fresh = await request('access')
    if (!fresh.scope || !(fresh.until > Date.now())) throw Error()
    await BK.hydrate(fresh)
    const resume = nextAction
    nextAction = null
    box.close()
    window.BimViews.closeLogin()
    notify()
    mark()
    storefrontAppState.bag = validBag(get('bag', {}))
    $('count').textContent = String(count())
    storefrontAppState.likes = get('likes', []).filter((i) => P[+i])
    renderShop()
    for (const i of likes)
      document.querySelectorAll<HTMLElement>('.heart' + i).forEach((el) => el.classList.add('liked'))
    if (resume) resume()
  }
  function reset(switching = false) {
    state.until = 0
    state.scope = ''
    giftingGiftingState.clearGift()
    storefrontAppState.likes = []
    storefrontStorefrontState.selectedOffer = null
    box.close()
    shut()
    window.BimViews.closeDialog()
    dlg.replaceChildren()
    document.body.classList.remove('storeMember')
    const url = new URL(location.href)
    for (const key of ['discover', 'gift', 'v', 'file', 'item', 'type', 'offers'])
      url.searchParams.delete(key)
    if (switching) {
      url.pathname = ['/', '/si/', '/ta/'][lang]
      url.search = '?discover=account'
      url.hash = ''
    }
    location.replace(url.href)
  }
  async function leave(btn: HTMLButtonElement, switching = false) {
    if (busy || isPreview) return
    busy = true
    btn.disabled = true
    try {
      await BK.wait()
      await request('leave')

      notify()
      reset(switching)
    } catch {
      toast(problem())
      btn.disabled = false
      busy = false
    }
  }
  async function verify(checkPrices = false) {
    if (isPreview) return false
    try {
      const fresh = await request('access')
      if (fresh.scope && fresh.scope === state.scope && fresh.until > Date.now() && active())
        return !checkPrices || Flash.currentPrices(fresh)
      reset()
    } catch {
      toast(problem())
    }
    return false
  }
  async function sync() {
    if (busy || checking || isPreview) return
    checking = true
    try {
      const fresh = await request('access')
      if (state.scope !== fresh.scope || state.until !== fresh.until) {
        if (state.scope) reset()
        else location.reload()
      }
    } catch {
      if (state.scope && !active()) reset()
    } finally {
      checking = false
    }
  }
  window.addEventListener('storage', (e) => {
    if (e.key === 'bimketha.browser.shopUpdate') sync()
  })
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) sync()
  })
  if (!SiteModel.preview)
    setInterval(() => {
      if (!document.hidden && active()) sync()
    }, 45000)
  return { active, complete, block, badge, mark, leave, verify, reset, sign }
})()

export { Member }
