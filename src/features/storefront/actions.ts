import { Club } from '../explore/club'
import { builder, buyTrio, chooseForTrio } from '../gifting/trio'
import { connectSound } from '../ambience/Sound'
import { toTaste } from '../home/reserve'
import {
  gChange,
  gClear,
  gExample,
  gJumpSummary,
  gOrder,
  gPick,
  gPlace,
  gProceed,
  gProductList,
  gSummary,
  giftStep,
  openGift,
  refreshTheme,
} from '../gifting/hamper'
import { toggleTheme, subscribeTheme, watchAppearance } from '../ambience/appearance'
import { Flash } from '../promotions/flash'
import { available, claimOffer, offerShow, storeGo } from '../storefront/sections'
import { Member } from '../account/membership'
import { Account } from '../account/security'
import { Customer, customerInbox, memberTools } from '../account/customer'
import {
  $,
  N,
  t,
  account,
  home,
  menu,
  shopHelp,
  shut,
  switchLang,
  toast,
  toggle,
} from '../storefront/start'
import { shop } from '../catalog/actions'
import { detail, saved, searchBox } from '../catalog/details'
import { add, cart, checkout } from '../cart/checkout'
import { applyFor, outlets, partnerWorkspace, partners, submitPartner } from '../partners/enrol'
import { manualScene, movie } from '../home/story'
// Only the listed actions are accepted. The data attributes never execute as code.
function activate(el: HTMLElement, token: string) {
  const match = /^([a-zA-Z.]+)\(([^()]*)\)$/.exec(token)
  if (!match) throw Error('Unknown shop action ' + token)
  const [, name, raw] = match
  const args = raw.replace(/[\[\]']/g, '').split(',')
  const [a, b, c] = args,
    i = Number(a),
    btn = el as HTMLButtonElement
  switch (name) {
    case 'select':
      if (el instanceof HTMLInputElement) el.select()
      return
    case 'addFlash':
      add(i)
      return Club.flash(el)
    case 'Club.open':
      return Club.open(a, b === undefined ? undefined : +b)
    case 'Club.ask':
      return Club.ask(el.textContent || '')
    case 'Club.look':
      return Club.look($('lotCode').value)
    case 'Club.dress':
      return Club.dress(a, +b, el)
    case 'Club.spin':
      return Club.spin(a === 'true')
    case 'Club.share':
      return Club.share(a, +b)
    case 'Club.play':
      return Club.play(a)
    case 'Club.makeGift':
      return Club.makeGift(a)
    case 'Club.planSave':
      return Club.planSave(btn)
    case 'Club.planAct':
      return Club.planAct(i, b, btn)
    case 'Club.planBuilder':
      return Club.planBuilder(!a || a === 'undefined' ? undefined : i, b ? +b : -1)
    case 'Club.planChange':
      return Club.planChange(Number($('ccPick').value), 1)
    case 'Club.vote':
      return Club.vote(i, +b)
    case 'Club.preset':
      return Club.preset(args.map(Number))
    case 'Customer.open':
      return Customer.open(a)
    case 'Customer.removeLike':
      return Customer.removeLike(i, btn)
    case 'Customer.request':
      return Customer.request(i, b === 'true', c === 'true')
    case 'Customer.setting':
      return Customer.setting(a, +b)
    case 'Customer.orderAction':
      return Customer.orderAction(i, b === 'true')
    case 'Customer.saveAddress':
      return Customer.saveAddress(btn, +b, c)
    case 'Customer.feature':
      return Customer.related(() => Club.open(a))
    case 'Customer.club':
      return Customer.related(() => Club.home())
    case 'Customer.kitchen':
      return Customer.related(() => Club.kitchen(a === 'true'))
    case 'Customer.delivery':
      return Customer.related(() => Club.delivery(i))
    case 'Customer.sample':
      return Customer.related(() => Club.sample(i))
    case 'Account.open':
      return Account.open(a)
    case 'Account.remove':
      return Account.remove(btn, b || '')
    case 'Account.challenge':
      return Account.challenge(a, {})
    case 'Account.migrate':
      return Account.migrate(btn)
    case 'Account.setup':
      return Account.setup(btn)
    case 'Member.switchAccount':
      return Member.leave(btn, true)
    case 'Member.leave':
      return Member.leave(btn)
    case 'Flash.addItem':
      return Flash.addItem(i, btn)
    case 'gPick':
      return gPick(a)
    case 'gChange':
      return gChange(i, +b)
    case 'openGift':
      return openGift(a === 'bag' ? 'bag' : a ? i : undefined)
    case 'offerShow':
      return offerShow(a ? available()[i] : undefined)
    case 'shop':
      return shop(a ? i : -1)
    case 'storeGo':
      return storeGo(a)
    case 'toggle':
      return toggle(a)
    case 'account':
      return account()
    case 'builder':
      return builder()
    case 'buyTrio':
      return buyTrio()
    case 'cart':
      return cart()
    case 'checkout':
      return checkout()
    case 'claimOffer':
      return claimOffer()
    case 'customerInbox':
      return customerInbox()
    case 'gClear':
      return gClear()
    case 'gExample':
      return gExample()
    case 'gJumpSummary':
      return gJumpSummary()
    case 'gPlace':
      return gPlace()
    case 'gProceed':
      return gProceed()
    case 'home':
      return home()
    case 'memberTools':
      return memberTools()
    case 'menu':
      return menu()
    case 'movie':
      return movie()
    case 'outlets':
      return outlets()
    case 'partnerWorkspace':
      return partnerWorkspace()
    case 'partners':
      return partners()
    case 'saved':
      return saved()
    case 'searchBox':
      return searchBox()
    case 'shopHelp':
      return shopHelp()
    case 'shut':
      return shut()
    case 'toggleTheme':
      return toggleTheme()
    case 'Account.device':
      return Account.device()
    case 'Flash.go':
      return Flash.go()
    case 'Club.home':
      return Club.home()
    case 'Club.loadDesign':
      return Club.loadDesign()
    case 'Club.saveDesign':
      return Club.saveDesign()
    case 'Club.shareDesign':
      return Club.shareDesign()
    case 'Club.speak':
      return Club.speak()
    case 'Club.scan':
      return Club.scan()
    case 'Club.installApp':
      return Club.installApp()
    case 'Club.claim':
      return Club.claim()
    case 'Club.effectsToggle':
      return Club.effectsToggle()
    case 'Club.seasonHome':
      return Club.seasonHome()
    case 'Club.plans':
      return Club.plans()
    case 'add':
      return add(i)
    case 'applyFor':
      return applyFor(i)
    case 'chooseForTrio':
      return chooseForTrio(i)
    case 'detail':
      return detail(i)
    case 'giftStep':
      return giftStep(i)
    case 'manualScene':
      return manualScene(i)
    case 'submitPartner':
      return submitPartner(i)
    case 'switchLang':
      return switchLang(i)
    case 'toTaste':
      return toTaste(i)
    case 'Flash.choose':
      return Flash.choose(i)
    case 'Flash.drop':
      return Flash.drop(i)
    case 'Customer.filter':
      return Customer.filter(i)
    case 'Customer.confirmRemove':
      return Customer.confirmRemove(i)
    case 'Customer.editAddress':
      return Customer.editAddress(i)
    case 'Customer.addOne':
      return Customer.addOne(i)
    case 'Club.recipe':
      return Club.recipe(i)
    case 'Club.join':
      return Club.join(i)
    case 'Club.delivery':
      return Club.delivery(i)
    case 'Club.reschedule':
      return Club.reschedule(i)
    case 'Club.reorder':
      return Club.reorder(i)
    case 'Club.sample':
      return Club.sample(i)
    case 'Club.passport':
      return Club.passport(a ? i : undefined)
    default:
      throw Error('Unknown shop action ' + name)
  }
}
function input(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement) {
  switch (el.dataset.shopInput) {
    case 'recipient':
      el.setCustomValidity('')
      gOrder.recipient[el.name] = el.value
      break
    case 'extra':
      gOrder.extraText = el.value
      el.setCustomValidity('')
      Club.updateGroup()
      break
    case 'giftSearch':
      $('gProducts').innerHTML = gProductList(el.value)
      break
  }
}
function change(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement) {
  switch (el.dataset.shopChange) {
    case 'attachment':
      if (el instanceof HTMLInputElement) return Club.attachment(el)
      return
    case 'post-kind': {
      const score = el.form?.elements.namedItem('score')
      if (score instanceof HTMLElement) score.hidden = el.value !== 'review'
      return
    }
    case 'post-product': {
      const kind = el.form?.elements.namedItem('kind')
      if (kind instanceof HTMLSelectElement) return Club.community(+el.value, kind.value)
      return
    }
    case 'track':
      return Club.delivery(+el.value)
    case 'gift-box':
      return Club.dress('box', +el.value)
    case 'gift-card':
      return Club.dress('card', +el.value)
    case 'surprise':
      return Club.dress('surprise', el instanceof HTMLInputElement && el.checked)
    case 'passport':
      return Club.passport(+el.value)
    case 'shipping':
      return Club.shipChange()
    case 'gift-pay':
      if (el instanceof HTMLSelectElement) {
        gOrder.pay = el.selectedIndex
        $('gBank').hidden = !gOrder.pay
      }
      return
    case 'slot':
      gOrder.slot = el.value
      return
  }
}

function submit(form: HTMLFormElement) {
  const [name, key] = form.dataset.shopSubmit!.split(':')
  switch (name) {
    case 'account':
      return Account.send(form, key)
    case 'ask':
      return Club.ask($('ccQuery').value)
    case 'post':
      return Club.post(form)
    case 'address':
      return Customer.saveAddress(form.querySelector('button')!, +key, 'edit')
    case 'gift':
      return gProceed()
  }
}
export function bindActions() {
  const scope = new AbortController()
  const options = { signal: scope.signal }
  scope.signal.addEventListener('abort', subscribeTheme(refreshTheme), { once: true })
  watchAppearance(scope.signal)
  connectSound(scope.signal, () => toast(t('Audio is unavailable', 'හඬ ලබා ගත නොහැක', 'ஒலி கிடைக்கவில்லை')))
  document.addEventListener(
    'click',
    (e) => {
      const el = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-shop-click]') : null
      if (el?.dataset.shopClick && !el.matches(':disabled')) {
        e.preventDefault()
        void activate(el, el.dataset.shopClick)
      }
    },
    options,
  )
  document.addEventListener(
    'submit',
    (e) => {
      if (e.target instanceof HTMLFormElement && e.target.dataset.shopSubmit) {
        e.preventDefault()
        void submit(e.target)
      }
    },
    options,
  )
  for (const type of ['input', 'change'] as const)
    document.addEventListener(
      type,
      (e) => {
        const el = e.target
        if (
          el instanceof HTMLInputElement ||
          el instanceof HTMLSelectElement ||
          el instanceof HTMLTextAreaElement
        ) {
          if (type === 'change') void change(el)
          else input(el)
        }
      },
      options,
    )
  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.buttons && e.target instanceof Element && e.target.closest('[data-scratch]'))
        void Club.spin(false)
    },
    options,
  )
  document.addEventListener(
    'dragstart',
    (e) => {
      const id =
        e.target instanceof Element && e.target.closest<HTMLElement>('[data-gift-item]')?.dataset.giftItem
      if (id) e.dataTransfer?.setData('text/plain', id)
    },
    options,
  )
  for (const kind of ['dragover', 'dragleave', 'drop'] as const)
    document.addEventListener(
      kind,
      (e) => {
        const area = e.target instanceof Element && e.target.closest('[data-gift-drop]')
        if (!area) return
        e.preventDefault()
        area.classList.toggle('dragging', kind === 'dragover')
        if (kind === 'drop') Club.drop(e)
      },
      options,
    )
  return () => scope.abort()
}
