import {
  normalize,
  draft,
  check,
  num,
  featureNames,
  btn,
  feature,
  title,
  hint,
  Lang,
  trn,
  select,
  items,
  pair,
  lotNo,
  switcher,
  input,
} from './studio'
import { seasonControls } from '../seasons/editor'
import { SeasonCalendar, RecipeBook } from '../storefront/core'
function featurePanel() {
  normalize()
  const f = draft.club,
    field = (name: string, label: string) => check(label, 'club.' + name),
    number = (name: string, label: string, max = 9999999, min = 0) => num(label, 'club.' + name, max, min)
  const head =
    `<div class="fTabs">${Object.entries(featureNames)
      .map(([k, l]) => btn(l, 'feature:' + k, feature === k ? 'sel' : ''))
      .join('')}</div>` +
    title(featureNames[feature]) +
    (feature === 'marketing' || feature === 'access' ? '' : field(feature, 'Show to customers'))
  let html = ''
  if (feature === 'access')
    html =
      hint(
        'Members-only features stay visible with a lock. Signing in returns the shopper to the selected action.',
      ) +
      Lang() +
      trn('Delivery and returns · demo help text', 'club.deliveryNote', 480) +
      title('Require shop sign-in') +
      field('memberAssistant', 'Use the shopping assistant') +
      field('memberCommunity', 'Read community posts') +
      title('Always protected') +
      hint(
        'Checkout, gift design, personal greetings, saved items, subscriptions, daily rewards, offer claims, order tracking, partner applications, posting and voting require a signed-in shop account.',
      ) +
      title('Guest browsing') +
      hint(
        'Products, search, bag, recipe reading, product passports and offer previews stay accessible. The preview uses sample data.',
      )
  if (feature === 'access')
    html +=
      title('Customer identity') +
      hint(
        'This browser simulates account, provider, verification and device flows. No real credentials or emails are used.',
      ) +
      '<a class="cLink" href="admin.html#customers">View customer accounts</a>'
  if (feature === 'assistant')
    html =
      field('assistantLauncher', 'Show floating BIM AI button') +
      field('assistantGreetings', 'Show occasional BIM AI greetings') +
      Lang() +
      trn('Welcome message', 'club.intro', 93) +
      number('limit', 'Suggested budget · LKR', 9999999, 1) +
      select('Recommended first', 'club.featured', items()) +
      field('voice', 'Voice input when supported') +
      hint(
        'Runs locally. Ranks products in the current catalog, works out budgets and opens recipes or order status. No external API key.',
      )
  if (feature === 'designer')
    html =
      check('Accept gifts', 'gifts') +
      select('Default ribbon', 'club.ribbon', [
        [0, 'Pine'],
        [1, 'Berry'],
        [2, 'Gold'],
        [3, 'Ocean'],
      ]) +
      field('group', 'Allow group gifting') +
      field('media', 'Allow sample media attachments') +
      field('share', 'Enable sharing links') +
      hint(
        'Shared design links omit addresses and greetings. Greeting files require the same private account.',
      ) +
      btn('Packaging, images & rates', 'tab:gifts', 'cAdd')
  if (feature === 'play')
    html =
      select('Daily game', 'club.game', [
        ['both', 'Wheel or scratch'],
        ['spin', 'Wheel'],
        ['scratch', 'Scratch'],
      ]) +
      pair(number('prize', 'Max reward %', 100, 1), number('min', 'Minimum · LKR')) +
      field('free', 'Free delivery target') +
      number('goal', 'Free delivery from · LKR', 99999999, 1) +
      pair(number('bulkQty', 'Quantity from', 99, 2), number('bulk', 'Bulk offer %', 100)) +
      hint(
        'A zero bulk rate disables it. The largest eligible product discount wins. The daily game is a browser-local demo.',
      ) +
      btn('Manage scheduled popups', 'tab:offers', 'cAdd')
  if (feature === 'passport') {
    const path = 'club.lots.' + lotNo + '.'
    html =
      switcher('Product', 'lot', items(), lotNo) +
      field('scan', 'In-app scanner where supported') +
      input('Unique batch code', path + 'code', 'text', 42) +
      select('Record status', path + 'status', [
        ['sample', 'Sample'],
        ['record', 'On file'],
        ['hold', 'On hold'],
      ]) +
      Lang() +
      trn('Origin', path + 'origin') +
      trn('Ingredients', path + 'ingredients', 240) +
      trn('Storage', path + 'storage', 220) +
      trn('Quality notes', path + 'note', 260) +
      input('Date packed', path + 'packed', 'date') +
      input('Best before', path + 'expiry', 'date') +
      hint(
        'One display batch per product. A matching code shows the record. It cannot prove a pack is genuine. Use documented product details only.',
      ) +
      btn('Save QR as SVG', 'downloadQr', 'cAdd')
  }
  if (feature === 'plans')
    html =
      field('auto', 'Prepare due refills automatically') +
      select(
        'Default interval',
        'club.days',
        [7, 14, 30, 60].map((n) => [n, n + ' days']),
      ) +
      hint(
        'Refills are prepared when the shop or subscription list is opened. No card is charged. Customers can edit, skip, pause or cancel.',
      )
  if (feature === 'delivery')
    html =
      number('shipping', 'Home delivery · LKR') +
      field('pickup', 'Enable pickup') +
      field('sameday', 'Offer today for standard orders') +
      Lang() +
      trn('Pickup location', 'club.zone', 60) +
      [1, 2, 3].map((i) => input('Delivery window ' + i, 'club.slot' + i, 'text', 32)).join('') +
      hint('Gift shipping stays in Gifting. Advance demo orders from Orders in this browser.') +
      '<a href="admin.html#orders">Manage orders</a>'
  if (feature === 'community')
    html =
      field('share', 'Show sharing controls') +
      field('media', 'Enable sample photos & greetings') +
      Lang() +
      f.poll.map((_, i) => trn('Vote choice ' + (i + 1), 'club.poll.' + i, 42)).join('') +
      hint(
        'Votes stay tied to the choice position. Submitted reviews, recipes, questions and ideas require approval.',
      ) +
      btn('Moderate posts', 'tab:insights', 'cAdd')
  if (feature === 'seasons') html = seasonControls(f)
  if (feature === 'mobile')
    html =
      field('offline', 'Cache catalog for offline use') +
      hint(
        'The bottom navigation appears on phone screens. Installs depend on browser support. Only product names, sizes, prices and images are stored in the offline catalog.',
      )
  if (feature === 'marketing') {
    const opts = Object.entries(featureNames).filter((x) => x[0] !== 'marketing' && x[0] !== 'access')
    html =
      field('analytics', 'Collect aggregate activity') +
      field('showcase', 'Show photo links on homepage') +
      f.modules.map((k, i) => select('Photo link ' + (i + 1), 'club.modules.' + i, opts)).join('') +
      title('Homepage A/B test') +
      field('test', 'Test a second shop button label') +
      Lang() +
      trn('Variant B', 'club.alt', 32) +
      hint(
        'Label A uses the original homepage action. Each browser keeps its assigned label. Counts are cumulative.',
      ) +
      btn('Open activity & moderation', 'tab:insights', 'cAdd')
  }
  if (feature === 'seasons') return head + html
  return (
    head +
    html +
    btn(feature === 'access' ? 'Preview as guest' : 'Preview this feature', 'featureTest', 'cAdd')
  )
}
function featureCheck() {
  const f = draft.club
  if (f.calendar.some((r) => !SeasonCalendar.valid(r)))
    return 'Check the theme calendar. Enter valid MM-DD dates and a year for Vesak and Deepavali.'
  if (f.calendar.length >= 500) return 'The theme calendar supports up to 499 events.'
  if (
    f.lots.some((x) => !x.code.trim() || (x.expiry && x.packed && x.expiry < x.packed)) ||
    new Set(f.lots.map((x) => x.code.trim().toLowerCase())).size !== f.lots.length
  )
    return 'Check unique batch codes and dates.'
  const problem = RecipeBook.problem(f.recipes)
  if (problem) return problem
  if (!f.slot1.trim() || (f.test && !f.alt[0].trim()) || f.poll.some((v) => !v[0].trim()))
    return 'Check delivery window 1, poll options and the test label.'
  return ''
}

export { featurePanel, featureCheck }
