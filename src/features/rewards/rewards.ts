import type { Deal } from '../storefront/model'
import { c, F, s, day, L, openBox, action, metric } from '../explore/club'
import { money, get, set, sum, b, tr, esc, $, dlg, paused, count, shut } from '../storefront/start'
import { Member } from '../account/membership'
import { available, badgeTag, isPreview } from '../storefront/sections'
import { cart } from '../cart/checkout'
import { shop } from '../catalog/actions'
const limit = () => c.free && F('play') && c.goal > 0
const deliveryFee = (sum: number, fee: number) => (limit() && sum >= c.goal ? 0 : fee)
function progress(total: number) {
  if (!limit()) return ''
  return `<div class="ccGoal">${total >= c.goal ? s('Free delivery unlocked', 'නොමිලේ බෙදාහැරීම ලැබේ', 'இலவச விநியோகம்') : s('Add for free delivery', 'නොමිලේ බෙදාහැරීමට තව', 'இலவச விநியோகத்திற்கு இன்னும்') + ' · ' + money(c.goal - total)}<progress max="${c.goal}" value="${total}"></progress></div>`
}
function prize() {
  if (!Member.active()) return null
  const p = get('dailyPrize', null)
  return p?.day === day() ? { ...p, value: Math.min(p.value, c.prize) } : null
}
function deals(total: number, normal: Deal, qty: number) {
  if (!F('play')) return normal
  const p = prize(),
    winner = p?.claimed && !p.used && total >= c.min ? p.value : 0
  const bulk = qty >= c.bulkQty ? c.bulk : 0,
    best = Math.max(winner, bulk)
  const discount = Math.round((total * best) / 100)
  if (!best || discount <= (normal?.discount || 0)) return normal
  const daily = winner >= bulk
  return {
    key: daily ? 'daily' : 'volume',
    label: daily ? 'Daily reward' : 'Quantity offer',
    name: daily ? L('play') : s('Quantity offer', 'ප්‍රමාණ වට්ටම', 'அளவுத் தள்ளுபடி'),
    min: 0,
    discount,
  }
}
function consume(deal: Deal) {
  if (!Member.active()) return
  if (deal?.key === 'daily') set('dailyPrize', { ...prize(), used: true })
}
let spinning = false
function play(type?: string) {
  if (Member.block('play', () => play(type))) return
  if (!['spin', 'scratch'].includes(type || '')) type = c.game === 'scratch' ? 'scratch' : 'spin'
  const reward = prize(),
    wheel = type === 'spin'
  const vals = Array.from({ length: 6 }, (_, i) => Math.max(1, Math.round((c.prize * (i + 1)) / 6)))
  openBox(
    L('play'),
    `<div class="ccGame">${c.game === 'both' ? '<div class="ccRow">' + action(s('Spin', 'කරකවන්න', 'சுழற்று'), "play('spin')", wheel ? 'primary' : 'ccBtn') + action(s('Scratch', 'සූරන්න', 'சுரண்டு'), "play('scratch')", wheel ? 'ccBtn' : 'primary') + '</div>' : ''}
  ${wheel ? `<div class="ccWheel"><div id="ccDisc">${vals.map((v, i) => `<b style="transform:rotate(${i * 60 + 30}deg) translateY(-88px)">${v}%</b>`).join('')}</div></div>` : `<button class="ccScratch" onpointermove="if(event.buttons)Club.spin(false)" onclick="Club.spin(false)">${reward ? reward.value + '%' : s('Rub or tap to reveal', 'සූරා බලන්න', 'தேய்க்கவும்')}</button>`}
   <div id="ccWin" role="status">${reward ? rewardBlock(reward) : action(wheel ? s('Spin to win', 'කරකවා දිනන්න', 'சுழற்றி வெல்லுங்கள்') : s('Reveal', 'බලන්න', 'காட்டு'), 'spin(' + wheel + ')', 'primary')}</div>
  <small>${s('One play per account per Sri Lankan day. The best eligible product discount applies once.', 'දිනකට ගිණුමකට එක වාරයක්. අදාළ හොඳම වට්ටම එක් වරක් පමණි.', 'ஒரு நாளுக்கு ஒருமுறை. பொருந்தும் சிறந்த தள்ளுபடி ஒருமுறை கிடைக்கும்.')} ${c.min ? ' · ' + s('Minimum', 'අවම', 'குறைந்தபட்சம்') + ' ' + money(c.min) : ''}</small></div>
  ${progress(sum())}${available()
    .map((p, i) =>
      b(
        badgeTag + tr(p.title) + (p.end ? ' · ' + esc(p.end.replace('T', ' ')) : ''),
        'offerShow(available()[' + i + '])',
        'ccBtn',
      ),
    )
    .join('')}`,
  )
  if (wheel && reward) $('ccDisc').style.transform = 'rotate(' + (-(reward.idx || 0) * 60 - 30) + 'deg)'
}
function rewardBlock(p: import('../storefront/model').Prize) {
  return `<div class="ccLead">${p.value}%</div>${p.used ? s('Used today', 'අද භාවිත කළා', 'பயன்படுத்தப்பட்டது') : p.claimed ? b(s('Applied · Shop now', 'යෙදුවා · මිලදී ගන්න', 'சேர்த்தது · வாங்க'), 'shop()', 'primary') : action(s('Apply reward', 'වට්ටම ලබාගන්න', 'பரிசைப் பயன்படுத்து'), 'claim()', 'primary')}`
}
async function spin(wheel: HTMLElement) {
  if (Member.block('play', () => play())) return
  const target = $('ccWin')
  if (!target || prize() || spinning) return
  spinning = true
  if ((!isPreview && !(await Member.verify())) || !target.isConnected || !dlg.open || prize()) {
    spinning = false
    return
  }
  const idx = Math.floor(Math.random() * 6),
    p = { day: day(), idx, value: Math.max(1, Math.round((c.prize * (idx + 1)) / 6)), max: c.prize }
  set('dailyPrize', p)
  metric('spin')
  spinning = true
  const el = $('ccWin')
  el.textContent = '✦'
  if (wheel && $('ccDisc')) $('ccDisc').style.transform = 'rotate(' + (1800 - idx * 60 - 30) + 'deg)'
  if (!wheel && document.querySelector<HTMLElement>('.ccScratch'))
    document.querySelector<HTMLElement>('.ccScratch')!.classList.add('revealed')
  setTimeout(
    () => {
      spinning = false
      if (el.isConnected && dlg.open) {
        el.innerHTML = rewardBlock(p)
        if (!wheel) document.querySelector<HTMLElement>('.ccScratch')!.textContent = p.value + '%'
      }
    },
    paused ? 0 : wheel ? 1950 : 450,
  )
}
async function claim() {
  if (Member.block('play', () => play())) return
  if (
    !prize() ||
    prize()?.used ||
    !$('ccWin') ||
    (!isPreview && !(await Member.verify())) ||
    !$('ccWin') ||
    !dlg.open
  )
    return
  set('dailyPrize', { ...prize(), claimed: true })
  metric('claim.daily')
  if (count()) cart()
  else {
    shut()
    shop()
  }
}

export { play, spin, claim, progress, deals, consume, deliveryFee }
