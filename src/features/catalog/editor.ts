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
    hint('Choose the category under Categories. Use these language controls for its advice. Empty notes keep the standard guide.') +
    Lang() +
    trn('Additional selection advice', prefix + 'intro', 380) +
    trn('Additional label checks', prefix + 'checks', 380) +
    title('Photo comparison') +
    hint('Add your own examples for this category. Use a different photo and a short label for each. The comparison appears when two examples are available. General guides can also use visible product photos.') +
    draft.guides[catIndex].photos.map((_, i) => {
      const key = prefix + 'photos.' + i + '.'
      return title('Example ' + (i + 1)) +
        imagePick('Reference photo', key + 'img') +
        trn('Name or grade', key + 'name', 55) +
        trn('What to look for', key + 'desc', 240) +
        btn('Remove example', 'removeGuidePhoto:' + i)
    }).join('') +
    btn('+ Add comparison photo', 'addGuidePhoto', 'cAdd')
}
function categoryFields() {
  const enabled = draft.categoryEnabled[catIndex]
  const count = draft.products.filter(p => p.cat === catIndex).length
  const list = categories().map(([i, name]) => [i, name + (draft.categoryEnabled[+i] ? '' : ' · Paused')])
  return title('Categories') +
    switcher('Edit category', 'category', list, catIndex) +
    check('Show category in shop', 'categoryEnabled.' + catIndex) +
    hint((enabled ? 'Enabled' : 'Paused') + ' · ' + count + (count === 1 ? ' product' : ' products') +
      '. Pause to hide the category and its products from shoppers. Publish to apply. Stock and individual product settings are kept.') +
    trn('Category name', 'categories.' + catIndex, 48) +
    btn('+ Add category', 'addCategory', 'cAdd')
}

function catalogTab() {
  const k = 'products.' + pick + '.',
    p = draft.products[pick],
    pos = draft.order.indexOf(pick)
  return (
    categoryFields() +
    title('Products') +
    switcher('Product', 'pick', items(), pick) +
    btn('+ New product', 'addProduct', 'cAdd') +
    (p.variantOf===undefined?btn("+ Pack variant","packVariant","cAdd"):hint("Variant of SKU "+(p.variantOf+1)+" · separate stock")) +
    Lang() +
    trn('Name', k + 'name', 50) +
    trn('Description', k + 'desc', 270) +
    imagePick('Product photo', k + 'img') +
    pair(input('Size', k + 'size', 'text', 22), num('Price · LKR', k + 'price', 99999999, 1)) +
    select('Category', k + 'cat', categories()) +
    (draft.categoryEnabled[p.cat] ? '' : hint('This product is in a paused category. It stays off the storefront until you enable that category.')) +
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
    guideFields()
  )
}

export { catalogTab }
