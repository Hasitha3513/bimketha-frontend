import { t, show, P, tr, esc, money, icon, addText, $ } from '../storefront/start'
import { Flash } from '../promotions/flash'
import { add, cart } from '../cart/checkout'
// Build a trio shares the catalog, flash prices and shopping bag.
let trio: number[] = []
const trioName = () => t('Build a trio', 'තුනක් තෝරන්න', 'மூன்றைத் தேர்ந்தெடுக்க')
function builder() {
  show(
    trioName(),
    `<p>${t('Select three different products. Tap again to remove one.', 'වෙනස් නිෂ්පාදන තුනක් තෝරන්න. ඉවත් කිරීමට නැවත ඔබන්න.', 'வேறு வேறு மூன்று பொருட்களைத் தேர்ந்தெடுக்கவும். நீக்க மீண்டும் அழுத்தவும்.')}</p><div id="builder">
 ${P.map((p, i) => (p.hidden ? '' : `<button data-item="${i}" aria-pressed="false" data-shop-click="chooseForTrio(${i})"><img src="${p.img}" alt=""><span>${tr(p.name)}<small>${esc(p.size)} · ${money(Flash.unit(i))}</small></span><i>${icon('check')}</i></button>`)).join('')}</div><div class="row tray"><strong id="bundleSum"></strong><button class="primary" id="sendTrio" data-shop-click="buyTrio()">${icon('bag')}${addText()}</button></div>`,
    'big pickBox',
  )
  renderTrio()
}
function chooseForTrio(i: number) {
  trio = trio.includes(i) ? trio.filter((x) => x !== i) : trio.length < 3 ? [...trio, i] : trio
  renderTrio()
}
function renderTrio() {
  document.querySelectorAll<HTMLButtonElement>('#builder button').forEach((el, i) => {
    el.setAttribute('aria-pressed', String(trio.includes(Number(el.dataset.item))))
    el.disabled = trio.length === 3 && !trio.includes(Number(el.dataset.item))
  })
  $('bundleSum').textContent =
    trio.length + ' / 3   ·   ' + money(trio.reduce((n, i) => n + Flash.unit(i), 0))
  $('sendTrio').disabled = trio.length !== 3
}
function buyTrio() {
  if (trio.length === 3) {
    trio.forEach((i) => add(i))
    trio = []
    cart()
  }
}

export { trioName, builder, trio, chooseForTrio, renderTrio, buyTrio }
