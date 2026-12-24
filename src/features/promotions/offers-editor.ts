import {
  pair,
  btn,
  fields,
  notice,
  mkId,
  draft,
  websiteEditorStudioState,
  record,
  renderTab,
  preview,
  sel,
  check,
  hint,
  E,
  title,
  Lang,
  trn,
  select,
  destinations,
  imagePick,
  num,
  input,
} from '../website-editor/studio'
import { SiteModel, Sales } from '../storefront/core'
import { stockTime } from './flash-editor'
function quickOffer() {
  return (
    '<div class="fCal quickOffer"><label class="cField"><span>Offer headline</span><input maxlength="55" placeholder="e.g. Weekend special"></label>' +
    pair(
      '<label class="cField"><span>Offer type</span><select><option value="percent">Percent off</option><option value="fixed">LKR off</option><option value="notice">Notice</option></select></label>',
      '<label class="cField"><span>Amount</span><input type="number" min="1" max="9999999" step="1" value="10"></label>',
    ) +
    btn('Remove row', 'quickRemove', 'cLink') +
    '</div>'
  )
}
function addPromotions() {
  const offers = []
  for (const row of fields.querySelectorAll('.quickOffer')) {
    const headline = row.querySelector<HTMLInputElement>('input')!.value.trim(),
      kind = row.querySelector<HTMLSelectElement>('select')!.value,
      amount = Number(row.querySelector<HTMLInputElement>('input[type=number]')!.value)
    if (!headline) continue
    if (
      kind !== 'notice' &&
      (!Number.isInteger(amount) || amount < 1 || amount > (kind === 'percent' ? 100 : 9999999))
    )
      return notice('Check the amount for ' + headline + '.', true)
    const p = SiteModel.demo()
    offers.push({
      ...p,
      id: mkId(),
      kind,
      amount: kind === 'notice' ? 0 : amount,
      label: [headline.slice(0, 35), '', ''],
      title: [headline, '', ''],
      body: ['', '', ''],
      cta: kind === 'notice' ? ['Shop now', 'මිලදී ගන්න', 'வாங்குங்கள்'] : p.cta,
    })
  }
  if (!offers.length) return notice('Enter an offer headline first.', true)
  if (offers.length + draft.campaigns.length >= 500)
    return notice('This release can contain up to 499 offers.', true)
  draft.campaigns.unshift(...offers)
  websiteEditorStudioState.sel = 0
  websiteEditorStudioState.lang = 0
  record(false)
  renderTab(false)
  preview(true)
  notice(offers.length + ' offers added to the draft. Review them before publishing.')
}
function promos() {
  const p = draft.campaigns[sel],
    k = 'campaigns.' + sel + '.'
  let out =
    btn('Manage flash sales', 'tab:flash', 'cAdd') +
    check('Show popups automatically', 'popup') +
    btn('Preview all active offers', 'featureTest', 'cAdd') +
    hint('Customers can reopen active campaigns from Offers even when automatic display is off.') +
    btn('+ New promotion', 'addPromo', 'cAdd') +
    '<details class="quickPromos"><summary>Add multiple offers</summary>' +
    hint(
      'Enter one headline and discount per offer. Blank rows are ignored. New offers are enabled in the draft. You can edit photos, languages and schedules before publishing.',
    ) +
    '<div id="quickRows">' +
    quickOffer() +
    quickOffer() +
    '</div>' +
    btn('+ Add row', 'quickAdd', 'cAdd') +
    btn('Add offers to draft', 'quickApply', 'cAdd') +
    '</details>' +
    (draft.campaigns.length > 1
      ? '<div class="promoBulk">' +
        btn('Select all', 'promoAll') +
        btn('Enable', 'promoEnable') +
        btn('Pause', 'promoPause') +
        '</div>' +
        hint('Tick offers to change several at once. Their schedules stay in place.')
      : '') +
    draft.campaigns
      .map(
        (c, i) =>
          `<div class="promoChoice">${draft.campaigns.length > 1 ? '<input type="checkbox" aria-label="Select ' + E(c.label[0]) + '" data-bulk="' + i + '">' : ''}<button class="campaign ${sel === i ? 'selected' : ''}" data-act="promo:${i}"><img src="${E(SiteModel.photo(c.img))}" alt=""><span>${E(c.label[0] || 'New promotion')}<small>${c.on ? (c.end && c.end < nowLK() ? 'Ended' : c.start && c.start > nowLK() ? 'Scheduled' : 'Active') : 'Paused'} · ${c.kind === 'percent' ? c.amount + '%' : c.kind === 'fixed' ? 'LKR ' + c.amount : 'Announcement'}</small></span></button></div>`,
      )
      .join('')
  if (!p) return out + hint('Add a promotion to preview its popup.')
  return (
    out +
    title('Selected promotion') +
    check('Enabled', k + 'on') +
    `<div class="cCommands">${btn('Make first', 'priority') + btn('Duplicate', 'copyPromo') + btn('Delete', 'deletePromo', 'danger')}</div>` +
    Lang() +
    trn('Offers button', 'offersLabel', 22) +
    trn('Campaign label', k + 'label', 35) +
    trn('Headline', k + 'title', 74) +
    trn('Message', k + 'body', 260) +
    trn('Action button', k + 'cta', 35) +
    select(
      'Destination',
      k + 'action',
      destinations().filter((x) => x[0] !== 'offers'),
    ) +
    imagePick('Popup photo', k + 'img') +
    title('Discount') +
    select('Offer type', k + 'kind', [
      ['notice', 'Announcement only'],
      ['percent', 'Percentage off'],
      ['fixed', 'LKR off'],
    ]) +
    (p.kind === 'notice'
      ? ''
      : pair(
          num(
            p.kind === 'percent' ? 'Percent' : 'Amount · LKR',
            k + 'amount',
            p.kind === 'percent' ? 100 : 9999999,
            1,
          ),
          num('Minimum · LKR', k + 'min'),
        ) +
        hint(
          'Products only. The larger of the order discount and combined flash savings applies. Keep offer text consistent with the value.',
        )) +
    title('Schedule · Sri Lanka') +
    input('Starts · optional', k + 'start', 'datetime-local') +
    input('Ends · optional', k + 'end', 'datetime-local') +
    select('Trigger', k + 'trigger', [
      ['timer', 'On page visit'],
      ['scroll', 'After scrolling'],
      ['manual', 'Offers button only'],
    ]) +
    (p.trigger === 'manual'
      ? ''
      : num('Delay in seconds', k + 'delay', 90) +
        select('Frequency', k + 'frequency', [
          ['once', 'Once until revised'],
          ['daily', 'Once per 24 hours'],
          ['session', 'Once per tab session'],
          ['always', 'Every page visit'],
        ])) +
    hint(
      'Eligible campaigns appear together in one closable panel. Each keeps its trigger, delay and frequency. Automatic offers wait during checkout. The editor can preview a paused campaign.',
    )
  )
}
function nowLK() {
  return Sales.local(stockTime())
}

export { promos, quickOffer, addPromotions, nowLK }
