import type { GiftDraft } from '../storefront/model'
import {
  s,
  c,
  F,
  opts,
  action,
  save,
  art,
  key,
  items,
  id,
  metric,
  shareUrl,
  getURL,
  msg,
  wait,
  qr,
  openBox,
} from '../explore/club'
import {
  gOrder,
  gSave,
  gRefresh,
  gChange,
  openGift,
  giftStep,
  giftingGiftingState,
  gValidate,
  gFields,
  gSummary,
  gTotalLabel,
  gPrices,
  gAddressText,
  giftTitle,
} from './hamper'
import { icon, get, pic, tr, P, esc, set, toast, params, $, money } from '../storefront/start'
import { site } from '../storefront/core'
import { Member } from '../account/membership'
import { slotOpts } from '../delivery/guide'
import { isPreview } from '../storefront/sections'
// Gift designs keep personal messages out of reusable templates and share URLs.
const ribbons = ['#174a39', '#993049', '#c8943f', '#476892']
const ribbonLabels = () => [
  s('Pine', 'කොළ', 'பச்சை'),
  s('Berry', 'රතු', 'சிவப்பு'),
  s('Gold', 'රන්', 'தங்கம்'),
  s('Ocean', 'නිල්', 'நீலம்'),
]
const cardNames = () => [
  s('Botanical', 'පත්‍ර', 'இலை'),
  s('Celebration', 'සැමරුම', 'கொண்டாட்டம்'),
  s('Minimal', 'සරල', 'எளிமை'),
]
const finishes = () => [
  s('Classic', 'සාමාන්‍ය', 'வழக்கம்'),
  s('Kraft', 'ක්‍රාෆ්ට්', 'கிராஃப்ட்'),
  s('Midnight', 'තද නිල්', 'அடர் நீலம்'),
]
const design = () => (gOrder.design ??= { ribbon: c.ribbon, card: 0, box: 0, surprise: false })
function giftOptions() {
  if (!F('designer')) return ''
  const d = design()
  return `<div class="ccCustomize"><div class="ccRow"><b>${s('Ribbon', 'රිබන්', 'ரிப்பன்')}</b>${ribbons.map((color, i) => `<button type="button" class="ccDot" style="background:${color}" aria-label="${ribbonLabels()[i]}" aria-pressed="${d.ribbon === i}" onclick="Club.dress('ribbon',${i},this)">${d.ribbon === i ? icon('check') : ''}</button>`).join('')}
  <select aria-label="${s('Finish', 'පෙනුම', 'தோற்றம்')}" onchange="Club.dress('box',+this.value)">${opts(
    finishes().map((x, i) => [i, x]),
    d.box,
  )}</select>
  <select aria-label="${s('Card', 'කාඩ්පත', 'அட்டை')}" onchange="Club.dress('card',+this.value)">${opts(
    cardNames().map((x, i) => [i, x]),
    d.card,
  )}</select></div>
  <div class="ccRow">${action(save(), 'saveDesign()')}${get('myDesign', null) ? action(s('Load', 'විවෘත කරන්න', 'திறக்க'), 'loadDesign()') : ''}${c.share ? action(art('share') + s('Share design', 'බෙදාගන්න', 'பகிர்'), 'shareDesign()') : ''}
  <label class="ccCheck"><input type="checkbox" ${d.surprise ? 'checked' : ''} onchange="Club.dress('surprise',this.checked)">${s('Hide sender', 'යවන්නා සඟවන්න', 'அனுப்புநரை மறை')}</label></div></div>`
}
function dress(k: string, v: string | number | boolean, el?: HTMLElement) {
  if (k === 'card' || k === 'ribbon' || k === 'box') design()[k] = Number(v)
  else if (k === 'surprise') design().surprise = !!v
  if (k === 'ribbon' && el?.parentNode)
    el.parentNode.querySelectorAll('button').forEach((x) => {
      x.setAttribute('aria-pressed', String(x === el))
      x.innerHTML = x === el ? icon('check') : ''
    })
  gSave()
  gRefresh()
}
function giftArtLive() {
  const d = design(),
    picked = Object.keys(gOrder.items)
  return `<div class="ccStage box${d.box} ${gOrder.kind}" style="--ribbon:${ribbons[d.ribbon]}" ondragover="event.preventDefault();this.classList.add('dragging')" ondragleave="this.classList.remove('dragging')" ondrop="Club.drop(event)">
   <div class="ccPacks">${
     picked
       .slice(0, 6)
       .map(
         (i) =>
           `<img src="${pic(+i)}" title="${tr(P[+i].name)} × ${gOrder.items[i]}" alt="${tr(P[+i].name)}">`,
       )
       .join('') ||
     '<span>' + s('Drop products here', 'භාණ්ඩ මෙතැනට දමන්න', 'இங்கே சேர்க்கவும்') + '</span>'
   }</div>
   <div class="ccParcel"><span>${esc(site.brand)}</span><i></i></div><div class="ccNote card${d.card}">${[icon('leaf'), '✧', esc(site.brand)][d.card]}</div>
   ${picked.length > 6 ? '<small>+' + (picked.length - 6) + '</small>' : ''}</div>`
}
function drop(e: DragEvent) {
  e.preventDefault()
  const n = e.dataTransfer?.getData('text/plain') || ''
  if (/^\d+$/.test(n) && P[+n] && !P[+n].hidden) gChange(+n, 1)
}
function template() {
  const { ribbon, card, box } = design()
  return {
    kind: gOrder.kind,
    items: Object.fromEntries(
      Object.entries(gOrder.items)
        .filter(([j]) => key(+j) !== undefined)
        .map(([j, n]) => [key(+j), n]),
    ),
    design: { ribbon, card, box },
  }
}
function saveDesign() {
  if (Member.block('designer', () => openGift())) return
  set('myDesign', template())
  giftStep(0)
  toast(
    s(
      'Design saved without personal details',
      'පුද්ගලික දත්ත රහිතව සුරැකුණා',
      'தனிப்பட்ட விவரங்கள் இல்லாமல் சேமிக்கப்பட்டது',
    ),
  )
}
function loadDesign(v = get('myDesign', null)) {
  if (Member.block('designer', () => loadDesign(v))) return
  const obj = Object.fromEntries(
    Object.entries(v?.items || {})
      .filter(([j, n]) => items().includes(+j) && Number.isInteger(n) && n > 0 && n <= 99)
      .map(([j, n]) => [id(+j), n]),
  )
  const d = v?.design || { box: 0, ribbon: 0, card: 0 },
    cap = (x: number, max: number) => (Number.isInteger(x) && x >= 0 && x <= max ? x : 0)
  giftingGiftingState.gOrder = {
    kind: v?.kind === 'hamper' ? 'hamper' : 'giftpack',
    items: obj,
    source: {},
    recipient: {},
    pay: 0,
    design: { box: cap(d.box, 2), ribbon: cap(d.ribbon, 3), card: cap(d.card, 2) },
  }
  openGift()
}
function shareDesign() {
  if (Member.block('designer', () => openGift())) return
  metric('share')
  shareUrl(getURL('gift', { v: JSON.stringify(template()) }), site.brand)
}
function restoreLink() {
  if (Member.block('designer', () => restoreLink())) return
  try {
    loadDesign(JSON.parse(params.get('v') || ''))
  } catch {
    openGift()
  }
}
function groupInput() {
  if (!F('designer') || !c.group) return ''
  return `<details class="ccBulk" ${gOrder.extraText ? 'open' : ''}><summary>${s('Send the same gift to more people', 'තවත් අයට මෙම තෑග්ග යවන්න', 'மேலும் பலருக்கு அனுப்பவும்')}</summary>
   <p>${s('Up to 9 more sample recipients. One per line. The same gift, card and time apply. Fees are per address.', 'අමතර ආදර්ශ ලිපින 9ක් දක්වා. එක පේළියකට එක් අයෙක්. එක් ලිපිනයකට වෙනම ගාස්තු.', 'மேலும் 9 மாதிரி முகவரிகள் வரை. வரிக்கு ஒருவர். ஒவ்வொரு முகவரிக்கும் தனிக் கட்டணம்.')}</p>
   <label>${s('Name | Phone | Street | City', 'නම | දුරකථනය | වීදිය | නගරය', 'பெயர் | தொலைபேசி | தெரு | நகரம்')}<textarea rows="3" id="ccGroup" maxlength="2600" placeholder="A. Sample | 0770000000 | 12 Sample Lane | Kandy" oninput="gOrder.extraText=this.value;this.setCustomValidity('');Club.updateGroup()">${esc(gOrder.extraText || '')}</textarea></label></details>`
}
function updateGroup() {
  const input = $('ccGroup')
  if (!input) return true
  const rows = input.value
    .split(/\r?\n/)
    .filter((x) => x.trim())
    .map((x) => x.split('|').map((y) => y.trim()))
  const ok =
    rows.length <= 9 &&
    rows.every(
      (row) =>
        row.length === 4 &&
        ['name', 'phone', 'address', 'city'].every(
          (k, i) => !gValidate(k, row[i]) && row[i].length <= gFields()[k][1],
        ),
    )
  input.setCustomValidity(
    ok
      ? ''
      : s(
          'Check each recipient and all four columns.',
          'සියලුම නම්, දුරකථන හා ලිපින බලන්න.',
          'அனைத்து நான்கு புலங்களையும் சரிபார்க்கவும்.',
        ),
  )
  gOrder.others = ok ? rows.map(([name, phone, address, city]) => ({ name, phone, address, city })) : []
  $('gSummary').innerHTML = gSummary(1)
  $('gLive').textContent = gTotalLabel() + ' · ' + money(gPrices().total)
  return ok
}
function addresses(rows: import('../orders/fulfillment').Recipient[] = []) {
  return rows
    .map(
      (r) =>
        `<div class="ccReview"><strong>${esc(r.name)}</strong> · ${esc(r.phone)}<p>${gAddressText(r)}</p></div>`,
    )
    .join('')
}
function giftExtra() {
  return (
    '<div class="ccStack">' +
    groupInput() +
    (F('delivery')
      ? `<label>${s('Time slot', 'වේලාව', 'நேரம்')}<select onchange="gOrder.slot=this.value">${slotOpts(gOrder.slot)}</select></label>`
      : '') +
    (F('designer') && c.media
      ? `<label>${s('Photo, voice note or video · sample only', 'ඡායාරූපයක්, හඬක් හෝ වීඩියෝවක් · ආදර්ශ පමණි', 'படம், குரல் அல்லது காணொளி · மாதிரி மட்டும்')} · 8 MB<input type="file" accept="image/jpeg,image/png,image/webp,audio/mpeg,audio/webm,audio/wav,audio/ogg,audio/mp4,video/mp4,video/webm" onchange="Club.attachment(this)"></label><div id="ccAttach" aria-live="polite">${mediaMarkup(gOrder.attachment)}</div>`
      : '') +
    '</div>'
  )
}
const mediaMarkup = (v?: { id: string | null; type: string | null }) =>
  !v || !/^[a-f0-9-]{36}$/.test(v.id || '') || !window.BimLocal.media(v.id || '')
    ? ''
    : v.type === 'image'
      ? `<img class="ccMedia" alt="" src="${window.BimLocal.media(v.id || '')}">`
      : v.type === 'video'
        ? `<video class="ccMedia" controls src="${window.BimLocal.media(v.id || '')}"></video>`
        : `<audio class="ccMedia" controls src="${window.BimLocal.media(v.id || '')}"></audio>`
