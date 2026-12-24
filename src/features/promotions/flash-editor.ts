import type { SaleLine, SaleEvent } from './sales'
import { seasonClock } from '../seasons/editor'
import { nowLK } from './offers-editor'
import {
  draft,
  E,
  hint,
  btn,
  pair,
  select,
  num,
  switcher,
  query,
  check,
  Lang,
  trn,
  input,
  title,
  categories,
  renderTab,
  confirmAction,
  record,
  mkId,
  websiteEditorStudioState,
  selectTab,
  $id,
  fields,
} from '../website-editor/studio'
import { Sales, SiteModel } from '../storefront/core'
// Sales use shared product indices. The separate browser-only POS examples never enter a release.
let saleNo = 0,
  stockQuery = '',
  stockCategory = -1
const moneyLK = (n: number) => 'Rs. ' + n.toLocaleString('en-US')
const stockTime = () => Date.now() + seasonClock
const statusOf = (p: SaleEvent) =>
  !p.on
    ? 'Paused'
    : p.end && p.end <= nowLK()
      ? 'Ended'
      : p.start && p.start > nowLK()
        ? 'Scheduled'
        : 'Active'
const salePath = () => 'flashSales.' + saleNo + '.'
function stockResults() {
  const term = stockQuery.trim().toLowerCase()
  return draft.order.filter((i) => {
    const p = draft.products[i]
    return (
      (stockCategory < 0 || p.cat === stockCategory) &&
      [...p.name, p.size, ...draft.categories[p.cat], draft.club.lots[i]?.code]
        .join(' ')
        .toLowerCase()
        .includes(term)
    )
  })
}
function stockRows() {
  const sale = draft.flashSales[saleNo]
  if (!sale) return ''
  return (
    stockResults()
      .map((i) => {
        const p = draft.products[i],
          reason = Sales.reason(draft, i, stockTime()),
          picked = sale.lines.some((l) => l.product === i)
        return (
          '<label class="salePick"><input type="checkbox" data-stock="' +
          i +
          '" ' +
          (picked ? 'checked' : reason ? 'disabled' : '') +
          '><img src="' +
          E(SiteModel.photo(p.img)) +
          '" alt=""><span>' +
          E(p.name[0]) +
          '<small>' +
          E(p.size) +
          ' · ' +
          moneyLK(p.price) +
          '</small><small>' +
          E(reason || draft.club.lots[i]?.code || '') +
          '</small></span></label>'
        )
      })
      .join('') || hint('No matching products.')
  )
}
function priceNote(row: SaleLine) {
  const p = draft.products[row.product],
    off = Sales.saved(p.price, row)
  if (!off) return 'Choose a discount below the product price.'
  return (
    '<s>' +
    moneyLK(p.price) +
    '</s> <b>' +
    moneyLK(p.price - off) +
    '</b><small>Save ' +
    moneyLK(off) +
    ' per pack</small>'
  )
}
function saleLines(sale: SaleEvent) {
  return sale.lines
    .map((row, j) => {
      const p = draft.products[row.product],
        k = salePath() + 'lines.' + j + '.'
      const reason = Sales.reason(draft, row.product, stockTime())
      return (
        '<div class="fCal saleLine"><div class="saleTitle"><img src="' +
        E(SiteModel.photo(p.img)) +
        '" alt=""><b>' +
        E(p.name[0]) +
        '<small>' +
        E(p.size) +
        '</small></b>' +
        btn('Remove', 'fsRemove:' + j, 'cLink') +
        '</div>' +
        (reason ? hint(E(reason) + ' · excluded from the storefront.') : '') +
        pair(
          select('Discount', k + 'kind', [
            ['percent', 'Percent off'],
            ['fixed', 'LKR off'],
          ]),
          num('Amount', k + 'amount', 99999999, 1),
        ) +
        '<div class="saleQuote" id="fsQuote' +
        j +
        '">' +
        priceNote(row) +
        '</div></div>'
      )
    })
    .join('')
}
function salePanel() {
  saleNo = Math.min(saleNo, Math.max(draft.flashSales.length - 1, 0))
  const sale = draft.flashSales[saleNo],
    k = salePath()
  const list = draft.flashSales.map((v, i) => [
    i,
    v.label[0] + ' · ' + statusOf(v) + ' (' + v.lines.length + ')',
  ])
  const top =
    btn('+ New flash sale', 'fsNew', 'cAdd') + (sale ? switcher('Flash sale', 'saleNo', list, saleNo) : '')
  if (!sale) {
    const n = Number(query.get('product'))
    return (
      top +
      (query.has('product') && draft.products[n]
        ? btn('Create sale with ' + E(draft.products[n].name[0]), 'fsProduct:' + n, 'cAdd')
        : '') +
      hint('Create a sale, select products from inventory and set each discount.')
    )
  }
  return (
    top +
    check('Enabled', k + 'on') +
    check('Include in automatic popups', k + 'popup') +
    '<div class="cCommands">' +
    btn('Duplicate', 'fsCopy') +
    btn('Delete', 'fsDelete', 'danger') +
    '</div>' +
    Lang() +
    trn('Sale name', k + 'label', 55) +
    input('Starts · Sri Lanka', k + 'start', 'datetime-local') +
    input('Ends · Sri Lanka', k + 'end', 'datetime-local') +
    hint(
      'Preview shows the selected sale even when paused or scheduled. The lowest active price wins for each product.',
    ) +
    title('Inventory') +
    '<label class="cField"><span>Find a product or batch</span><input type="search" id="fsSearch" placeholder="Search by name or batch" value="' +
    E(stockQuery) +
    '"></label>' +
    switcher('Category', 'stockCategory', [[-1, 'All categories'], ...categories()], stockCategory) +
    '<div class="cCommands">' +
    btn('Add all matches', 'fsAll') +
    btn('Clear filters', 'fsClear', 'cLink') +
    '</div>' +
    '<div id="fsStock">' +
    stockRows() +
    '</div><div id="fsSelection">' +
    title('Selected products · ' + sale.lines.length) +
    (sale.lines.length ? saleLines(sale) : hint('Tick a product above to set its individual discount.')) +
    '</div>' +
    hint(
      'Hidden products and expired or held batches are excluded. Each price uses the current catalog value. Publish changes when ready.',
    ) +
    btn('Manage offers & popups', 'tab:offers', 'cAdd')
  )
}
function addStock(sale: SaleEvent, i: number) {
  if (
    !sale ||
    !draft.products[i] ||
    Sales.reason(draft, i, stockTime()) ||
    sale.lines.some((l) => l.product === i)
  )
    return
  sale.lines.push({ product: i, kind: 'percent', amount: 10 })
}
function saleAction(key: string, i: number) {
  if (!key.startsWith('fs')) return false
  const sales = draft.flashSales,
    old = sales[saleNo]
  if (key === 'fsClear') {
    stockQuery = ''
    stockCategory = -1
    renderTab(false)
    return true
  }
  if (key === 'fsDelete') {
    confirmAction(
      'Delete this flash sale?',
      'The published sale stays in place until you publish changes.',
      () => {
        sales.splice(saleNo, 1)
        saleNo = 0
        record(false)
        renderTab()
      },
      'Delete',
    )
    return true
  }
  if (key === 'fsNew' || key === 'fsCopy' || key === 'fsProduct') {
    const now = stockTime()
    const sale: SaleEvent =
      key === 'fsCopy'
        ? structuredClone(old)
        : {
            id: '',
            version: 1,
            on: false,
            label: ['Flash sale', '', ''],
            start: Sales.local(now),
            end: Sales.local(now + 86400000),
            popup: true,
            lines: [],
          }
    if (key === 'fsCopy') sale.label[0] += ' copy'
    sale.id = mkId()
    sale.version = 1
    sale.on = false
    if (key === 'fsProduct') addStock(sale, i)
    sales.unshift(sale)
    saleNo = 0
    stockQuery = ''
    stockCategory = -1
    websiteEditorStudioState.lang = 0
    record(false)
    selectTab('flash')
    return true
  }
  if (key === 'fsAll') stockResults().forEach((n) => addStock(old, n))
  if (key === 'fsRemove') old.lines.splice(i, 1)
  record(false)
  renderTab()
  return true
}
function chooseStock(el: HTMLInputElement) {
  const sale = draft.flashSales[saleNo],
    i = Number(el.dataset.stock),
    y = $id('fsStock').scrollTop,
    top = fields.scrollTop
  if (el.checked) addStock(sale, i)
  else sale.lines = sale.lines.filter((l) => l.product !== i)
  record(false)
  renderTab()
  fields.scrollTop = top
  $id('fsStock').scrollTop = y
  fields.querySelector<HTMLElement>('[data-stock="' + i + '"]')?.focus({ preventScroll: true })
}

const promotionsFlashEditorState = {
  get stockQuery() {
    return stockQuery
  },
  set stockQuery(v: typeof stockQuery) {
    stockQuery = v
  },
  get stockCategory() {
    return stockCategory
  },
  set stockCategory(v: typeof stockCategory) {
    stockCategory = v
  },
  get saleNo() {
    return saleNo
  },
  set saleNo(v: typeof saleNo) {
    saleNo = v
  },
}

export {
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
}
