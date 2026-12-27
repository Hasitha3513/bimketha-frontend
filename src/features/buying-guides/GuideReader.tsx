import { useState } from 'react'
import { Check, Leaf, BookOpen, ListChecks, ExternalLink, ShoppingBag, Columns2 } from 'lucide-react'
import type { Product } from '../catalog/types'
import { shopImage, smallArt } from '../../shared/brand'
import { relevantProducts, teaStyle, words, type GuideSettings, type TeaStyle } from './model'
import { lessons } from './lessons'
import { grades, gradeIntro, spelling } from './tea'
import { examplesFor, type Example } from './photos'
import { visit, remember } from '../catalog/navigation'
import { CompareLink, PhotoCompare } from './PhotoCompare'

type GuideProps = {
  initial: number
  compare?: boolean
  photo: (src: string) => string
  initialProduct?: number
  guides: GuideSettings[]
  categories: string[][]
  products: Product[]
  lang: number
  browse: (category: number) => void
  viewProduct: (index: number) => void
  returnToItem?: () => void
}
type Page = 'choose' | 'grades' | 'checks'

export function teaLabel(style: TeaStyle | undefined, lang: number) {
  const say = words(lang)
  if (style === 'black') return say(['Black tea · Grade not specified', 'කළු තේ · ශ්‍රේණිය සඳහන් කර නැහැ', 'கறுப்புத் தேயிலை · தரம் குறிப்பிடப்படவில்லை'])
  if (style === 'green') return say(['Green tea', 'හරිත තේ', 'பச்சைத் தேயிலை'])
  return style || say(['Tea type not recorded', 'තේ වර්ගය සඳහන් කර නැහැ', 'தேயிலை வகை குறிப்பிடப்படவில்லை'])
}

