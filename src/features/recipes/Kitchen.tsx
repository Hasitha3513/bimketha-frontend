import { useState, type CSSProperties } from 'react'
import { Heart, Share2, Plus, Check } from 'lucide-react'
type Dish = {
  index: number
  title: string
  art: number
  img: string
  minutes: number
  serves: number
  saved: boolean
}
type Base = { lang: number; open: (i: number) => void; shelf: (saved?: boolean) => void }
export type ShelfProps = Base & { dishes: Dish[]; saved: boolean; submit?: () => void }
const translations =
  (lang: number) =>
  (...v: string[]) =>
    v[lang] || v[0]
function Picture({ dish }: { dish: Dish }) {
  return dish.img ? (
    <img src={dish.img} alt="" />
  ) : (
    <span className="ccDish" style={{ '--dish': dish.art * 50 + '%' } as CSSProperties} />
  )
}
export function Shelf({ lang, dishes, saved, open, shelf, submit }: ShelfProps) {
  const [term, search] = useState(''),
    t = translations(lang)
  const rows = dishes.filter(
    (d) => (!saved || d.saved) && d.title.toLowerCase().includes(term.trim().toLowerCase()),
  )
  return (
    <>
      <div className="ccRow">
        <button className={saved ? 'ccBtn' : 'primary'} onClick={() => shelf(false)}>
          {t('All recipes', 'සියල්ල', 'அனைத்தும்')}
        </button>
        <button className={saved ? 'primary' : 'ccBtn'} onClick={() => shelf(true)}>
          <Heart />
          {t('Saved', 'සුරැකි', 'சேமித்தவை')}
        </button>
        {submit && (
          <button className="ccBtn" onClick={submit}>
            {t('Submit a recipe', 'වට්ටෝරුවක් දෙන්න', 'குறிப்பு பகிரவும்')}
          </button>
        )}
      </div>
      <input
        type="search"
        aria-label={t('Search recipes', 'වට්ටෝරු සොයන්න', 'சமையல் குறிப்புகளைத் தேடுங்கள்')}
        placeholder={t('Search recipes', 'වට්ටෝරු සොයන්න', 'சமையல் குறிப்புகளைத் தேடுங்கள்')}
        value={term}
        onChange={(e) => search(e.target.value)}
      />
      <div className="ccRecipes">
        {rows.map((d) => (
          <button key={d.index} className="ccRecipe" onClick={() => open(d.index)}>
            <Picture dish={d} />
            <span>
              <small>
                {d.minutes} {t('min', 'විනාඩි', 'நிமி')}
              </small>
              <b>{d.title}</b>
            </span>
          </button>
        ))}
        {!rows.length && (
          <p className="recipeEmpty">
            {term
              ? t('No matches', 'ගැළපෙන දේ හමු නොවීය', 'பொருத்தம் இல்லை')
              : saved
                ? t(
                    'Save a recipe to find it here.',
                    'මෙතැන බලන්න වට්ටෝරුවක් සුරකින්න.',
                    'இங்கே காண ஒரு குறிப்பைச் சேமிக்கவும்.',
                  )
                : t(
                    'No recipes are available yet.',
                    'දැනට වට්ටෝරු නැත.',
                    'இன்னும் சமையல் குறிப்புகள் இல்லை.',
                  )}
          </p>
        )}
      </div>
    </>
  )
}
type Ingredient = { index: number; name: string; img: string; size: string; cost: number }
export type RecipeProps = Base & {
  dish: Dish
  title: string
  saveLabel: string
  addLabel: string
  ingredients: string[]
  method: string[]
  packs: Ingredient[]
  money: (n: number) => string
  mark: () => void
  share?: () => void
  addAll: () => void
  detail: (i: number) => void
  add: (i: number) => boolean
}
export function Recipe(p: RecipeProps) {
  const t = translations(p.lang),
    d = p.dish
  const [checked, mark] = useState<number[]>([]),
    [added, record] = useState<number[]>([])
  return (
    <>
      <div className="ccRow">
        <button className="ccBtn" onClick={() => p.shelf()}>
          {p.title}
        </button>
        <button className={d.saved ? 'primary' : 'ccBtn'} onClick={p.mark}>
          <Heart />
          {d.saved ? t('Saved', 'සුරැකි', 'சேமித்தவை') : p.saveLabel}
        </button>
        {p.share && (
          <button className="ccBtn" onClick={p.share}>
            <Share2 />
            {t('Share', 'බෙදාගන්න', 'பகிர்')}
          </button>
        )}
      </div>
      <div className="ccTwo">
        <div className="ccRecipePic">
          <Picture dish={d} />
        </div>
        <div className="ccStack">
          <div className="ccLead">{d.title}</div>
          <b>
            {d.minutes} {t(d.minutes === 1 ? 'minute' : 'minutes', 'විනාඩි', 'நிமிடம்')} ·{' '}
            {t('Serves', 'ප්‍රමාණය', 'பரிமாறல்')} {d.serves}
          </b>
          <h3 className="recipeHeading">
            {t('Ingredients', 'අවශ්‍ය ද්‍රව්‍ය', 'தேவையான பொருட்கள்')} · {checked.length}/
            {p.ingredients.length}
          </h3>
          {p.ingredients.map((ingredient, i) => (
            <label key={i} className="ccCheck">
              <input
                type="checkbox"
                checked={checked.includes(i)}
                onChange={(e) => mark(e.target.checked ? [...checked, i] : checked.filter((k) => k !== i))}
              />
              <span>{ingredient}</span>
            </label>
          ))}
        </div>
      </div>
      <h3 className="recipeHeading">{t('Method', 'සාදන ආකාරය', 'செய்முறை')}</h3>
      <ol className="ccSteps">
        {p.method.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ol>
      {p.packs.length > 0 && (
        <>
          <h3>{t('Shop the recipe', 'අවශ්‍ය භාණ්ඩ මිලදී ගන්න', 'தேவையானவற்றை வாங்க')}</h3>
          {p.packs.map((row) => (
            <div className="ccEntry" key={row.index}>
              <button onClick={() => p.detail(row.index)}>
                <img src={row.img} alt="" />
                <span>
                  {row.name}
                  <small>
                    {row.size} · {p.money(row.cost)}
                  </small>
                </span>
              </button>
              <button
                className="ccAdd"
                aria-label={p.addLabel}
                onClick={() => {
                  if (p.add(row.index)) record([...added, row.index])
                }}
              >
                {added.includes(row.index) ? <Check /> : <Plus />}
              </button>
            </div>
          ))}
          <button className="primary" onClick={p.addAll}>
            {t('Add listed packs', 'මේ පැකට් එකතු කරන්න', 'பொதிகளைச் சேர்')} ·{' '}
            {p.money(p.packs.reduce((a, x) => a + x.cost, 0))}
          </button>
        </>
      )}
    </>
  )
}
