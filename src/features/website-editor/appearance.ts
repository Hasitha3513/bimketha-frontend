import {
  input,
  imagePick,
  pair,
  select,
  languages,
  hint,
  title,
  check,
  multi,
  E,
  draft,
  num,
  Lang,
  trn,
  destinations,
  bl,
  btn,
  items,
} from './studio'
import { giftCopy } from '../gifting/editor'
function general() {
  return (
    input('Store name', 'brand', 'text', 30) +
    imagePick('Logo', 'logo') +
    pair(
      select('Default language', 'locale', languages),
      select('Preview theme', 'theme', [
        ['auto', 'Device time'],
        ['light', 'Light'],
        ['dark', 'Dark'],
      ]),
    ) +
    hint(
      'New visitors use device time for light and dark mode. The preview theme only affects this editor.',
    ) +
    title('Header & navigation') +
    check('Language selector', 'showLang') +
    check('Light / dark switch', 'showTheme') +
    check('Search shortcut', 'showSearch') +
    check('Account shortcut', 'showAccount') +
    check('Our story', 'story') +
    check('Build a trio', 'trio') +
    check('Gift ordering', 'gifts') +
    title('Search & sharing') +
    input('Page title', 'pageTitle') +
    multi('Page description', 'description', 180)
  )
}
function styleTab() {
  return (
    title('Store colours') +
    [
      ['gold', 'Accent & buttons'],
      ['paper', 'Light background'],
      ['ink', 'Light text'],
      ['night', 'Dark background'],
    ]
      .map(
        ([k, label]) =>
          `<label class="cCheck swatch">${label}<span>${E(draft[k as 'gold' | 'paper' | 'ink' | 'night'])}</span><input type="color" data-path="${k}" value="${E(draft[k as 'gold' | 'paper' | 'ink' | 'night'])}"></label>`,
      )
      .join('') +
    select('Heading font', 'font', [
      ['Reserve', 'Cormorant Garamond'],
      ['Play', 'Playfair Display'],
      ['Fraunces', 'Fraunces'],
      ['DM', 'DM Sans'],
    ]) +
    pair(
      num('Button radius (px)', 'corners', 50),
      select('Desktop columns', 'columns', [
        [2, 'Two'],
        [3, 'Three'],
        [4, 'Four'],
      ]),
    ) +
    title('Motion & sound') +
    check('Scroll and entrance animations', 'motion') +
    check('Leaves & light particles', 'plants') +
    check('Day and night nature sounds', 'audio') +
    hint('Visitors who prefer reduced motion keep that preference.')
  )
}
function navTab() {
  return (
    Lang() +
    title('Menu labels') +
    hint('Leave labels blank to keep the original translations.') +
    trn('Shop', 'shopLabel', 20) +
    trn('Our story', 'storyLabel', 22) +
    trn('Send a gift', 'giftLabel', 24) +
    title('Featured link') +
    trn('Link text · blank hides link', 'extraLabel', 28) +
    select('Destination', 'extraAction', [['offers', 'Open offers'], ...destinations()]) +
    hint('Shown in the Shop menu, mobile menu and footer.') +
    title('More links') +
    check('Find an outlet', 'showOutlets') +
    check('Partnerships', 'showPartners')
  )
}
function homeTab() {
  return (
    Lang() +
    title('Homepage hero') +
    trn('Eyebrow', 'eyebrow') +
    trn('Headline', 'title', 36) +
    trn('Highlighted words', 'accent', 24) +
    trn('Button text', 'shopText', 32) +
    select('Button destination', 'heroAction', destinations()) +
    title('Photography') +
    imagePick('Day background', 'landscape') +
    imagePick('Night background', 'moon') +
    check('Show foreground products', 'showArt') +
    imagePick('Foreground image', 'art') +
    hint(
      'Use a wide transparent PNG or WebP for foreground products. The original packshot includes clickable products.',
    ) +
    title('Announcement bar') +
    trn('Text · blank hides the bar', 'banner', 94) +
    select('Destination', 'bannerAction', [['offers', 'Open offers'], ...destinations()])
  )
}
function blocksTab() {
  const s = draft.sections
  return (
    hint('Arrange the homepage below the hero. The shop stays available.') +
    s
      .map(
        (entry, i) =>
          `<div class="blockRow ${i === bl ? 'selected' : ''}">${btn(E({ tour: 'Tasting tour', catalog: 'Shop collection', gifts: 'Gift banner' }[entry.id] || entry.title?.[0] || 'Custom feature'), 'block:' + i, 'rowName')}${i ? btn('Up', 'up:' + i) : ''}${i < s.length - 1 ? btn('Down', 'down:' + i) : ''}</div>`,
      )
      .join('') +
    btn('+ Add image & text section', 'addBlock', 'cAdd') +
    blockFields(s[bl])
  )
}
function blockFields(x: (typeof draft.sections)[number]) {
  if (!x) return ''
  const k = 'sections.' + bl + '.'
  const base =
    title('Section settings') + (x.id === 'catalog' ? '' : check('Show this section', k + 'on')) + Lang()
  if (x.id === 'tour')
    return (
      base +
      trn('Tour title', 'tourTitle') +
      draft.tour.map((_, i) => select('Featured product ' + (i + 1), 'tour.' + i, items())).join('')
    )
  if (x.id === 'catalog')
    return base + trn('Collection heading', 'catalogTitle') + trn('Overline', 'catalogTag')
  if (x.id === 'gifts') return base + giftCopy()
  return (
    base +
    imagePick('Photo', k + 'img') +
    check('Photo on right', k + 'flip') +
    trn('Heading', k + 'title') +
    trn('Description', k + 'body', 360) +
    trn('Button', k + 'cta') +
    select('Destination', k + 'action', destinations()) +
    btn('Remove section', 'deleteBlock', 'danger')
  )
}

export { general, styleTab, navTab, homeTab, blocksTab }
