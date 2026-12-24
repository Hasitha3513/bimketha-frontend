type RecipeText = 'name' | 'pantry' | 'method'
export type RecipeEntry = Record<RecipeText, string[]> & {
  time: number
  serves: number
  items: number[]
  on: boolean
  art: number
  img: string
  archived?: boolean
}

// Recipe positions are also used in bookmarks, shared URLs and activity history.
export const RecipeBook = (() => {
  const create = (): RecipeEntry => ({
    name: ['', '', ''],
    time: 10,
    serves: 2,
    items: [],
    on: true,
    art: 0,
    img: '',
    pantry: ['', '', ''],
    method: ['', '', ''],
  })
  const parts = (value?: string) =>
    (value || '')
      .split(/[|\r\n]+/)
      .map((v) => v.trim())
      .filter(Boolean)
  const complete = (r: RecipeEntry, l: number) =>
    !!r.name[l]?.trim() && parts(r.pantry[l]).length > 0 && parts(r.method[l]).length > 0
  const languages = (r: RecipeEntry) => [0, 1, 2].filter((l) => complete(r, l))
  function text(r: RecipeEntry, key: RecipeText, lang: number) {
    const primary = languages(r)[0] ?? 0
    return (
      [lang, primary, 0, 1, 2]
        .map((i) => r[key][i]?.trim())
        .find((v) => (key === 'name' ? v : parts(v).length)) || ''
    )
  }
  function problem(list: RecipeEntry[]) {
    if (list.length >= 500) return 'The recipe book supports up to 499 recipes.'
    for (const [i, r] of list.entries()) {
      if (!r.on || r.archived) continue
      if (!languages(r).length)
        return (
          'Complete the name, ingredients and steps in one language for ' +
          (text(r, 'name', 0) || 'recipe ' + (i + 1)) +
          ', or hide it.'
        )
      if (
        !Number.isInteger(r.time) ||
        r.time < 1 ||
        r.time > 500 ||
        !Number.isInteger(r.serves) ||
        r.serves < 1 ||
        r.serves > 50
      )
        return 'Check the cooking time and servings for ' + text(r, 'name', 0) + '.'
    }
    return ''
  }
  function preview<T extends { club: { kitchen: boolean; recipes: RecipeEntry[] } }>(
    data: T,
    index: number,
  ) {
    const copy = structuredClone(data)
    copy.club.kitchen = true
    const selected = copy.club.recipes[index]
    if (selected) {
      selected.on = true
      selected.archived = false
      if (!text(selected, 'name', 0))
        selected.name = ['New recipe', 'අලුත් වට්ටෝරුව', 'புதிய சமையல் குறிப்பு']
    }
    return copy
  }
  function archive(r: RecipeEntry) {
    r.archived = true
    r.on = false
  }
  function restore(r: RecipeEntry) {
    r.archived = false
    r.on = false
  }
  return { create, parts, complete, languages, text, problem, preview, archive, restore }
})()
