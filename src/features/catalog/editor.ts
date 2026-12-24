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
} from '../website-editor/studio'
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
    check('Hide from collection & search', k + 'hidden') +
    btn('Create flash sale with this product', 'fsProduct:' + pick, 'cAdd') +
    title('Collection order') +
    `<div class="cCommands">${btn('Move earlier', 'earlier')}<b>${pos + 1} / ${draft.order.length}</b>${btn('Move later', 'later')}</div>` +
    title('Categories') +
    switcher('Edit category', 'category', categories(), catIndex) +
    trn('Category name', 'categories.' + catIndex, 48) +
    btn('+ Add category', 'addCategory', 'cAdd')
  )
}

export { catalogTab }
