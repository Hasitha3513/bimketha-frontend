import {
  pick,
  draft,
  switcher,
  items,
  btn,
  Lang,
  trn,
  imagePick,
  pair,
  input,
  num,
  select,
  categories,
  check,
  title,
  catIndex,
  hint,
} from '../website-editor/studio'
import { topics, teaStyles, teaStyle } from '../buying-guides/model'

function guideFields() {
  const prefix = 'guides.' + catIndex + '.'
  return title('Buying guide') +
    check('Show in this category and its product details', prefix + 'on') +
    select('Guide topic', prefix + 'topic', topics.map((id, i) => [id, [
      'Tea', 'Black pepper', 'Cinnamon', 'Honey', 'Dried fruit', 'Coconut oil', 'Nuts', 'Coffee', 'Spices', 'Gifts', 'General',
    ][i]])) +
    hint('Select a category above. Use the language controls below for its own advice. Empty notes keep the standard guide.') +
    Lang() +
    trn('Additional selection advice', prefix + 'intro', 380) +
    trn('Additional label checks', prefix + 'checks', 380)
}
function catalogTab() {
  const k = 'products.' + pick + '.',
    p = draft.products[pick],
    pos = draft.order.indexOf(pick)
  return (
    switcher('Product', 'pick', items(), pick) +
    btn('+ New product', 'addProduct', 'cAdd') +
    Lang() +
    trn('Name', k + 'name', 50) +
    trn('Description', k + 'desc', 270) +
    imagePick('Product photo', k + 'img') +
    pair(input('Size', k + 'size', 'text', 22), num('Price · LKR', k + 'price', 99999999, 1)) +
    select('Category', k + 'cat', categories()) +
    (draft.guides[p.cat]?.topic === 'tea'
      ? select('Tea type or grade on pack', k + 'teaStyle', [
          ['', 'Not specified'],
          ...teaStyles.map((id): [string, string] => [id, id === 'black' ? 'Black tea · grade not specified' : id === 'green' ? 'Green tea' : id]),
        ], teaStyle(p)) + hint('Use only the description confirmed on the pack.')
      : '') +
    check('Hide from collection & search', k + 'hidden') +
    btn('Create flash sale with this product', 'fsProduct:' + pick, 'cAdd') +
    title('Collection order') +
    `<div class="cCommands">${btn('Move earlier', 'earlier')}<b>${pos + 1} / ${draft.order.length}</b>${btn('Move later', 'later')}</div>` +
    title('Categories') +
    switcher('Edit category', 'category', categories(), catIndex) +
    trn('Category name', 'categories.' + catIndex, 48) +
    btn('+ Add category', 'addCategory', 'cAdd') +
    guideFields()
  )
}

export { catalogTab }
