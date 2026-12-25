import {addVariant} from '../catalog/variants'
import { logo } from '../../shared/brand'
import { renderInspector } from './Inspector'
import { BK, SiteModel, RecipeBook, ClubData, SeasonCalendar, createQR, Sales } from '../storefront/core'
import {
  editingRecipe,
  recipesEditorState,
  recipePanel,
  recipeAction,
  recipeRows,
  shopLinks,
  linkedCount,
} from '../recipes/editor'
import {
  saleNo,
  salePanel,
  saleAction,
  promotionsFlashEditorState,
  stockRows,
  priceNote,
  statusOf,
  chooseStock,
  stockTime,
  stockQuery,
} from '../promotions/flash-editor'
import { testDate, seasonsEditorState, localDay, updateCalendar } from '../seasons/editor'
import { activity, manage, feed } from '../community/moderation'
import { featurePanel, featureCheck } from './settings'
import { general, styleTab, navTab, homeTab, blocksTab } from './appearance'
import { catalogTab } from '../catalog/editor'
import { guideSettings } from '../buying-guides/model'
import { giftTab } from '../gifting/editor'
import { promos, quickOffer, addPromotions } from '../promotions/offers-editor'
// Administration only. Drafts remain local until explicitly published.

const $id = <K extends string>(id: K) =>
    document.getElementById(id) as K extends 'cDialog'
      ? HTMLDialogElement
      : K extends 'custView'
        ? HTMLIFrameElement
        : K extends 'cNotice'
          ? HTMLElement & { timer?: number }
          : K extends 'cFields'
            ? HTMLElement
            : HTMLInputElement,
  E = BK.escape,
  live = SiteModel.live
let revision = live.revision,
  source = SiteModel.defaults(live.content)
let saved = BK.get<{ revision: number; data: typeof source; token?: string } | null>('editorDraft', null),
  draft = structuredClone(saved && saved.revision === revision ? SiteModel.defaults(saved.data) : source)
let changed = !!saved && saved.revision === revision,
  conflict = !!saved && saved.revision !== revision,
  lang = 0,
  handset = false,
  mode = draft.theme,
  sel = 0,
  pick = 0,
  catIndex = 0,
  bl = 0
let wait: number,
  busy = false,
  section = 'home'
