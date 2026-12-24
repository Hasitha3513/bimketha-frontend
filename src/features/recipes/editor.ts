import type { RecipeEntry } from './recipe-book'
import { RecipeBook, SiteModel, Sales } from '../storefront/core'
import {
  lang,
  E,
  draft,
  hint,
  btn,
  bookNo,
  items,
  obj,
  check,
  Lang,
  trn,
  pair,
  num,
  title,
  renderTab,
  websiteEditorStudioState,
  record,
  confirmAction,
  fields,
  notice,
} from '../website-editor/studio'
import { stockTime } from '../promotions/flash-editor'
// Hidden and archived recipes keep their index so existing bookmarks never change dishes.
let editingRecipe = false,
  recipeFilter = 'book',
  recipeQuery = '',
  ingredientQuery = ''
const linkedCount = (n: number) => n + (n === 1 ? ' product linked' : ' products linked')
const recipeTitle = (r: RecipeEntry, i: number) =>
  RecipeBook.text(r, 'name', lang) || 'Untitled recipe ' + (i + 1)
function dishArt(r: { art: number; img?: string }) {
  if (r.img) return '<img class="rbThumb" alt="" src="' + E(SiteModel.photo(r.img)) + '">'
  return (
    '<span class="rbThumb rbDish" style="background-position:' +
    Math.min(100, (Number(r.art) || 0) * 50) +
    '% center" aria-hidden="true"></span>'
  )
}
function recipeRows() {
  const term = recipeQuery.toLowerCase().trim()
  const list = draft.club.recipes
    .map((r, i) => ({ r, i }))
    .filter(({ r }) => {
      if (recipeFilter === 'archive' ? !r.archived : r.archived || (recipeFilter === 'hidden' && r.on))
        return false
      return [...r.name, ...r.pantry].join(' ').toLowerCase().includes(term)
    })
  if (!list.length)
    return hint(
      term
        ? 'No matching recipes.'
        : recipeFilter === 'archive'
          ? 'No archived recipes.'
          : recipeFilter === 'hidden'
            ? 'No hidden recipes.'
            : 'Add a recipe to get started.',
    )
  return list
    .map(({ r, i }) => {
      const state = r.archived
        ? 'Archived'
        : !r.on
          ? 'Hidden'
          : !RecipeBook.languages(r).length
            ? 'Incomplete'
            : draft.club.kitchen
              ? 'Enabled'
              : 'Book off'
      const langs = RecipeBook.languages(r)
        .map((l) => ['EN', 'සිං', 'தமிழ்'][l])
        .join(' · ')
      const caption =
        '<span class="rbCaption"><b>' +
        E(recipeTitle(r, i)) +
        '</b><small>' +
        r.time +
        ' min · ' +
        r.serves +
        (r.serves === 1 ? ' serving' : ' servings') +
        '</small><small><strong>' +
        state +
        '</strong>' +
        (langs ? ' · ' + langs : '') +
        '</small></span>'
      return r.archived
        ? '<div class="rbRow">' +
            dishArt(r) +
            caption +
            btn('Restore', 'rbRestore:' + i, 'cLink') +
            '</div>'
        : btn(dishArt(r) + caption + '<span class="rbEdit">Edit</span>', 'rbEdit:' + i, 'rbRow')
    })
    .join('')
}
function shopLinks() {
  const r = draft.club.recipes[bookNo]
  const term = ingredientQuery.toLowerCase().trim()
  return (
    items()
      .filter(([i]) => draft.products[i].name.join(' ').toLowerCase().includes(term))
      .map(([i, l]) => {
        const p = draft.products[i],
          reason = Sales.reason(draft, i, stockTime())
        return (
          '<label class="rbProduct"><input type="checkbox" data-ing="' +
          i +
          '" ' +
          (r.items.includes(i) ? 'checked' : '') +
          '><img alt="" src="' +
          E(SiteModel.photo(p.img)) +
          '"><span>' +
          E(l) +
          '<small>' +
          E(p.size) +
          (reason ? ' · ' + reason : '') +
          '</small></span></label>'
        )
      })
      .join('') || hint('No matching products.')
  )
}
function recipeListField(label: string, path: string, key: string, example: string) {
  const value = RecipeBook.parts(String(obj(path + key + '.' + lang) || '')).join('\n')
  return (
    '<label class="cField"><span>' +
    label +
    '</span><textarea data-path="' +
    path +
    key +
    '.' +
    lang +
    '" rows="' +
    (key === 'method' ? 6 : 4) +
    '" maxlength="4500" placeholder="' +
    E(example) +
    '">' +
    E(value) +
    '</textarea></label>'
  )
}
function recipePanel() {
  const f = draft.club,
    r = f.recipes[bookNo]
  const visibility = check('Show recipe book on website', 'club.kitchen')
  const status = f.kitchen
    ? ''
    : hint('The book is hidden from customers. You can still preview and edit recipes here.')
  if (!editingRecipe || !r) {
    return (
      '<div class="rbPanel">' +
      btn('+ Add recipe', 'addRecipe', 'rbPrimary') +
      visibility +
      status +
      '<label class="cField"><span>Search recipes</span><input type="search" id="rbSearch" value="' +
      E(recipeQuery) +
      '" placeholder="Recipe or ingredient"></label>' +
      '<div class="fTabs rbTabs">' +
      [
        ['book', 'Recipes'],
        ['hidden', 'Hidden'],
        ['archive', 'Archived'],
      ]
        .map(([k, label]) => btn(label, 'rbFilter:' + k, k === recipeFilter ? 'sel' : ''))
        .join('') +
      '</div>' +
      '<div id="rbList">' +
      recipeRows() +
      '</div>' +
      hint('Use Publish changes to update the customer recipe book.') +
      '<a class="rbOpen" target="_blank" rel="noopener" href="/?discover=kitchen">Open published recipe book</a></div>'
    )
  }
  const path = 'club.recipes.' + bookNo + '.'
  return (
    '<div class="rbPanel"><div class="rbBar">' +
    btn('All recipes', 'rbBack', 'cLink') +
    btn('Done', 'rbDone', 'rbDone') +
    '</div>' +
    (!f.kitchen ? visibility + status : '') +
    check('Show this recipe after publishing', path + 'on') +
    Lang() +
    trn('Recipe name', path + 'name', 86) +
    pair(num('Minutes', path + 'time', 500, 1), num('Servings', path + 'serves', 50, 1)) +
    hint(
      'Enter the name, ingredients and steps in at least one language. Other translations are optional.',
    ) +
    recipeListField('Ingredients · one per line', path, 'pantry', '2 tsp black tea\n1 cinnamon quill') +
    recipeListField(
      'Instructions · one step per line',
      path,
      'method',
      'Bring the water to a boil.\nAdd the tea and cinnamon.',
    ) +
    title('Recipe photo') +
    '<div class="rbCover">' +
    dishArt(r) +
    '<div><label class="rbUpload">Upload photo<input type="file" data-upload="' +
    path +
    'img" accept="image/jpeg,image/png,image/webp"></label><small>JPG, PNG or WebP up to 3 MB</small></div></div>' +
    '<div class="rbPhotos">' +
    [0, 1, 2]
      .map((i) =>
        btn(
          dishArt({ art: i }) + '<span>' + ['Milk tea', 'Iced tea', 'Pudding'][i] + '</span>',
          'rbArt:' + i,
          !r.img && r.art === i ? 'sel' : '',
        ),
      )
      .join('') +
    '</div>' +
    title('Shop the recipe') +
    hint(
      'Choose the packs customers can add to their bag. Hidden products and held or expired batches are excluded.',
    ) +
    '<label class="cField"><span>Find products</span><input type="search" id="rbProducts" value="' +
    E(ingredientQuery) +
    '" placeholder="Search catalog"></label><div id="rbChoices">' +
    shopLinks() +
    '</div>' +
    '<p class="cNote" id="rbCount">' +
    linkedCount(r.items.length) +
    '</p>' +
    btn('Done', 'rbDone', 'rbPrimary') +
    hint('Edits are saved in your local draft. Publish changes to update the website.') +
    '<div class="rbBar">' +
    btn('Duplicate', 'rbDuplicate') +
    btn('Archive recipe', 'rbArchive', 'danger') +
    '</div></div>'
  )
}
function recipeAction(key: string, arg: string, i: number) {
  if (key !== 'addRecipe' && !key.startsWith('rb')) return false
  const list = draft.club.recipes
  if (key === 'rbFilter') {
    recipeFilter = arg
    recipeQuery = ''
    renderTab(false)
    return true
  }
  if (key === 'rbEdit') {
    websiteEditorStudioState.bookNo = i
    editingRecipe = true
    ingredientQuery = ''
    websiteEditorStudioState.lang = RecipeBook.languages(list[i])[0] ?? 0
  }
  if (key === 'rbArt') {
    list[bookNo].img = ''
    list[bookNo].art = i
    record(false)
    renderTab()
    return true
  }
  if (key === 'rbArchive') {
    const row = list[bookNo]
    confirmAction(
      'Archive this recipe?',
      recipeTitle(row, bookNo) +
        ' will leave the customer book after you publish. Restore it from Archived at any time.',
      () => {
        RecipeBook.archive(row)
        editingRecipe = false
        record(false)
        renderTab()
        fields.scrollTop = 0
      },
      'Archive',
    )
    return true
  }
  if (key === 'rbRestore') {
    RecipeBook.restore(list[i])
    recipeFilter = 'book'
    websiteEditorStudioState.bookNo = i
    editingRecipe = true
    ingredientQuery = ''
    websiteEditorStudioState.lang = RecipeBook.languages(list[i])[0] ?? 0
    record(false)
  }
  if (key === 'rbDone' || key === 'rbBack') {
    if (key === 'rbDone' && list[bookNo]?.on && !RecipeBook.languages(list[bookNo]).length) {
      notice(
        'Complete the name, ingredients and steps in one language, or turn off visibility to keep an unfinished recipe.',
        true,
      )
      return true
    }
    editingRecipe = false
    recipeFilter = 'book'
    recipeQuery = ''
  }
  if (key === 'addRecipe' || key === 'rbDuplicate') {
    if (list.length >= 499) {
      notice('The recipe book has reached its limit.', true)
      return true
    }
    const next = key === 'addRecipe' ? RecipeBook.create() : structuredClone(list[bookNo])
    if (key === 'rbDuplicate') {
      next.on = false
      next.name = next.name.map((v, l) => (v ? v.slice(0, 70) + [' copy', ' පිටපත', ' நகல்'][l] : ''))
    }
    list.push(next)
    websiteEditorStudioState.bookNo = list.length - 1
    editingRecipe = true
    ingredientQuery = ''
    recipeFilter = 'book'
    record(false)
  }
  notice('')
  renderTab()
  fields.scrollTop = 0
  if (key === 'rbRestore') notice('Restored as hidden. Enable it before publishing.')
  if (key === 'addRecipe' || key === 'rbDuplicate')
    fields
      .querySelector<HTMLElement>('[data-path^="club.recipes.' + bookNo + '.name."]')
      ?.focus({ preventScroll: true })
  return true
}

const recipesEditorState = {
  get editingRecipe() {
    return editingRecipe
  },
  set editingRecipe(v: typeof editingRecipe) {
    editingRecipe = v
  },
  get recipeQuery() {
    return recipeQuery
  },
  set recipeQuery(v: typeof recipeQuery) {
    recipeQuery = v
  },
  get recipeFilter() {
    return recipeFilter
  },
  set recipeFilter(v: typeof recipeFilter) {
    recipeFilter = v
  },
  get ingredientQuery() {
    return ingredientQuery
  },
  set ingredientQuery(v: typeof ingredientQuery) {
    ingredientQuery = v
  },
}

export { editingRecipe, recipesEditorState, recipePanel, recipeAction, recipeRows, shopLinks, linkedCount }