async function attachment(input: HTMLInputElement) {
  if (Member.block('designer', () => openGift())) return
  const f = input.files?.[0],
    out = $('ccAttach'),
    btn = $('gNext'),
    o = gOrder
  if (!f || isPreview) return (out.textContent = msg())
  out.textContent = wait()
  btn.disabled = true
  delete o.attachment
  try {
    if (f.size > 8388608) throw Error()
    o.attachment = await window.BimLocal.upload(f, true)
    out.innerHTML = mediaMarkup(o.attachment)
  } catch {
    out.textContent = s('Upload failed. Try a smaller file.', 'ගොනුව එක් කළ නොහැක.', 'பதிவேற்றம் தோல்வி.')
  } finally {
    btn.disabled = false
  }
}
function giftReview(
  d?: import('../storefront/model').GiftDesign,
  a?: import('../storefront/model').Attachment,
  slot?: string | null,
) {
  if (arguments.length === 0) {
    d = gOrder?.design
    a = gOrder?.attachment
    slot = gOrder?.slot
  }
  return (
    (d && F('designer')
      ? `<div class="ccReview card${d.card}">${finishes()[d.box]} · ${ribbonLabels()[d.ribbon]} · ${cardNames()[d.card]} ${d.surprise ? ' · ' + s('Anonymous', 'නිර්නාමික', 'பெயரில்லா') : ''}</div>`
      : '') +
    (slot ? '<p>' + esc(slot) + '</p>' : '') +
    (a
      ? mediaMarkup(a) +
        qr(getURL('greeting', { file: a.id, type: a.type })) +
        '<small>' +
        s(
          'Private demo QR · requires this signed-in account',
          'පෞද්ගලික QR · මෙම ගිණුමෙන් පිවිසෙන්න',
          'தனிப்பட்ட QR · இதே கணக்கில் உள்நுழையவும்',
        ) +
        '</small>'
      : '')
  )
}
function greeting() {
  if (Member.block('designer', () => greeting())) return
  openBox(giftTitle(), mediaMarkup({ id: params.get('file'), type: params.get('type') }))
}

export {
  restoreLink,
  greeting,
  updateGroup,
  addresses,
  giftOptions,
  giftExtra,
  giftArtLive,
  giftReview,
  dress,
  drop,
  saveDesign,
  loadDesign,
  shareDesign,
  attachment,
}