const query = new URLSearchParams(location.search)
const tabs = [
  ['features', 'Customer features', 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
  ['insights', 'Activity & reviews', 'M4 3v18h17M8 16v-5m5 5V6m5 10v-4'],
  ['site', 'General', 'M3 4h18v16H3zM3 9h18M9 10v10'],
  [
    'style',
    'Appearance',
    'M12 3a9 9 0 0 0 0 18q3 0 2-3t3-3q5 0 4-5a9 9 0 0 0-9-7ZM8 9v1m5-4v1m4 3v1M7 14v1',
  ],
  ['nav', 'Navigation', 'M3 6h18M3 12h18M3 18h18'],
  ['home', 'Homepage', 'M3 11L12 3l9 8v10h-7v-6h-4v6H3z'],
  ['blocks', 'Sections', 'M3 3h18v6H3zM3 13h8v8H3zM15 13h6v8h-6z'],
  ['catalog', 'Catalog', 'M4 6l8-3 8 3v12l-8 3-8-3zM4 6l8 4 8-4M12 10v11'],
  ['recipes', 'Recipe book', 'M12 6C8 3 5 3 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 2v14'],
  [
    'gifts',
    'Gifting',
    'M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C4 8 4 3 8 3Q10 3 12 8Q14 3 16 3C20 3 20 8 12 8',
  ],
  ['offers', 'Offers & popups', 'M3 3h9l9 9-9 9-9-9zM8 8v.4'],
  ['flash', 'Flash sales', 'M13 2 4 14h7l-1 8L20 9h-8z'],
  ['footer', 'Story & footer', 'M3 5h18v14H3zM3 14h18M8 14v5'],
  ['versions', 'History', 'M3 11a9 9 0 1 1 3 8M3 4v7h6M12 7v6l4 2'],
]
let tab = tabs.some((v) => v[0] === (query.get('studio') || '')) ? query.get('studio') || '' : 'site'
if (tab === 'features' && (query.get('feature') || '') === 'kitchen') tab = 'recipes'
function obj(path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>(
      (o, k) => (o && typeof o === 'object' && Object.hasOwn(o, k) ? Reflect.get(o, k) : undefined),
      draft,
    )
}
const assign = (p: string, v: unknown) => {
  const a = p.split('.'),
    key = a.pop()!,
    parent = a.length ? obj(a.join('.')) : draft
  if (!parent || typeof parent !== 'object' || ['__proto__', 'prototype', 'constructor'].includes(key))
    throw Error('Unknown field')
  Reflect.set(parent, key, v)
}
const btn = (text: string, act: string, cl = '') =>
  `<button type="button" class="${cl}" data-act="${E(act)}">${text}</button>`
const input = (label: string, path: string, type = 'text', max = 90, opts = '') =>
  `<label class="cField"><span>${label}</span><input type="${type}" data-path="${path}" value="${E(obj(path) ?? '')}" maxlength="${max}" ${opts}></label>`
const num = (l: string, p: string, max = 9999999, min = 0) =>
  input(l, p, 'number', 10, `min="${min}" max="${max}" step="1"`)
const multi = (l: string, p: string, n = 300) =>
  `<label class="cField"><span>${l}</span><textarea data-path="${p}" maxlength="${n}" rows="3">${E(obj(p) || '')}</textarea></label>`
const trn = (l: string, p: string, max = 66) =>
  max > 100 ? multi(l, p + '.' + lang, max) : input(l, p + '.' + lang, 'text', max)
const check = (l: string, p: string) =>
  `<label class="cCheck"><span>${l}</span><input type="checkbox" data-path="${p}" ${obj(p) ? 'checked' : ''}></label>`
const options = (list: (string | number)[][], v: unknown) =>
  list
    .map(
      ([i, l]) => `<option value="${E(i)}" ${String(v) === String(i) ? 'selected' : ''}>${E(l)}</option>`,
    )
    .join('')
const select = (l: string, p: string, list: (string | number)[][], fallback?: string) =>
  `<label class="cField"><span>${l}</span><select data-path="${p}" ${typeof obj(p) === 'number' ? 'data-number' : ''}>${options(list, obj(p) ?? fallback)}</select></label>`
const switcher = (l: string, id: string, list: (string | number)[][], v: unknown) =>
  `<label class="cField"><span>${l}</span><select data-switch="${id}">${options(list, v)}</select></label>`
const hint = (s: string) => `<p class="cNote">${s}</p>`
const title = (s: string) => `<h3>${s}</h3>`
const pair = (a: string, b: string) => `<div class="cPair">${a}${b}</div>`
const languages: [number, string][] = [
  [0, 'English'],
  [1, 'සිංහල'],
  [2, 'தமிழ்'],
]
const Lang = () =>
  `<div class="cLang">${languages.map(([k, l]) => btn(l, 'lang:' + k, k === lang ? 'sel' : '')).join('')}</div>`
const items = (): [number, string][] => draft.products.map((p, i) => [i, p.name[0] || 'New product'])
const categories = () => draft.categories.map((p, i) => [i, p[0] || 'New category'])
const destinations = () => [
  ['catalog', 'Shop all'],
  ['flash', 'Flash sales'],
  ['gift', 'Send a gift'],
  ['tour', 'Tasting tour'],
  ['story', 'Our story'],
  ['trio', 'Build a trio'],
  ...categories().map(([i, l]) => ['category-' + i, 'Category · ' + l]),
  ...items().map(([i, l]) => ['product-' + i, 'Product · ' + l]),
]
const photos = [
  [logo, 'BIMKETHA · Official logo'],
  ['media/1.jpeg', 'Tea hills'],
  ['media/valley.webp', 'Day valley'],
  ['media/moon.webp', 'Moonlight'],
  ['media/reserve.webp', 'Reserve lineup'],
  ['media/hamper.webp', 'Gift hamper'],
  ['media/giftpack.webp', 'Gift box'],
  ['media/family.webp', 'Pantry collection'],
  ...[0, 1, 2].map((i) => ['media/scene' + i + '.webp', ['Tea', 'Pepper', 'Cinnamon'][i] + ' scene']),
  ...BK.items.slice(0, 12).map((p) => [p.img, p.name[0]]),
]
function imagePick(label: string, p: string) {
  const src = String(obj(p) || ''),
    list = photos.some((x) => x[0] === src) ? photos : [...photos, [src, 'Uploaded image']]
  return `<div class="cImage"><img alt="" src="${E(SiteModel.photo(src))}"><div>${select(label, p, list)}<label class="upload">Upload image<input type="file" accept="image/jpeg,image/png,image/webp" data-upload="${p}"></label></div></div>`
}
document.title = 'Website editor · BIMKETHA'
const canvas = $id('cCanvas'),
  frame = $id('custView'),
  fields = $id('cFields')
function notice(text: string, bad = false) {
  const n = $id('cNotice')
  n.hidden = !text
  n.textContent = text
  n.classList.toggle('negative', bad)
  clearTimeout(n.timer)
  if (text && !bad)
    n.timer = setTimeout(() => {
      n.hidden = true
    }, 4400)
}
function status() {
  $id('cStatus').textContent = busy
    ? 'Working…'
    : conflict
      ? 'Draft conflict'
      : changed
        ? inMemory ? 'Draft in memory only' : 'Draft saved locally'
        : 'Published'
  $id('cVersion').textContent = 'Live version ' + revision
  document.querySelector<HTMLButtonElement>('.cmsBar .cPublish')!.disabled = busy || conflict || !changed
}
function confirmAction(heading: string, text: string, action: () => unknown, ok = 'Confirm') {
  if (busy) return
  $id('cDTitle').textContent = heading
  $id('cDText').textContent = text
  $id('cConfirm').textContent = ok
  $id('cConfirm').onclick = () => {
    $id('cDialog').close()
    action()
  }
  $id('cDialog').showModal()
}
function fit() {
  const w = handset ? 390 : 1366,
    h = handset ? 844 : 875
  const zoom = Math.max(0.03, Math.min(1, (canvas.clientWidth - 30) / w, (canvas.clientHeight - 32) / h))
  const device = $id('cDevice')
  device.style.width = w * zoom + 'px'
  device.style.height = h * zoom + 'px'
  frame.style.cssText = 'width:' + w + 'px;height:' + h + 'px;transform:scale(' + zoom + ')'
}
function preview(test = false) {
  clearTimeout(wait)
  const sample = tab === 'recipes' ? RecipeBook.preview(draft, editingRecipe ? bookNo : -1) : draft
  try {
    sessionStorage.setItem('bimketha.browser.studioPreview', JSON.stringify(sample))
  } catch {
    return notice('Preview storage is full. Free space and try again.', true)
  }
  const args = new URLSearchParams({
    preview: '1',
    lang: String(lang),
    theme: mode,
    section:
      tab === 'catalog'
        ? 'catalog'
        : tab === 'gifts'
          ? 'gift'
          : tab === 'footer'
            ? 'footer'
            : tab === 'blocks' || tab === 'style'
              ? section
              : 'home',
    rev: String(Date.now()),
  })
  if (tab === 'recipes') {
    args.set('discover', editingRecipe ? 'recipe' : 'kitchen')
    if (editingRecipe) args.set('item', String(bookNo))
  }
  if (tab === 'offers') {
    if (test === true) args.set('section', 'offers')
    else if (draft.campaigns[sel]) args.set('popup', draft.campaigns[sel].id)
  }
  if (tab === 'flash' && draft.flashSales[saleNo]) {
    args.set('sale', draft.flashSales[saleNo].id)
    args.set('section', 'flash')
  }
  if (tab === 'features') {
    if (feature === 'seasons' && testDate) args.set('seasonDate', testDate)
    if (
      test === true &&
      feature !== 'marketing' &&
      feature !== 'access' &&
      feature !== 'seasons' &&
      draft.club[feature as keyof typeof draft.club]
    ) {
      args.set('discover', feature)
      if (feature === 'passport') args.set('item', String(lotNo))
    } else if (feature === 'access') {
      args.set('section', 'discover')
      args.set('guest', '1')
      if (test === true) args.set('discover', 'explore')
    } else if (feature === 'marketing') args.set('section', 'discover')
  }
  frame.src = '/?' + args
  fit()
}
let draftToken = saved?.token
let hasDraft = !!saved
let inMemory = false
function currentDraft() {
  const current = BK.get<typeof saved>('editorDraft', null)
  if (!!current === hasDraft && current?.token === draftToken) return true
  conflict = true
  status()
  notice('Another tab changed this draft. Reload to compare before editing or publishing.', true)
  return false
}
function storeDraft(clear = false) {
  if (!currentDraft()) return
  const token = clear ? undefined : crypto.randomUUID()
  inMemory = !BK.set('editorDraft', clear ? null : { revision, data: draft, token })
  if (inMemory) {
    notice('Local storage unavailable. This change is in memory only.', true)
    return
  }
  hasDraft = !clear
  draftToken = token
}
function record(refresh = true) {
  changed = true
  if (!conflict) storeDraft()
  status()
  clearTimeout(wait)
  if (refresh) wait = setTimeout(preview, 430)
}
let feature = ['access', 'seasons'].includes(query.get('feature') || '')
    ? query.get('feature') || ''
    : 'assistant',
  lotNo = 0,
  bookNo = 0
const featureNames: Record<string, string> = {
  access: 'Sign-in rules',
  assistant: 'AI shopping assistant',
  designer: 'Gift designer',
  play: 'Games & smart offers',
  passport: 'Product passports',
  kitchen: 'Recipe book',
  plans: 'Subscriptions',
  delivery: 'Delivery',
  community: 'Community',
  seasons: 'Seasonal themes',
  mobile: 'Mobile app',
  marketing: 'Marketing & homepage',
}

function normalize() {
  draft.club = ClubData.merge(draft.club)
  draft.flashSales ??= structuredClone(source.flashSales)
  while (draft.club.lots.length < draft.products.length)
    draft.club.lots.push(ClubData.lot(draft.club.lots.length))
  if (!draft.club.recipes[bookNo] || draft.club.recipes[bookNo].archived) {
    bookNo = 0
    recipesEditorState.editingRecipe = false
  }
  if (!draft.products[lotNo]) lotNo = 0
}

function featureAction(key: string, arg: string, i: number) {
  const f = draft.club
  if (key === 'feature' && arg === 'kitchen') {
    selectTab('recipes')
    return true
  }
  if (key === 'feature') {
    feature = arg
    if (feature === 'mobile') {
      handset = true
      action('phone')
    }
    renderTab()
    fields.scrollTop = 0
    return true
  }
  if (key === 'seasonToday') {
    seasonsEditorState.testDate = ''
    renderTab()
    return true
  }
  if (key === 'seasonTest') {
    const target = SeasonCalendar.example(f.calendar[i], localDay())
    if (!target) {
      notice('Check the dates first.', true)
      return true
    }
    seasonsEditorState.testDate = target
    renderTab()
    if (f.seasons && SeasonCalendar.resolve(f.calendar, target)?.index !== i)
      notice('Another calendar entry takes priority on this date.', true)
    if (innerWidth <= 900 && !document.body.classList.contains('viewPreview')) action('mobilepreview')
    return true
  }
  if (key === 'featureTest') {
    preview(true)
    if (innerWidth <= 900 && !document.body.classList.contains('viewPreview')) action('mobilepreview')
    return true
  }
  if (key === 'activity') {
    activity()
    return true
  }
  if (key === 'approve' || key === 'hidePost') {
    manage('moderate', {
      id: feed[i].id,
      state: key === 'approve' ? 'approved' : 'hidden',
      reply: $id('reply' + i).value,
    })
      .then(() => {
        notice('Moderation saved.')
        activity()
      })
      .catch((e) => notice(e.message, true))
    return true
  }
  if (key === 'downloadQr') {
    const code = f.lots[lotNo].code
    const q = createQR()
    q.addData(location.origin + '/?' + new URLSearchParams({ discover: 'passport', batch: code }))
    q.make()
    const n = q.getModuleCount()
    let path = ''
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) if (q.isDark(y, x)) path += 'M' + (4 + x) + ' ' + (4 + y) + 'h1v1h-1z'
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob(
        [
          `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="${path}"/></svg>`,
        ],
        { type: 'image/svg+xml' },
      ),
    )
    a.download = 'BIM-KETHA-' + code + '.svg'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 3000)
    return true
  }
  if (key === 'seasonAdd') {
    const date = testDate || localDay()
    f.calendar.unshift({
      type: 'midnight',
      year: date.slice(0, 4),
      start: date.slice(5),
      end: date.slice(5),
    })
    record(false)
    renderTab()
    fields.querySelector<HTMLElement>('[data-path="club.calendar.0.type"]')?.focus()
    return true
  } else if (key === 'seasonDel') f.calendar.splice(i, 1)
  else return false
  record(false)
  renderTab()
  return true
}

