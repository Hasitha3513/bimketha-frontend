import { Member } from '../account/membership'
import { bimPortrait } from './identity'
import {
  s,
  c,
  openBox,
  art,
  aName,
  F,
  action,
  metric,
  prod,
  id,
  items,
  link,
  line,
  moneyOf,
  entry,
  bagBtn,
} from '../explore/club'
import { lang, $, toast, C, likes, P, get, esc, money, tr } from '../storefront/start'
import { copyOr, isPreview, discountFor } from '../storefront/sections'
import { site } from '../storefront/core'
import { recipeCard } from '../recipes/reader'
import { stages } from '../cart/checkout'
import { giftRates, giftKind, giftTitle, giftingGiftingState, openGift } from '../gifting/hamper'
import { deliveryFee } from '../rewards/rewards'
import { Flash } from '../promotions/flash'
// Classify intent by cosine similarity to trilingual examples. Prices always come from this catalog.
const corpus = {
  gift: 'gift birthday hamper present box anniversary wedding for mum dad present hadanna thaggak thaagga thagi amma තෑග්ග තෑගි උපන්දිනය අම්මා තාත්තා සඳහා තෑග්ගක් பரிசு பிறந்தநாள் பெட்டி அம்மா',
  kitchen:
    'recipe recipes cook make how prepare tea pudding make hadanne uyanna කොහොමද වට්ටෝරු වට්ටෝරුව උයන්න හදන්නේ சமையல் சமைக்க செய்முறை',
  delivery:
    'delivery track shipping where order parcel status ගෙදර බෙදාහැරීම ඇණවුම කවදා බෙදා வழி விநியோகம் ஆர்டர் எப்போது',
  compare: 'compare difference versus vs cheaper සසඳන්න වෙනස වඩා ஒப்பிடு வேறுபாடு',
  shop: 'shop buy under budget find show suggest recommend price cost lkr rs products tea ගන්න මිල රු අඩු තේ සොයන්න வாங்க விலை பொருட்கள் தேநீர்',
}
const vec = (q: string) => {
  let out = new Map()
  for (const w of q
    .toLowerCase()
    .split(/[^\p{L}\p{M}]+/u)
    .filter(Boolean)) {
    out.set(w, (out.get(w) || 0) + 3)
    for (let i = 0; i < w.length - 2; i++) {
      const g = '~' + w.slice(i, i + 3)
      out.set(g, (out.get(g) || 0) + 1)
    }
  }
  return out
}
const norm = (v: Map<string, number>) => Math.sqrt([...v.values()].reduce((a, b) => a + b * b, 0)) || 1
const train = Object.entries(corpus).map(([k, a]) => [k, vec(a)] as const)
function intent(q: string) {
  const v = vec(q),
    scores: [string, number][] = train.map(([k, u]) => [
      k,
      [...v].reduce((n, [x, y]) => n + (u.get(x) || 0) * y, 0) / (norm(v) * norm(u)),
    ])
  const result = scores.sort((a, b) => b[1] - a[1])[0]
  return result[1] > 0.035 ? result[0] : 'shop'
}
let answer: number[] = [],
  lastIntent: string | null,
  recog: InstanceType<Window['SpeechRecognition']>
