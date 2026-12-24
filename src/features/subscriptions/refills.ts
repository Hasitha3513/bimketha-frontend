import {
  items,
  s,
  opts,
  key,
  openBox,
  L,
  action,
  list,
  c,
  day,
  save,
  line,
  prod,
  api,
  metric,
  wait,
  next,
  id,
} from '../explore/club'
import { Member } from '../account/membership'
import { bag, lang, N, icon, addText, $, tr, money, toast, dlg, esc } from '../storefront/start'
import { gTotalLabel } from '../gifting/hamper'
import { isPreview } from '../storefront/sections'
import { add, cart } from '../cart/checkout'
let planList: import('../community/community').Plan[] = [],
  planItems: Record<string, number> = {},
  planIndex = -1
const availPlan = () =>
  Object.keys(planItems)
    .map(Number)
    .filter((j) => items().includes(j))
const repeatLabel = () => s('Repeat every', 'නැවත ඇණවුම', 'இடைவெளி')
const dayText = (n: number) => n + ' ' + s('days', 'දින', 'நாட்கள்')
const intervalOpts = (sel: number) =>
  opts(
    [7, 14, 30, 60].map((n) => [n, dayText(n)]),
    sel,
  )
function planBuilder(i?: number, edit = -1) {
  if (Member.block('plans', () => planBuilder(i, edit))) return
  planIndex = edit
  const p = planList[edit]
  planItems = p
    ? JSON.parse(p.contents)
    : i !== undefined
      ? { [i]: 1 }
      : Object.fromEntries(
          Object.entries(bag)
            .filter(([k]) => key(+k) !== undefined)
            .map(([k, n]) => [key(+k), n]),
        )
  if (!availPlan().length && items().length) planItems[items()[0]] = 1
  const presets = [
    [0, 3],
    [1, 2, 4],
    [0, 6, 7, 9],
  ]
  openBox(
    L('plans'),
    `<div class="ccRow">${[s('Tea club', 'තේ එකතුව', 'தேநீர்'), s('Spice box', 'කුළුබඩු', 'மசாலா'), s('Family', 'පවුලට', 'குடும்பம்')].map((l, i) => action(l, 'preset([' + presets[i] + '])')).join('')}</div><div id="ccPlanItems"></div>
   <div class="ccInput"><select id="ccPick" aria-label="${N()[1]}">${list(items()[0])}</select>${action(icon('plus') + addText().split(' ')[0], "planChange(+document.getElementById('ccPick').value,1)")}</div>
   <label>${repeatLabel()}<select id="ccDays">${intervalOpts(p?.days || c.days)}</select></label>
   <label>${s('First refill', 'මුල් දිනය', 'முதல் தேதி')}<input type="date" id="ccDue" min="${day()}" value="${p?.due >= day() ? p.due : day()}" required></label>
   <small>${s('Your refill is prepared automatically when you next visit on or after the due date. Check the current price before checkout. No automatic payments.', 'දිනය පැමිණි පසු නැවත පිවිසෙන විට භාණ්ඩ එකතුව සූදානම් වේ. මිල තහවුරු කරන්න. මුදල් ස්වයංක්‍රීයව අය නොකෙරේ.', 'குறித்த நாளில் அல்லது பிறகு வரும்போது பொருட்கள் தயாராகும். விலையை உறுதிப்படுத்தவும். தானியங்கி கட்டணம் இல்லை.')}</small>
   ${action(save(), 'planSave(this)', 'primary')}${action(L('plans'), 'plans()')}`,
  )
  paintPlan()
}
function preset(ids: number[]) {
  planItems = Object.fromEntries(ids.filter((i) => items().includes(i)).map((i) => [i, 1]))
  paintPlan()
}
function paintPlan() {
  const keys = availPlan()
  window.BimViews.refill({
    lines: keys.map((i) => ({
      id: i,
      name: prod(i).name[lang] || prod(i).name[0],
      quantity: planItems[i],
    })),
    total: money(keys.reduce((a, i) => a + planItems[i] * prod(i).price, 0)),
    label: gTotalLabel(),
    more: s('Increase', 'වැඩි කරන්න', 'அதிகரி'),
    less: s('Decrease', 'අඩු කරන්න', 'குறைக்க'),
    change: planChange,
  })
}
function planChange(i: number, n: number) {
  planItems[i] = Math.min(99, (planItems[i] || 0) + n)
  if (!planItems[i]) delete planItems[i]
  paintPlan()
}
async function planSave(btn: HTMLButtonElement) {
  if (Member.block('plans', () => plans())) return
  if (!$('ccDue').reportValidity() || !availPlan().length)
    return toast(s('Choose products and date', 'භාණ්ඩ සහ දිනය තෝරන්න', 'பொருள், தேதி தேர்ந்தெடுங்கள்'))
  const body = {
    action: 'save',
    id: planList[planIndex]?.id,
    items: Object.fromEntries(availPlan().map((i) => [i, planItems[i]])),
    days: +$('ccDays').value,
    due: $('ccDue').value,
  }
  btn.disabled = true
  try {
    await api('plans', body)
    metric('subscribe')
    if (btn.isConnected && dlg.open) plans()
  } catch (error) {
    const e = error as Error & { status?: number; reason?: string }
    btn.disabled = false
    toast(e.message)
  }
}
async function plans(i?: number) {
  if (Member.block('plans', () => plans(i))) return
  if (i !== undefined) return planBuilder(i)
  openBox(
    L('plans'),
    action('+ ' + s('Create a refill', 'නැවත ඇණවුමක් හදන්න', 'புதிய சந்தா'), 'planBuilder()', 'primary') +
      `<div class="ccStack" id="ccPlans">${wait()}</div>`,
  )
  const el = $('ccPlans')
  try {
    const data = isPreview ? { plans: [] } : await api('plans')
    if (!el.isConnected) return
    planList = data.plans
    el.innerHTML =
      planList
        .map((a, k) => {
          const obj = JSON.parse(a.contents),
            pause = a.status === 'paused'
          return `<article class="ccPaper"><b>${Object.entries(obj)
            .map(([j, n]) => (prod(+j) ? tr(prod(+j).name) : '—') + ' × ' + n)
            .join(
              ' · ',
            )}</b><p>${pause ? s('Paused', 'තාවකාලිකව නතර කර ඇත', 'இடைநிறுத்தம்') : next() + ' · ' + esc(a.due)} · ${dayText(a.days)}</p>
    <div class="ccRow">${action(a.ready ? s('Refill ready · Add to bag', 'සූදානම් · මල්ලට දාන්න', 'தயார் · பையில் சேர்') : s('Order now', 'දැන් ගන්න', 'இப்போது வாங்க'), 'planAct(' + k + ",'collect',this)", a.ready ? 'primary' : 'ccBtn')}
    ${action(pause ? s('Resume', 'අරඹන්න', 'தொடர்') : s('Pause', 'නවතන්න', 'இடைநிறுத்து'), 'planAct(' + k + ",'" + (pause ? 'active' : 'paused') + "',this)")}
    ${action(s('Skip', 'මඟහරින්න', 'தவிர்'), 'planAct(' + k + ",'skip',this)")}${action(s('Edit', 'වෙනස් කරන්න', 'திருத்து'), 'planBuilder(undefined,' + k + ')')}${action(s('Cancel', 'අවලංගු කරන්න', 'ரத்து'), 'planAct(' + k + ",'cancel',this)")}</div></article>`
        })
        .join('') ||
      `<p>${s('Start with the products in your bag or build a new selection.', 'මල්ලේ භාණ්ඩවලින් හෝ අලුත් තේරීමකින් පටන් ගන්න.', 'பையில் உள்ள பொருட்கள் அல்லது புதிய தொகுப்பைத் தேர்ந்தெடுக்கவும்.')}</p>`
  } catch (error) {
    const e = error as Error & { status?: number; reason?: string }
    el.textContent = e.message
  }
}
async function planAct(i: number, action: string, btn: HTMLButtonElement) {
  if (Member.block('plans', () => plans())) return
  const p = planList[i],
    obj: Record<string, number> = JSON.parse(p.contents)
  if (
    action === 'cancel' &&
    !confirm(s('Cancel this subscription?', 'මෙම සැලැස්ම අවලංගු කරන්නද?', 'சந்தாவை ரத்து செய்யவா?'))
  )
    return
  if (action === 'collect' && Object.keys(obj).some((k) => !items().includes(+k)))
    return planBuilder(undefined, i)
  btn.disabled = true
  try {
    if (
      action === 'collect' &&
      Object.entries(obj).some(([k, n]) => n + (bag[id(+k)] || 0) > (window.BimLocal.stock()[id(+k)] || 0))
    )
      throw Error(s('Not enough stock', 'තොග ප්‍රමාණවත් නැහැ', 'போதிய இருப்பு இல்லை'))
    await api('plans', { id: p.id, action })
    if (action === 'collect') {
      Object.entries(obj).forEach(([k, n]) => add(id(+k), n))
      cart()
    } else plans()
  } catch (error) {
    const e = error as Error & { status?: number; reason?: string }
    btn.disabled = false
    toast(e.message)
  }
}

export { plans, planBuilder, planSave, planAct, planChange, preset }