function footerTab() {
  return (
    Lang() +
    trn('Footer message', 'footer', 240) +
    title('Contact details') +
    input('Email', 'email', 'email') +
    input('Phone', 'phone', 'tel', 30) +
    input('Social profile · https://', 'social', 'url', 200) +
    title('Our story') +
    draft.storyPages
      .map(
        (_, i) =>
          imagePick('Scene ' + (i + 1) + ' photo', 'scene' + i) +
          trn('Scene ' + (i + 1), 'storyPages.' + i, 380),
      )
      .join('') +
    hint('Blank story fields keep the original copy.')
  )
}

function api(path: 'history'): Promise<{ revision: number; saved: number }[]>
function api(path: 'upload', data: File): Promise<{ url: string }>
function api(
  path: 'publish',
  data: { content: typeof draft; revision: number },
): Promise<{ revision: number }>
function api(path: string): Promise<typeof live.content>
async function api(
  path: string,
  data?: File | { content: typeof draft; revision: number },
): Promise<unknown> {
  return window.BimLocal.editor(path, data)
}
async function historyList() {
  const area = $id('cHistory')
  try {
    const list = await api('history')
    area.innerHTML =
      list
        .map(
          (v) =>
            `<div class="past"><b>Version ${v.revision}</b><small>${new Date(v.saved).toLocaleString('en-GB', { timeZone: 'Asia/Colombo' })}</small>${btn('Load as draft', 'restore:' + v.revision)}</div>`,
        )
        .join('') || hint('No published edits yet.')
  } catch (err) {
    area.textContent = (err as Error).message
  }
}
function renderTab(update = true) {
  normalize()
  const active = tabs.find((t) => t[0] === tab)!
  $id('tabname').textContent = active[1]
  const panel = (
    {
      recipes: recipePanel,
      features: featurePanel,
      insights: () => btn('Refresh activity', 'activity', 'cAdd') + '<div id="fData"></div>',
      site: general,
      style: styleTab,
      nav: navTab,
      home: homeTab,
      blocks: blocksTab,
      catalog: catalogTab,
      gifts: giftTab,
      offers: promos,
      flash: salePanel,
      footer: footerTab,
      versions: () =>
        hint(
          'Load a previous release into the preview, then publish to restore it. Times are in Sri Lanka.',
        ) +
        '<div id="cHistory"></div>' +
        btn('Load original design', 'original', 'cAdd'),
    } as Record<string, () => string>
  )[tab]()
  renderInspector(tabs, tab, panel)
  if (tab === 'versions') historyList()
  if (tab === 'insights') activity()
  status()
  if (update) preview()
}
function validate() {
  normalize()
  const featureError = featureCheck()
  if (featureError) return featureError
  if (!draft.brand.trim() || !draft.pageTitle.trim())
    return 'Enter the store name and page title in General.'
  if (draft.social) {
    try {
      if (new URL(draft.social).protocol !== 'https:') throw Error()
    } catch {
      return 'Enter a valid HTTPS social link in Story & footer.'
    }
  }
  if (!draft.title[0].trim() || !draft.shopText[0].trim())
    return 'Enter an English homepage headline and shop button.'
  if (draft.categories.some((c) => !c[0].trim())) return 'Give each category an English name.'
  for (let i = 0; i < draft.products.length; i++) {
    const p = draft.products[i]
    if (!p.name[0].trim() || !p.size.trim() || !Number.isInteger(p.price) || p.price < 1)
      return 'Check the name, price and size of product ' + (i + 1) + '.'
  }
  for (const [i, guide] of draft.guides.entries()) {
    if (guide.photos.some(sample => !sample.name[0].trim() || !sample.img || sample.img === logo))
      return 'Choose a photo and enter an English name for each comparison in ' + draft.categories[i][0] + '.'
    if (new Set(guide.photos.map(sample => sample.img)).size < guide.photos.length)
      return 'Use distinct comparison photos in ' + draft.categories[i][0] + '.'
  }
  const issue = Sales.validate(draft)
  if (issue) return issue
  if (draft.campaigns.length >= 500) return 'This release can contain up to 499 offers.'
  if (draft.campaigns.some((c) => !c.label[0].trim() || !c.title[0].trim() || !c.cta[0].trim()))
    return 'Add a label, headline and action button in English to every promotion.'
  if (draft.campaigns.some((c) => c.start && c.end && c.end <= c.start))
    return 'The promotion end time must be later than its start.'
  if (
    draft.campaigns.some(
      (c) =>
        (c.kind === 'percent' && !(c.amount > 0 && c.amount <= 100)) ||
        (c.kind === 'fixed' && c.amount <= 0),
    )
  )
    return 'Use 1–100% or a positive amount.'
  if (draft.sections.some((x) => x.id.startsWith('feature') && !x.title?.[0]?.trim()))
    return 'Enter a heading for each custom feature.'
  return ''
}
async function publish() {
  if (busy || conflict || !changed || !currentDraft()) return
  busy = true
  status()
  const send = structuredClone(draft)
  for (const sale of send.flashSales) {
    const prev = source.flashSales.find((x) => x.id === sale.id)
    if (!prev || JSON.stringify({ ...sale, version: 0 }) !== JSON.stringify({ ...prev, version: 0 }))
      sale.version = Date.now()
  }
  for (const c of send.campaigns) {
    const prev = source.campaigns.find((old) => old.id === c.id)
    if (prev) c.version = prev.version
    if (!prev || JSON.stringify({ ...prev, version: 0 }) !== JSON.stringify({ ...c, version: 0 }))
      c.version = Date.now()
  }
  const before = JSON.stringify(draft)
  try {
    const res = await api('publish', { revision, content: send })
    revision = res.revision
    source = send
    if (before === JSON.stringify(draft)) {
      draft = structuredClone(source)
      changed = false
      storeDraft(true)
    } else record(false)
    BK.set('liveRevision', revision)
    notice(
      tab === 'recipes'
        ? 'Recipe book updated in this browser. Only enabled recipes are visible when the book is on.'
        : 'Saved version ' + revision + ' in this browser. Open the shop to see the changes.',
    )
    if (tab === 'versions') historyList()
  } catch (err) {
    notice((err as Error).message || 'Could not publish. Your draft is preserved.', true)
  } finally {
    busy = false
    status()
  }
}
function selectTab(id: string) {
  if (id === 'recipes') {
    recipesEditorState.editingRecipe = false
    recipesEditorState.recipeQuery = ''
    recipesEditorState.recipeFilter = 'book'
  }
  tab = id
  section = 'home'
  fields.scrollTop = 0
  const url = new URL(location.href)
  url.searchParams.set('studio', id)
  history.replaceState(null, '', url)
  renderTab()
}
function reloadDraft(data: typeof live.content) {
  draft = SiteModel.defaults(structuredClone(data))
  sel = pick = catIndex = bl = 0
  mode = draft.theme
  section = 'home'
  record(false)
  renderTab()
}
const mkId = () => crypto.randomUUID()
function action(value: string) {
  const [key, arg] = value.split(':'),
    i = +arg,
    c = draft.campaigns
  if (recipeAction(key, arg, i) || saleAction(key, i) || featureAction(key, arg, i)) return
  if (key === 'cancel') return $id('cDialog').close()
  if (key === 'mobilepreview') {
    document.body.classList.toggle('viewPreview')
    $id('cPhoneView').textContent = document.body.classList.contains('viewPreview') ? 'Edit' : 'Preview'
    fit()
    return
  }
  if (key === 'tab') return selectTab(arg)
  if (key === 'publish') {
    const msg = validate()
    if (msg) return notice(msg, true)
    return confirmAction(
      'Publish website changes?',
      'Your changes will appear in the shop in this browser only. You can find the previous version in History.',
      publish,
      'Publish',
    )
  }
  if (key === 'discard')
    return confirmAction(
      'Reset this draft?',
      'Discard unpublished edits and return to the current published version.',
      () => {
        if (!currentDraft()) return
        draft = structuredClone(source)
        sel = pick = catIndex = bl = 0
        mode = draft.theme
        section = 'home'
        conflict = false
        changed = false
        storeDraft(true)
        if (!inMemory) notice('Draft reset.')
        renderTab()
      },
      'Reset',
    )
  if (key === 'original')
    return confirmAction(
      'Load original design?',
      'This replaces your draft. It will not change the live shop until published.',
      () => reloadDraft({}),
      'Load',
    )
  if (key === 'restore')
    return confirmAction(
      'Load version ' + i + '?',
      'This replaces your draft only.',
      async () => {
        try {
          reloadDraft(await api('release/' + i))
        } catch (err) {
          notice((err as Error).message, true)
        }
      },
      'Load',
    )
  if (key === 'refresh') return preview()
  if (key === 'theme') {
    mode = mode === 'dark' ? 'light' : mode === 'light' ? 'auto' : 'dark'
    updateMode()
    return preview()
  }
  if (key === 'desktop' || key === 'phone') {
    handset = key === 'phone'
    document
      .querySelectorAll<HTMLElement>('.sizes button')
      .forEach((b) => b.classList.toggle('sel', b.dataset.act === key))
    fit()
    return
  }
  if (key === 'lang') {
    lang = i
    return renderTab()
  }
  if (key === 'quickAdd') {
    $id('quickRows').insertAdjacentHTML('beforeend', quickOffer())
    return $id('quickRows').lastElementChild?.querySelector('input')?.focus()
  }
  if (key === 'quickApply') return addPromotions()
  if (key === 'promoAll' || key === 'promoEnable' || key === 'promoPause') {
    const picks = [...fields.querySelectorAll<HTMLInputElement>('[data-bulk]')]
    if (key === 'promoAll') {
      const value = !picks.every((el) => el.checked)
      picks.forEach((el) => (el.checked = value))
      return
    }
    if (!picks.some((el) => el.checked)) return notice('Select the offers to change.', true)
    picks
      .filter((el) => el.checked)
      .forEach((el) => (c[Number(el.dataset.bulk)].on = key === 'promoEnable'))
    record(false)
    renderTab(false)
    preview(true)
    return
  }
  if (key === 'promo') {
    sel = i
    renderTab()
    return fields.querySelector('.campaign.selected')?.scrollIntoView({ block: 'start' })
  }
  if (key === 'block') {
    bl = i
    section =
      { gifts: 'gift', catalog: 'catalog', tour: 'tour' }[draft.sections[bl].id] || draft.sections[bl].id
    return renderTab()
  }
  if (key === 'deletePromo')
    return confirmAction(
      'Delete promotion?',
      'The published promotion stays live until you publish your changes.',
      () => {
        c.splice(sel, 1)
        sel = 0
        record(false)
        renderTab()
      },
      'Delete',
    )
  if (key === 'deleteBlock')
    return confirmAction(
      'Remove this section?',
      'Remove the feature from your draft.',
      () => {
        draft.sections.splice(bl, 1)
        bl = 0
        section = 'home'
        record(false)
        renderTab()
      },
      'Remove',
    )
  if (key === 'priority') {
    c.unshift(c.splice(sel, 1)[0])
    sel = 0
  }
  if (key === 'addPromo' || key === 'copyPromo') {
    const p =
      key === 'copyPromo'
        ? structuredClone(c[sel])
        : {
            ...SiteModel.demo(),
            label: ['New offer', '', ''],
            title: ['A little something for you', '', ''],
            body: ['', '', ''],
            cta: ['Shop now', '', ''],
            kind: 'notice',
          }
    if (key === 'copyPromo') p.label[0] += ' copy'
    p.id = mkId()
    p.on = false
    c.unshift(p)
    sel = 0
    lang = 0
  }
  if (key === 'addBlock') {
    draft.sections.push({
      id: 'feature' + mkId(),
      on: true,
      title: ['New collection', '', ''],
      body: ['', '', ''],
      cta: ['Discover', '', ''],
      action: 'catalog',
      img: 'media/family.webp',
      flip: false,
    })
    bl = draft.sections.length - 1
    section = draft.sections[bl].id
    lang = 0
  }
  if (key === 'up' || key === 'down') {
    const j = i + (key === 'up' ? -1 : 1)
    draft.sections.splice(j, 0, draft.sections.splice(i, 1)[0])
    bl = j
    section = draft.sections[bl].id
  }
  if (key === 'earlier' || key === 'later') {
    const seq = draft.order,
      n = seq.indexOf(pick),
      j = n + (key === 'later' ? 1 : -1)
    if (j < 0 || j >= seq.length) return
    seq.splice(j, 0, seq.splice(n, 1)[0])
  }
  if(key==='packVariant'){
    const size=prompt('New pack size · starts hidden with zero stock')
    if(!size)return
    try{pick=addVariant(draft.products,pick,size,Number(prompt('Unit price LKR')));draft.order.unshift(pick)}
    catch(e){alert((e as Error).message);return}
  }
  if (key === 'addProduct') {
    pick = draft.products.length
    lang = 0
    draft.products.push({
      name: ['New product', '', ''],
      desc: ['', '', ''],
      price: 100,
      size: '100 g',
      cat: catIndex,
      img: logo,
    })
    draft.order.unshift(pick)
  }
  if (key === 'addGuidePhoto') {
    draft.guides[catIndex].photos.push({ name: ['', '', ''], desc: ['', '', ''], img: logo })
  }
  if (key === 'removeGuidePhoto') draft.guides[catIndex].photos.splice(i, 1)
  if (key === 'addCategory') {
    catIndex = draft.categories.length
    lang = 0
    draft.categories.push(['New category', '', ''])
    draft.guides.push(guideSettings(catIndex))
    draft.categoryEnabled.push(true)
  }
  record(false)
  renderTab()
}
function updateMode() {
  document.querySelector('.cMode')!.textContent =
    mode === 'dark' ? 'Light' : mode === 'light' ? 'Auto' : 'Dark'
}
document.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')
  if (btn?.dataset.act === 'quickRemove') return btn.closest('.quickOffer')?.remove()
  if (btn?.dataset.act) action(btn.dataset.act)
})
fields.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement,
    k = el.dataset.path
  if (el.matches('.quickOffer select')) {
    el.closest('.quickOffer')!.querySelector<HTMLInputElement>('input[type=number]')!.disabled =
      el.value === 'notice'
    return
  }
  if (el.id === 'rbSearch') {
    recipesEditorState.recipeQuery = el.value
    $id('rbList').innerHTML = recipeRows()
    return
  }
  if (el.id === 'rbProducts') {
    recipesEditorState.ingredientQuery = el.value
    $id('rbChoices').innerHTML = shopLinks()
    return
  }
  if (el.id === 'fsSearch') {
    promotionsFlashEditorState.stockQuery = el.value
    $id('fsStock').innerHTML = stockRows()
    return
  }
  if (!k) return
  const v =
    el.type === 'checkbox'
      ? el.checked
      : el.type === 'number' || el.hasAttribute('data-number')
        ? Number(el.value)
        : el.value
  if (el.type === 'number' && (!el.value || !el.validity.valid)) {
    el.setAttribute('aria-invalid', 'true')
    return
  }
  el.removeAttribute('aria-invalid')
  assign(k, v)
  if (k.startsWith('flashSales.')) {
    const sale = draft.flashSales[saleNo],
      j = k.split('.')[3]
    if (k.includes('.lines.') && j != null) $id('fsQuote' + j).innerHTML = priceNote(sale.lines[+j])
    const choice = fields.querySelector<HTMLSelectElement>('[data-switch="saleNo"]')!.selectedOptions[0]
    choice.textContent = sale.label[0] + ' · ' + statusOf(sale) + ' (' + sale.lines.length + ')'
  }
  if (k.startsWith('club.calendar.')) {
    const event = draft.club.calendar[+k.split('.')[2]]
    if (SeasonCalendar.moving(event.type) && !event.year) event.year = (testDate || localDay()).slice(0, 4)
  }
  if ($id('bkMatch')) updateCalendar()

  if (k.startsWith('products.') && /\.(?:img|name|desc)(\.|$)/.test(k)) draft.products[pick].custom = true
  if (k === 'theme') {
    mode = String(v)
    updateMode()
  }
  if (k === 'locale') lang = Number(v)
  if (k?.startsWith('campaigns.') && (k.endsWith('.amount') || k.endsWith('.label.0'))) {
    const p = draft.campaigns[sel],
      tag = fields.querySelector('.campaign.selected span')
    if (tag) {
      const badge = tag.querySelector('small')
      tag.textContent = p.label[0] || 'New promotion'
      if (badge) {
        badge.textContent =
          badge.textContent.split(' · ')[0] +
          ' · ' +
          (p.kind === 'percent' ? p.amount + '%' : p.kind === 'fixed' ? 'LKR ' + p.amount : 'Announcement')
        tag.append(badge)
      }
    }
  }
  if (k === 'columns' || k.startsWith('catalogTitle')) section = 'catalog'
  if (k.startsWith('tour.')) section = 'tour'
  if (k.startsWith('sections.')) section = draft.sections[bl].id
  if (el.type === 'color') el.previousElementSibling!.textContent = String(v)
  if (el.closest('.cImage')) el.closest('.cImage')!.querySelector('img')!.src = SiteModel.photo(v)
  record()
})
fields.addEventListener('change', async (e) => {
  const el = e.target as HTMLInputElement,
    key = el.dataset.switch,
    k = el.dataset.path
  if (el.hasAttribute('data-stock')) return chooseStock(el)
  if (key === 'stockCategory') {
    promotionsFlashEditorState.stockCategory = +el.value
    $id('fsStock').innerHTML = stockRows()
    return
  }
  if (key === 'saleNo') {
    promotionsFlashEditorState.saleNo = +el.value
    promotionsFlashEditorState.stockCategory = -1
    promotionsFlashEditorState.stockQuery = ''
    return renderTab()
  }
  if (el.hasAttribute('data-ing')) {
    const v = draft.club.recipes[bookNo],
      j = Number(el.dataset.ing)
    v.items = el.checked ? [...new Set([...v.items, j])] : v.items.filter((x) => x !== j)
    $id('rbCount').textContent = linkedCount(v.items.length)
    record()
    return
  }
  if (key) {
    if (key === 'seasonDate') {
      seasonsEditorState.testDate = SeasonCalendar.validDate(el.value) ? el.value : ''
      if (!el.value) el.value = localDay()
      updateCalendar()
      return preview()
    }
    if (key === 'lot') lotNo = +el.value
    if (key === 'pick') pick = Number(el.value)
    if (key === 'category') catIndex = Number(el.value)
    return renderTab()
  }
  if (k === 'club.kitchen' && tab === 'recipes') {
    renderTab()
    return
  }
  if (k?.startsWith('club.calendar.') && k.endsWith('.type')) {
    renderTab()
    fields.querySelector<HTMLElement>('[data-path="' + k + '"]')?.focus()
    return
  }
  if (k && el.type === 'number' && (!el.value || !el.validity.valid)) {
    el.value = String(obj(k))
    notice('Value outside the allowed range. Previous value kept.', true)
    return
  }
  if (k?.startsWith('flashSales.')) {
    if (el.type === 'number' && (!el.value || !el.validity.valid)) {
      el.value = String(obj(k))
      el.removeAttribute('aria-invalid')
      notice('Enter a positive whole number. Previous value kept.', true)
    }
    return
  }
  if (k && (/\.(kind|trigger|on|topic|cat)$/.test(k) || k.startsWith('categoryEnabled.'))) {
    renderTab()
    return
  }
  if (el.dataset.upload && el.files?.length) {
    const file = el.files[0]
    if (file.size > 3 * 1024 * 1024) return notice('Use an image smaller than 3 MB.', true)
    const url = URL.createObjectURL(file),
      target = el.dataset.upload
    try {
      busy = true
      status()
      const img = new Image()
      img.src = url
      await img.decode()
      const result = await api('upload', file)
      if (!el.isConnected) return notice('Select the image again on this page.', true)
      assign(target, result.url)
      if (target.startsWith('products.')) draft.products[pick].custom = true
      record(false)
      renderTab()
      notice('Image uploaded to this site.')
    } catch (err) {
      notice((err as Error).message || 'Could not upload this image.', true)
    } finally {
      URL.revokeObjectURL(url)
      busy = false
      status()
    }
  }
})
const websiteEditorStudioState = {
  get bookNo() {
    return bookNo
  },
  set bookNo(v: typeof bookNo) {
    bookNo = v
  },
  get lang() {
    return lang
  },
  set lang(v: typeof lang) {
    lang = v
  },
  get sel() {
    return sel
  },
  set sel(v: typeof sel) {
    sel = v
  },
}