function TeaReferences({ lang, checks }: { lang: number; checks: boolean }) {
  const say = words(lang)
  const links = checks ? [
    ['Sri Lanka Tea Board · Lion Logo', 'https://srilankateaboard.lk/wp-content/uploads/2021/04/Guidelines-For-the-Use-of-Lion-Logo.pdf#page=3'],
    [say(['Colour in the brew', 'තේ පානයේ වර්ණය', 'தேநீரின் நிறம்']), 'https://doi.org/10.1515/chem-2022-0158'],
    [say(['Testing for added colour', 'වර්ණක පරීක්ෂණ', 'சாயப் பரிசோதனை']), 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10076470/'],
  ] : [
    ['Sri Lanka Tea Board · Ceylon Tea', 'https://srilankateaboard.lk/wp-content/uploads/2026/03/Geographical-Indication-Product-Specification-01.pdf#page=5'],
    ['Tea Exporters Association Sri Lanka', 'https://teasrilanka.org/tea-grade'],
  ]
  return (
    <div className="bgRefs">
      <b>{say(['Sources', 'මූලාශ්‍ර', 'ஆதாரங்கள்'])}</b>
      {links.map(([label, url]) => <a key={url} href={url} target="_blank" rel="noopener noreferrer">{label} <ExternalLink aria-hidden="true" /></a>)}
    </div>
  )
}

function GradeList({ lang, examples }: { lang: number; examples: Example[] }) {
  const say = words(lang)
  return (
    <div className="bgGrades">
      <p>{say(gradeIntro)}</p>
      <dl>
        {grades.map(({ code, name, text }, i) => (
          <div key={code}>
            <dt><img loading="lazy" alt="" src={examples[i].src} className={examples[i].tray ? 'bgTray' : undefined} />{code}</dt>
            <dd><strong lang="en">{name}</strong><p>{say(text)}</p></dd>
          </div>
        ))}
      </dl>
      <p className="bgNote">{say(spelling)}</p>
      <TeaReferences lang={lang} checks={false} />
    </div>
  )
}

export function GuideReader(p: GuideProps) {
  const [category, setCategory] = useState(p.initial)
  const [page, changePage] = useState<Page>(() => {
    const last = history.state?.guidePage
    return last === 'grades' || last === 'checks' ? last : p.compare ? 'grades' : 'choose'
  })
  const setPage = (next:Page) => {
    remember({guidePage:next})
    changePage(next)
  }
  const [choice, setChoice] = useState(() => {
    const saved = history.state?.choice
    if (Number.isInteger(saved) && lessons[p.guides[p.initial].topic].choices[saved]) return Number(saved)
    if (p.initialProduct === undefined || p.guides[p.initial].topic !== 'tea') return 0
    const style = teaStyle(p.products[p.initialProduct])
    if (!style) return 0
    return Math.max(0, lessons.tea.choices.findIndex(item => item.styles?.includes(style)))
  })
  const guide = p.guides[category]
  const lesson = lessons[guide.topic]
  const isTea = guide.topic === 'tea'
  const say = words(p.lang)
  const selected = lesson.choices[choice]
  const matches = relevantProducts(p.products, category, selected)
  const items = relevantProducts(p.products, category)
  const examples = examplesFor(guide, p.products, category, p.lang, p.photo)
  const canCompare = examples.length > 1
  const current = p.initialProduct !== undefined && category === p.initial ? p.products[p.initialProduct] : undefined
  const style = current && isTea ? teaStyle(current) : undefined
  const preferred = style && style !== 'black' && selected.styles?.includes(style) ? style : selected.styles?.[0]
  const first = preferred === 'green' ? grades.length : grades.findIndex(g => g.code === preferred)
  const comparison = { examples, lang: p.lang, tea: isTea, first }
  const sections: [Page, string, typeof Leaf][] = [
    ['choose', say(['How to choose', 'තෝරන හැටි', 'தேர்வு செய்வது எப்படி?']), Leaf],
    ['grades', isTea ? say(['Tea grades', 'තේ ශ්‍රේණි', 'தேயிலைத் தரங்கள்'])
      : say(['Compare', 'සසඳන්න', 'ஒப்பிடுக']), isTea ? BookOpen : Columns2],
    ['checks', isTea ? say(['Added colour?', 'වර්ණක දාලාද?', 'சாயம் சேர்த்ததா?']) : say(['What to check', 'පරීක්ෂා කළ යුතු දේ', 'சரிபார்க்க வேண்டியவை']), ListChecks],
  ]
  return (
    <div className="bgReader">
      <div className="bgHero">
        <img src={shopImage(lesson.photo)} srcSet={smallArt(shopImage(lesson.photo))} alt="" />
        <div>
          <select aria-label={say(['Guide category', 'මඟපෙන්වීමේ කාණ්ඩය', 'வழிகாட்டி வகை'])}
            value={category} onChange={e => {
              visit('guide',Number(e.currentTarget.value))
              setCategory(Number(e.currentTarget.value))
              setChoice(0)
              setPage('choose')
            }}>
            {p.categories.map((c, i) => p.guides[i]?.on && <option value={i} key={i}>{say(c)}</option>)}
          </select>
          <h2>{say(lesson.title)}</h2>
        </div>
      </div>
      <div className="bgModes" role="group" aria-label={say(['Guide topics', 'මාතෘකා', 'தலைப்புகள்'])}>
        {sections.map(([key, label, Icon]) => (canCompare || key !== 'grades') && (
          <button key={key} type="button" aria-pressed={page === key} onClick={() => setPage(key)}>
            <Icon aria-hidden="true" />{label}
          </button>
        ))}
      </div>
      <div className="bgBody" key={category + page}>
        {(page === 'choose' || (page === 'grades' && !canCompare)) && <>
          {say(guide.intro) && <p className="bgNote">{say(guide.intro)}</p>}
          <h3>{isTea
            ? say(['How do you like your tea?', 'ඔබ තේ බොන්න කැමති කොහොමද?', 'தேநீரை எப்படி விரும்புகிறீர்கள்?'])
            : say(['What do you have in mind?', 'ඔබේ අවශ්‍යතාව මොකක්ද?', 'எதற்காக வாங்குகிறீர்கள்?'])}</h3>
          <div className="bgChoices">
            {lesson.choices.map((item, i) => (
              <button key={i} type="button" aria-pressed={i === choice} onClick={() => { setChoice(i); remember({choice:i}) }}>
                {i === choice && <Check aria-hidden="true" />}{say(item.label)}
              </button>
            ))}
          </div>
          <p className="bgAdvice" aria-live="polite">{say(selected.tip)}</p>
          {canCompare && <CompareLink {...comparison} open={() => setPage('grades')} />}
          {matches.length > 0 && (
            <div className="bgProducts">
              <b>{say(['In this collection', 'මේ එකතුවේ නිෂ්පාදන', 'இந்தத் தொகுப்பில்'])}</b>
              {matches.map(i => {
                const product = p.products[i]
                return <button type="button" key={i} onClick={() => p.viewProduct(i)}>
                  <img src={product.img} srcSet={smallArt(product.img)} alt="" />
                  <span><strong>{say(product.name)}</strong><small>{product.size}{isTea && ' · ' + teaLabel(teaStyle(product), p.lang)}</small></span>
                  <span className="bgView">{say(['View', 'බලන්න', 'பார்க்க'])}</span>
                </button>
              })}
            </div>
          )}
          {isTea && !matches.length && <p>{say(['No tea in this collection has a matching label yet.', 'මේ තේ වර්ගයට ගැළපෙන නමක් දැනට ලැයිස්තුවේ නැහැ.', 'இந்த வகைக்குரிய தேயிலை தற்போது பட்டியலில் இல்லை.'])}</p>}
        </>}
        {page === 'grades' && canCompare && <>
          <PhotoCompare remember={remember} {...comparison} />
          {isTea && <GradeList lang={p.lang} examples={examples} />}
        </>}
        {page === 'checks' && <>
          <h3>{isTea
            ? say(['Can colour tell you if tea is genuine?', 'පාටෙන් විතරක් තේ හඳුනාගන්න පුළුවන්ද?', 'நிறத்தை வைத்து மட்டும் தேயிலையின் தூய்மையை அறிய முடியுமா?'])
            : say(['Before you buy', 'මිලදී ගන්න කලින්', 'வாங்கும் முன்'])}</h3>
          <ol className="bgChecks">
            {lesson.checks.map((line, i) => <li key={i}>{say(line)}</li>)}
            {say(guide.checks) && <li>{say(guide.checks)}</li>}
          </ol>
          {isTea && <TeaReferences lang={p.lang} checks />}
        </>}
        <div className="bgActions">
          {p.returnToItem && <button type="button" onClick={p.returnToItem}>{say(['Back to product', 'නැවත නිෂ්පාදනයට', 'பொருளுக்குத் திரும்புக'])}</button>}
          {items.length > 0 && <button className="bgShop" type="button" onClick={() => p.browse(category)}>
            <ShoppingBag aria-hidden="true" />{say(['Shop', 'මිලදී ගන්න', 'வாங்க'])} · {say(p.categories[category])}
          </button>}
        </div>
      </div>
    </div>
  )
}
