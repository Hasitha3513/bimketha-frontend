import type { RecipeEntry } from '../storefront/model'
import {
  c,
  action,
  picture,
  s,
  openBox,
  L,
  F,
  home,
  items,
  metric,
  save,
  prod,
  id,
  share,
  addList,
} from '../explore/club'
import { esc, lang, get, addText, money, count, set } from '../storefront/start'
import { RecipeBook, Sales, site } from '../storefront/core'
import { artSrc } from '../storefront/sections'
import { Member } from '../account/membership'
import { community } from '../community/feed'
import { Flash } from '../promotions/flash'
import { detail } from '../catalog/details'
import { add } from '../cart/checkout'
function recipeCard(i: number) {
  const r = c.recipes[i]
  return action(
    picture(r) +
      `<span><small>${r.time} ${s('min', 'විනාඩි', 'நிமி')}</small><b>${esc(RecipeBook.text(r, 'name', lang))}</b></span>`,
    'recipe(' + i + ')',
    'ccRecipe',
  )
}
function dish(r: RecipeEntry, index: number) {
  return {
    index,
    title: RecipeBook.text(r, 'name', lang),
    img: r.img ? artSrc(r.img) : '',
    art: r.art || 0,
    minutes: r.time,
    serves: r.serves,
    saved: get('cookbook', []).includes(index),
  }
}
function kitchen(saved = false) {
  if (saved && Member.block('collect', () => kitchen(true))) return
  openBox(L('kitchen'), '<div id="recipeView" class="ccStack"></div>', true)
  window.BimViews.shelf({
    lang,
    saved,
    open: recipe,
    shelf: kitchen,
    dishes: c.recipes.flatMap((r, i) => (r.on ? [dish(r, i)] : [])),
    submit: F('community') ? () => community(0, 'recipe') : undefined,
  })
}
function recipe(i: number) {
  const r = c.recipes[i]
  if (!r?.on || !F('kitchen')) return home()
  const ids = r.items.filter((j) => items().includes(j) && !Sales.reason(site, j, Flash.now()))
  metric('recipe.' + i)
  openBox(L('kitchen'), '<div id="recipeView" class="ccStack"></div>', true)
  window.BimViews.recipe({
    lang,
    dish: dish(r, i),
    shelf: kitchen,
    open: recipe,
    title: L('kitchen'),
    saveLabel: save(),
    addLabel: addText(),
    ingredients: RecipeBook.parts(RecipeBook.text(r, 'pantry', lang)),
    method: RecipeBook.parts(RecipeBook.text(r, 'method', lang)),
    packs: ids.map((j) => {
      const p = prod(j)
      return {
        index: id(j),
        name: p.name[lang] || p.name[0],
        img: p.img,
        size: p.size,
        cost: Flash.unit(id(j)),
      }
    }),
    money,
    mark: () => bookmark(i),
    share: c.share ? () => share('recipe', i) : undefined,
    detail,
    add: (j) => {
      const before = count()
      add(j)
      return count() > before
    },
    addAll: () => addList(ids),
  })
}
function bookmark(i: number) {
  if (Member.block('collect', () => bookmark(i))) return
  const a = get('cookbook', [])
  set('cookbook', a.includes(i) ? a.filter((v) => v !== i) : [...a, i])
  recipe(i)
}

export { kitchen, recipe, bookmark, recipeCard }