if (conflict)
  notice('A previous draft is based on an older version. Reset draft to use the current release.', true)
new ResizeObserver(fit).observe(canvas)
if (tab === 'flash' && query.has('product')) {
  const item = draft.products[Number(query.get('product'))]
  if (item) {
    promotionsFlashEditorState.stockQuery = item.name[0]
    const n = Number(query.get('product')),
      sales = draft.flashSales || source.flashSales
    const selected = Sales.offers({ ...draft, flashSales: sales }, stockTime()).get(n)?.sale
    if (selected) promotionsFlashEditorState.saleNo = sales.indexOf(selected)
  }
}
updateMode()
renderTab()
if (stockQuery) $id('fsSearch')?.scrollIntoView({ block: 'center' })

export {
  live,
  draft,
  E,
  hint,
  $id,
  fields,
  pair,
  select,
  input,
  btn,
  check,
  title,
  normalize,
  num,
  featureNames,
  feature,
  Lang,
  trn,
  items,
  lotNo,
  switcher,
  lang,
  bookNo,
  obj,
  renderTab,
  websiteEditorStudioState,
  record,
  confirmAction,
  notice,
  imagePick,
  languages,
  multi,
  destinations,
  bl,
  pick,
  categories,
  catIndex,
  query,
  mkId,
  selectTab,
  preview,
  sel,
}