function assistant() {
  if (Member.block('assistant', () => assistant())) return
  lastIntent = null
  answer = []
  const prompts = [
    s('Gift under Rs. ', 'රු. ', 'பரிசு ரூ. ') + c.limit + (lang === 1 ? ' අඩුවෙන් තෑග්ගක්' : ''),
    s('Compare teas', 'තේ සසඳන්න', 'தேநீர் ஒப்பிடு'),
    s('Mango recipe', 'අඹ වට්ටෝරුව', 'மாம்பழம் சமையல்'),
    s('Track order', 'ඇණවුම බලන්න', 'ஆர்டர் நிலை'),
  ]
  openBox(
    art('assistant') + 'BIM AI',
    `<div class="ccBot">${bimPortrait}<div><div class="ccLead">${copyOr(c.intro, s('What can I help you find?', 'ඔබට හොයලා දෙන්න ඕනේ මොනවාද?', 'நீங்கள் எதைத் தேடுகிறீர்கள்?'))}</div><p>${s('On-device AI for products, budgets, recipes and orders.', 'භාණ්ඩ, මිල, වට්ටෝරු සහ ඇණවුම් සඳහා උපාංගයේ ක්‍රියා කරන AI සහායක.', 'பொருட்கள், விலை, சமையல் மற்றும் ஆர்டருக்கான சாதன AI.')}</p></div></div>
  <div class="ccRow">${prompts.map((p, i) => ([site.gifts, true, F('kitchen'), F('delivery')][i] ? action(p, 'ask(this.textContent)') : '')).join('')}</div>
  <div id="ccReply" aria-live="polite"></div>
  <form class="ccInput" data-shop-submit="ask"><input name="query" id="ccQuery" aria-label="${aName()}" autocomplete="off" placeholder="${s('Try “gift under 5000”', 'රු. 5000ට තෑග්ගක්', 'ரூ. 5000க்குள் பரிசு')}" maxlength="260" required>${c.voice && (window.SpeechRecognition || window.webkitSpeechRecognition) ? `<button type="button" class="ccBtn" aria-label="${s('Speak', 'කතා කරන්න', 'பேசுங்கள்')}" data-shop-click="Club.speak()">${art('mic')}</button>` : ''}<button class="primary">${s('Ask', 'අහන්න', 'கேள்')}</button></form>`,
  )
}
function speak() {
  if (Member.block('assistant', () => assistant())) return
  if (recog) recog.abort()
  recog = new (window.SpeechRecognition || window.webkitSpeechRecognition)()
  recog.lang = ['en-LK', 'si-LK', 'ta-IN'][lang]
  recog.onresult = (e) => {
    if ($('ccQuery')) ask(e.results[0][0].transcript)
  }
  recog.onerror = () =>
    toast(s('Please type your question.', 'ඔබේ ප්‍රශ්නය ලියන්න.', 'உங்கள் கேள்வியை எழுதுங்கள்.'))
  recog.start()
}
function ask(q: string) {
  if (Member.block('assistant', () => assistant())) return
  if (!(q = q.trim())) return
  metric('assistant')
  const amt = q.replace(/(\d),(?=\d)/g, '$1').match(/\d+(?:\.\d+)?(?:\s*k\b)?/i)?.[0]
  let type = intent(q)
  if (/gift|hamper|තෑග|පැක්|பரிசு|thagg|birthday/i.test(q)) type = 'gift'
  if (type === 'shop' && amt && lastIntent === 'gift' && !/tea|coffee|තේ|தேநீர்/.test(q)) type = 'gift'
  const budget = amt
    ? Math.floor(parseFloat(amt) * (/k/i.test(amt) ? 1000 : 1))
    : type === 'gift'
      ? c.limit
      : Infinity
  const prefer = q.toLowerCase().replace(/\bgift\b|\bhamper\b|තෑග්ගක්|பரிசு/g, '')
  const score = (i: number) =>
    [...prod(i).name, ...C[prod(i).cat]]
      .join(' ')
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 2 && prefer.includes(w)).length
  const stock = isPreview ? null : window.BimLocal.stock()
  const history = isPreview ? [] : window.BimLocal.viewed()
  const affinity = (i: number) =>
    Number(likes.includes(id(i))) * 3 +
    history.filter((n) => P[n]?.cat === prod(i).cat).length +
    Number(i === c.featured)
  const allP = items()
      .filter((i) => !stock || stock[id(i)] > 0)
      .sort((a, b) => score(b) - score(a) || affinity(b) - affinity(a)),
    matched = allP.filter((i) => score(i))
  lastIntent = type
  let body = ''
  if (type === 'kitchen' && F('kitchen')) {
    const idx = c.recipes
      .map((r, i) => [i, r.on ? r.items.reduce((n, j) => n + (matched.includes(j) ? 1 : 0), 0) : -1])
      .sort((a, b) => b[1] - a[1])[0]?.[0]
    body = c.recipes[idx]?.on ? recipeCard(idx) : link('kitchen')
  } else if (type === 'delivery' && F('delivery')) {
    const o = Member.active() ? get('orders', [])[0] : null
    body = (o ? line(esc(o.id), stages(!!o.shipping)[o.stage]) : '') + link('delivery')
  } else if (type === 'gift' && site.gifts) {
    const kind = /hamper|කූඩ|கூடை/i.test(q) ? 'hamper' : 'giftpack'
    const quote = (ids: number[]) => {
      const sub = moneyOf(ids)
      return (
        sub +
        giftRates[kind] +
        deliveryFee(sub, giftRates.delivery) -
        (discountFor(
          sub,
          ids.length,
          ids.reduce<Record<number, number>>((q, i) => {
            q[id(i)] = (q[id(i)] || 0) + 1
            return q
          }, {}),
        )?.discount || 0)
      )
    }
    const favorites = [c.featured, 0, 6, 2, 9, 7, 3, 10]
    const rank = (i: number) => (favorites.includes(i) ? favorites.indexOf(i) : 100)
    const selection = allP
      .filter((i) => i !== 5 || /heritage/i.test(q))
      .sort((a, b) => score(b) - score(a) || rank(a) - rank(b))
    // Choose at most three complementary packs, preserving explicit product preferences.
    const top = selection.slice(0, 28)
    let best = -1
    function choose(idx: number, ids: number[]) {
      if (ids.length) {
        const total = quote(ids)
        if (total <= budget) {
          const utility =
            ids.reduce((n, j) => n + score(j) * 50 + Math.max(0, 8 - rank(j)), 0) +
            new Set(ids.map((j) => prod(j).cat)).size * 10 +
            total / Math.max(1, budget)
          if (utility > best) {
            answer = ids
            best = utility
          }
        }
      }
      if (ids.length < 3) for (let j = idx; j < top.length; j++) choose(j + 1, ids.concat(top[j]))
    }
    answer = []
    choose(0, [])
    if (answer.length)
      body =
        line(
          giftKind(kind) + ' · ' + s('including delivery', 'ප්‍රවාහනය සමඟ', 'விநியோகத்துடன்'),
          money(quote(answer)),
        ) +
        answer.map((i) => entry(i, false)).join('') +
        action(giftTitle(), "makeGift('" + kind + "')", 'primary')
  } else {
    answer = (matched.length ? matched : allP)
      .filter((i) => Flash.unit(id(i)) <= budget)
      .slice(0, type === 'compare' ? 2 : 4)
    if (answer.length)
      body =
        answer
          .map((i) => entry(i) + (type === 'compare' ? '<p>' + tr(prod(i).desc) + '</p>' : ''))
          .join('') + bagBtn()
  }
  $('ccReply').innerHTML =
    '<span class="ccBubble">' +
    esc(q) +
    '</span>' +
    (body ||
      s(
        'Try a different product or a larger budget.',
        'වෙනත් භාණ්ඩයක් හෝ වැඩි මුදලක් යොදා බලන්න.',
        'வேறு பொருள் அல்லது அதிக தொகையை முயலவும்.',
      ))
  $('ccQuery').value = ''
  $('ccReply').scrollIntoView({ block: 'nearest' })
}
function makeGift(kind: string) {
  if (Member.block('designer', () => makeGift(kind))) return
  giftingGiftingState.gOrder = {
    kind,
    items: Object.fromEntries(answer.map((i) => [id(i), 1])),
    source: {},
    recipient: {},
    pay: 0,
  }
  openGift()
}

export { assistant, ask, speak, makeGift }
