import { SoundToggle } from '../ambience/Sound'
import { ThemePicker } from '../ambience/ThemePicker'
import { fragment } from '../../shared/markup'
import { site, SiteModel } from '../storefront/core'
import { StoreLogo } from '../storefront/StoreLogo'
import { BimLauncher } from '../assistant/BimLauncher'
import {
  P,
  t,
  N,
  names,
  b,
  lang,
  icon,
  pop,
  all,
  C,
  tr,
  $,
  count,
  show,
  wish,
  money,
  esc,
  addText,
  shut,
  paused,
  storefrontAppState,
  get,
} from '../storefront/start'
import { custom, artSrc, storeGo, safeAction, tourEnabled, copyOr } from '../storefront/sections'
import { giftEntry, giftTools, giftTitle, giftArt } from '../gifting/hamper'
import { trioName } from '../gifting/trio'
import { Flash } from '../promotions/flash'
import { smallArt } from '../../shared/brand'
import { detail } from '../catalog/details'
import { shop, renderShop } from '../catalog/actions'
// Ceylon Reserve · all product IDs, languages, prices, saved items and checkout come from the existing shop.
const reserveIds = site.tour.filter(i => site.products[i] && !site.products[i].hidden).map(SiteModel.idx)
const lastChapter = Math.max(0, reserveIds.length - 1)
const tourSpan = lastChapter + 0.28
const tourCustom = (i: number, k: number) =>
  i !== [0, 6, 7, 10][k] || P[+i].img !== artSrc('media/' + (i + 2) + '.jpeg') || P[+i].custom
const reserveLabel = () => custom(site.tourTitle, t('Tasting tour', 'රස චාරිකාව', 'சுவைப் பயணம்'))
const reserveName = () => t('Ceylon Reserve', 'ලක් රස එකතුව', 'இலங்கைத் தேர்வு')
const exploreLabel = () => t('Shop the collection', 'එකතුව බලන්න', 'தொகுப்பைக் காண்க')
const arrowArt = '<svg viewBox="0 0 32 18" aria-hidden="true"><path d="M1 9H30M23 2l7 7-7 7"/></svg>'
const rLine =
  '<svg viewBox="0 0 102 14" aria-hidden="true"><path d="M1 7H78M78 7l8-3 8 3-8 3Z"/><circle cx="99" cy="7" r="1"/></svg>'
const reserveKicker = (text: string) => `<div class="rkicker">${rLine}<span>${text}</span>${rLine}</div>`
const reserveJourney = () => t('Scroll to explore', 'පහළට යන්න', 'கீழே நகர்த்தவும்')
function reserveHeader() {
  const n = N(),
    langs = names
      .map((s, i) =>
        b(s + (lang === i ? icon('check') : ''), 'switchLang(' + i + ')', lang === i ? 'active' : ''),
      )
      .join('')
  const select = pop(icon('globe') + ['EN', 'සිං', 'தமி'][lang], 'language', langs, 'lang')
  const shelf = pop(
    n[1],
    'shopping',
    b(all(), 'shop()') +
      giftEntry() +
      b(trioName(), 'builder()') +
      C.map((c, i) => SiteModel.categoryOn(i) ? b(tr(c), 'shop(' + i + ')') : '').join(''),
  )
  window.BimViews.section(
    $('header'),
    <>
      <div className="wrap">
        <button className="burger" data-shop-click="menu()" aria-label={t('Menu', 'මෙනුව', 'பட்டி')}>
          {fragment(icon('menu'))}
        </button>
        <StoreLogo />
        <nav>
          {fragment(shelf)}
          <button data-shop-click="toTaste(0)">{fragment(reserveLabel())}</button>
          {fragment(giftEntry('gnav'))}
          <button data-shop-click="movie()">{fragment(n[2])}</button>
        </nav>
        <div className="tools">
          {site.audio && <SoundToggle lang={lang} compact />}
          {fragment(giftTools())}
          {site.showTheme && <ThemePicker lang={lang} />}
          {fragment(select)}
          <i className="sep" />
          <button aria-label={n[5]} data-shop-click="searchBox()">
            {fragment(icon('search'))}
          </button>
          <button aria-label={n[6]} data-shop-click="account()" className="acc">
            {fragment(icon('user'))}
          </button>
          <button aria-label={n[7]} data-shop-click="cart()">
            {fragment(icon('bag'))}
            <span id="count" className="badge">
              {count()}
            </span>
          </button>
        </div>
      </div>
      <i id="rProgress" />
    </>,
    site.club.assistant && site.club.assistantLauncher && (
      <BimLauncher
        lang={lang}
        membersOnly={site.club.memberAssistant}
        greetings={site.club.assistantGreetings}
      />
    ),
  )
}
function reserveMenu() {
  show(
    N()[0],
    `<div class="list">${giftEntry()}${b(N()[0], 'home()')}${b(all(), 'shop()')}${b(reserveLabel(), 'toTaste(0)')}${b(trioName(), 'builder()')}${b(wish(), 'saved()')}${['movie()', 'outlets()', 'partners()', 'searchBox()', 'account()', 'cart()'].map((a, i) => b(N()[i + 2], a)).join('')}</div>`,
  )
}
function reserveHero() {
  window.BimViews.hero({
    lang,
    site,
    products: P,
    photo: artSrc,
    journey: reserveJourney(),
    price: (i) => money(Flash.unit(i)),
    shop: () => storeGo(safeAction(site.heroAction)),
    open: detail,
    tour: () => (tourEnabled() ? toTaste(0) : shop()),
  })
}
const tasteTitles = () => [
  t('Ceylon <em>Black Tea</em>', 'ලංකා <em>කළු තේ</em>', 'இலங்கைக் <em>கறுப்புத் தேயிலை</em>'),
  t('Golden <em>Honey</em>', 'රන්වන් <em>මී පැණි</em>', 'பொன்னிறத் <em>தேன்</em>'),
  t('Dried <em>Mango</em>', 'වියළි <em>අඹ</em>', 'உலர்ந்த <em>மாம்பழம்</em>'),
  t('Ceylon <em>Coffee</em>', 'ලංකා <em>කෝපි</em>', 'இலங்கைக் <em>காப்பி</em>'),
]
const tastingNotes = () => [
  t(
    'Rich, full-bodied black tea with a deep amber glow. Pour it plain or add a splash of milk.',
    'රන්වන් කහට පැහැයෙන් යුතු කළු තේ කෝප්පයක්. කිරි සමඟ හෝ කහට ලෙස රස විඳින්න.',
    'செறிந்த சுவையுடன் பொன்னிறக் கறுப்புத் தேநீர். தனியாகவோ பாலுடனோ சுவையுங்கள்.',
  ),
  t(
    'A spoonful of golden honey to swirl into tea, drizzle over fruit or spread on toast.',
    'තේ කෝප්පයට එක් කරන්න. නැවුම් පලතුරු හෝ පාන් සමඟ රස විඳින්න.',
    'தேநீரில் கலக்கவும், பழங்களில் ஊற்றவும், ரொட்டியில் தடவவும் ஏற்ற பொன்னிறத் தேன்.',
  ),
  t(
    'Golden slices of dried mango, sweet and tangy with a soft, chewy bite.',
    'මිහිරි පැණි රසට ඇඹුල් රස මුසු වූ, රන්වන් පැහැති වියළි අඹ පෙති.',
    'இனிப்பும் புளிப்பும் கலந்த மென்மையான பொன்னிற உலர் மாம்பழத் துண்டுகள்.',
  ),
  t(
    'Start the day with the deep aroma of Ceylon coffee, one freshly brewed cup at a time.',
    'නැවුම්ව පිළියෙල කළ ලංකා කෝපි කෝප්පයක සුවඳින් දවස අරඹන්න.',
    'புதிதாகத் தயாரித்த இலங்கைக் காப்பியின் செறிந்த மணத்துடன் நாளைத் தொடங்குங்கள்.',
  ),
]
function tasteCard(i: number, k: number) {
  const p = P[+i],
    desc = tourCustom(i, k) ? tr(p.desc) : tastingNotes()[k]
  const pack = tourCustom(i,k) ? p.img : artSrc('media/pop' + [1,2,0,3][k] + '.webp')
  return `<article class="tchapter taste${k}" ${k ? 'inert' : ''}>
  <div class="tasteCopy">
   <div class="tnum">${reserveLabel()} <span></span> 0${k + 1} / 0${reserveIds.length}</div>
   <h2>${tourCustom(i, k) ? tr(p.name) : tasteTitles()[k]}</h2>
   <p>${desc}</p>
   <div class="tprice"><span data-unit="${i}">${money(Flash.unit(i))}</span> <small>· &nbsp;${esc(p.size)}</small></div>
   <div class="tactions">${b(icon('bag') + addText(), 'add(' + i + ')', 'rcta')}${b(t('View details', 'විස්තර බලන්න', 'விவரங்கள்') + arrowArt, 'detail(' + i + ')', 'topen')}</div>
  </div>
  <button class="tpack" aria-label="${tr(p.name)}" data-shop-click="detail(${i})"><img class="${tourCustom(i, k) ? 'customPack' : ''}" src="${smallArt(pack) || pack}" alt="" loading="lazy" fetchpriority="low" decoding="async"></button>
 </article>`
}
function reserveStore(renderCatalog = true) {
  const shortLabels = [tr(C[0]), tr(C[3]), t('Mango', 'අඹ', 'மாம்பழம்'), tr(C[7])]
  const tour = reserveIds
    .map((i, k) =>
      b(
        '<span>0' +
          (k + 1) +
          '</span> ' +
          (tourCustom(i, k) ? tr(C[P[+i].cat]) : shortLabels[k]) +
          '<i></i>',
        'toTaste(' + k + ')',
        'tjump',
      ),
    )
    .join('')
  const sections = [...site.sections]
  for (const id of ['tour', 'catalog', 'gifts']) {
    if (!sections.some((entry) => entry.id === id)) sections.push({ id, on: true })
  }
  window.BimViews.section(
    $('store'),
    sections.map((entry) => {
      if (entry.id === 'tour')
        return (
          <section
            key="tour"
            id="tasting"
            aria-label={site.tourTitle?.[lang] || reserveLabel()}
            hidden={!entry.on || !reserveIds.length}
            style={{ '--tour-length': 1 + lastChapter * 2.35 / 3 } as React.CSSProperties}
          >
            <div className="tstage" id="tasteStage">
              <div className="tglow" />
              <div className="torbit" aria-hidden="true">
                <i />
                <i />
              </div>
              <div className="tframe">{fragment(reserveIds.map(tasteCard).join(''))}</div>
              <div className="tsteps">
                {fragment(tour)}
                <button className="tskip" data-shop-click="shop()">
                  {fragment(N()[1] + arrowArt)}
                </button>
              </div>
            </div>
          </section>
        )
      if (entry.id === 'catalog')
        return (
          <section key="catalog" id="catalog" tabIndex={-1} className="wrap section">
            <div className="rshop">
              {fragment(reserveKicker(custom(site.catalogTag, reserveName())))}
              <h2>{fragment(t('The <em>collection</em>', 'අපේ නිෂ්පාදන', 'எங்கள் தொகுப்பு'))}</h2>
              <div className="rfind">
                <button className="plain" data-shop-click="searchBox()">
                  {fragment(icon('search'))}
                  {N()[5]}
                </button>
                <button className="plain" data-shop-click="saved()">
                  {fragment(icon('heart'))}
                  {wish()}
                </button>
              </div>
            </div>
            <div className="filters" id="filters" />
            <div id="categoryGuide" />
            <div className="products" id="products" />
          </section>
        )
      if (entry.id === 'gifts')
        return (
          <section key="gifts" className="rgift" hidden={!entry.on || !site.gifts}>
            <div className="rgiftphoto">
              <img src={artSrc(site.basketPhoto)} srcSet={smallArt(artSrc(site.basketPhoto))} alt="" loading="lazy" />
            </div>
            <div>
              {fragment(reserveKicker(esc(site.brand)))}
              <h2>{fragment(custom(site.giftTitle, giftTitle()))}</h2>
              <p>
                {fragment(
                  custom(
                    site.giftBody,
                    t(
                      'Fill a gift pack or hamper with their favourites. Add your own message and choose where we’ll deliver it.',
                      'තෑගි පෙට්ටියකට හෝ කූඩයකට ඔවුන් කැමති දේ තෝරන්න. ඔබේ පණිවිඩයත් අප එය යැවිය යුතු ලිපිනයත් එක් කරන්න.',
                      'பரிசுப் பெட்டி அல்லது கூடையில் விருப்பமான பொருட்களைத் தேர்ந்தெடுத்து உங்கள் வாழ்த்தையும் விநியோக முகவரியையும் சேர்க்கவும்.',
                    ),
                  ),
                )}
              </p>
              <button className="rcta" data-shop-click="openGift()">
                {fragment(giftArt + giftTitle())}
              </button>
              <button className="alsoTrio" data-shop-click="builder()">
                {fragment(trioName() + arrowArt)}
              </button>
            </div>
          </section>
        )
      if (entry.on && entry.id.startsWith('feature'))
        return (
          <section key={entry.id} id={entry.id} className={'custom-feature' + (entry.flip ? ' flip' : '')}>
            <img loading="lazy" src={artSrc(entry.img)} alt="" />
            <div>
              <h2>{fragment(copyOr(entry.title, ''))}</h2>
              <p>{fragment(copyOr(entry.body, ''))}</p>
              <button
                className="primary"
                data-shop-click={"storeGo('" + safeAction(entry.action || 'catalog') + "')"}
              >
                {fragment(copyOr(entry.cta, N()[1]))}
              </button>
            </div>
          </section>
        )
      return null
    }),
  )
  if (renderCatalog) renderShop()
  setupReserve()
}

// Distance travelled through each sticky section drives the scene, in both directions.
const rc = (v: number) => Math.max(0, Math.min(1, v))
const rEase = (v: number) => (1 - Math.cos(Math.PI * rc(v))) / 2
const palette = [
  [6, 40, 31],
  [98, 50, 13],
  [136, 46, 11],
  [56, 15, 23],
]
let rFrame = 0,
  rMounted = false,
  rElements: {
    raw?: number
    time?: number
    display?: number
    settle?: number
    atRest?: boolean
    last?: number
    index?: number
    cards: NodeListOf<HTMLElement>
    jumps: NodeListOf<HTMLElement>
  } & Record<
    'landing' | 'still' | 'nav' | 'navline' | 'tour' | 'stage' | 'title' | 'foot' | 'gift',
    HTMLElement
  >,
  rSelected = 0
function toTaste(k: number) {
  shut()
  const r = rElements,
    top = scrollY + r.tour.getBoundingClientRect().top
  rSelected = Math.max(0, Math.min(k, lastChapter))
  const span = r.tour.offsetHeight - r.stage.offsetHeight
  window.scrollTo({
    top: top + (paused ? 0 : (span * (rSelected + 0.14)) / tourSpan),
    behavior: paused ? 'instant' : 'smooth',
  })
  requestReserve()
}
function requestReserve() {
  if (!document.hidden && !rFrame) rFrame = requestAnimationFrame(paintReserve)
}
function paintReserve(time: number) {
  rFrame = 0
  const r = rElements,
    y = scrollY
  const heroHeight = r.landing.offsetHeight
  const pos = r.tour.getBoundingClientRect(),
    h = r.stage.offsetHeight
  const total = document.documentElement.scrollHeight - innerHeight
  const gift = r.gift.getBoundingClientRect()
  const distance = rc(-pos.top / Math.max(1, pos.height - h))
  // Settle the artwork on the nearest item when the hand stops between chapters.
  // Never change the document scroll position during a wheel or touch gesture.
  const raw = paused || innerHeight <= 580 ? rSelected : Math.min(lastChapter, Math.max(0, distance * tourSpan - 0.14))
  if (r.raw !== raw) {
    r.raw = raw
    clearTimeout(r.settle)
    r.atRest = false
    if (!paused && raw > 0 && raw < lastChapter)
      r.settle = setTimeout(() => {
        r.atRest = true
        requestReserve()
      }, 135)
  }
  const goal = r.atRest ? Math.round(raw) : raw
  const dt = Math.min(60, time - (r.time ?? time - 16))
  r.time = time
  if (r.display == null || paused || raw === 0 || raw === lastChapter || Math.abs(goal - r.display) < 0.001)
    r.display = goal
  else {
    r.display += (goal - r.display) * (1 - Math.exp(-dt / (r.atRest ? 70 : 35)))
    requestReserve()
  }
  const track = r.display
  const idx = Math.round(track),
    progress = paused ? 0 : rc(y / heroHeight)
  r.nav.classList.toggle('pinned', y > 42)
  r.navline.style.transform = 'scaleX(' + rc(y / Math.max(1, total)) + ')'
  if (y < heroHeight * 1.4 || r.last !== 1) {
    r.last = progress
    r.landing.style.setProperty('--travel', String(progress))
    r.title.inert = progress > 0.48
    r.still.inert = progress > 0.55
    r.foot.inert = progress > 0.41
  }
  if ((pos.top < innerHeight * 1.1 && pos.bottom > -h * 0.1) || r.index == null || paused) {
    const enter = paused ? 1 : rEase((innerHeight - pos.top) / innerHeight)
    const exit = paused ? 0 : rc(1 - pos.bottom / h)
    const angle = paused ? 0 : distance * 205 + (enter - 1) * 100
    const left = Math.floor(track),
      right = Math.min(lastChapter, left + 1),
      blend = rEase((track - left - 0.12) / 0.76)
    const bg = palette[left].map((v, j) => Math.round(v + (palette[right][j] - v) * blend))
    r.stage.style.backgroundColor = 'rgb(' + bg.join(',') + ')'
    r.stage.style.setProperty('--orbit', String(angle + 'deg'))
    r.stage.style.setProperty('--arrive', String(enter))
    r.stage.style.setProperty('--leave', String(exit))
    for (let k = 0; k < reserveIds.length; k++) {
      const offset = k - track,
        abs = Math.abs(offset),
        on = k === idx
      const art = r.cards[k],
        pt = r.jumps[k]
      if (r.index !== idx) {
        art.inert = !on
        pt.setAttribute('aria-current', on ? 'step' : 'false')
      }
      pt.style.setProperty('--step', String(rc((track - k + 0.2) / 0.87)))
      art.style.visibility = abs < 0.82 ? 'visible' : 'hidden'
      if (abs >= 0.82) continue
      const d = Math.sign(offset) * rEase((abs - 0.04) / 0.92)
      const opacity = 1 - rEase((abs - 0.22) / 0.57)
      art.style.setProperty('--swing', String(d))
      art.style.setProperty('--artOpacity', String(opacity))
      art.style.setProperty(
        '--copyOpacity',
        String(on ? 0.43 + 0.57 * (1 - rEase((abs - 0.31) / 0.21)) : 0),
      )
    }
    r.index = idx
  }
  if (gift.top < innerHeight + 120 && gift.bottom > -120)
    r.gift.style.setProperty(
      '--gift',
      String(paused ? 0 : rc((innerHeight - gift.top) / (innerHeight + gift.height)) - 0.5),
    )
}
let visibleSections: IntersectionObserver | undefined
function setupReserve() {
  clearTimeout(rElements?.settle)
  visibleSections?.disconnect()
  document.body.classList.toggle('rquiet', paused)
  document.getElementById('firstPaint')?.remove()
  const theater = $('landing')
  rElements = {
    landing: theater,
    still: theater.querySelector<HTMLElement>('.rstill')!,
    nav: $('header'),
    navline: $('rProgress'),
    tour: $('tasting'),
    stage: $('tasteStage'),
    cards: document.querySelectorAll<HTMLElement>('.tchapter'),
    jumps: document.querySelectorAll<HTMLElement>('.tjump'),
    title: theater.querySelector<HTMLElement>('.rtitle')!,
    foot: theater.querySelector<HTMLElement>('.rfoot')!,
    gift: document.querySelector<HTMLElement>('.rgift')!,
  }
  theater.onpointermove = (e) => {
    if (paused || e.pointerType !== 'mouse') return
    theater.style.setProperty('--mx', String(e.clientX / innerWidth - 0.5))
    theater.style.setProperty('--my', String(e.clientY / innerHeight - 0.5))
  }
  theater.onpointerleave = () => {
    theater.style.setProperty('--mx', String(0))
    theater.style.setProperty('--my', String(0))
  }
  const stage = rElements.stage
  let origin: Touch | null
  stage.ontouchstart = (e) => {
    origin = e.touches.length === 1 ? e.touches[0] : null
  }
  stage.ontouchend = (e) => {
    if (!origin || e.touches.length || e.changedTouches.length !== 1) return
    const x = e.changedTouches[0].clientX - origin.clientX,
      y = e.changedTouches[0].clientY - origin.clientY
    if (Math.abs(x) > 54 && Math.abs(x) > Math.abs(y) * 1.7)
      toTaste((rElements.index || 0) - Math.sign(x))
    origin = null
  }
  if ('IntersectionObserver' in window) {
    visibleSections = new IntersectionObserver(entries => {
      for (const entry of entries) entry.target.classList.toggle('resting', !entry.isIntersecting)
    })
    visibleSections.observe(theater)
    visibleSections.observe(rElements.tour)
  }
  if (!rMounted) {
    const visibility = () => {
      document.body.classList.toggle('resting', document.hidden)
      if (document.hidden) {
        cancelAnimationFrame(rFrame)
        rFrame = 0
        clearTimeout(rElements.settle)
      } else requestReserve()
    }
    document.addEventListener('visibilitychange', visibility)
    visibility()
    rMounted = true
    window.addEventListener('scroll', requestReserve, { passive: true })
    window.addEventListener('resize', requestReserve)
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
      rSelected = rElements.index || 0
      storefrontAppState.paused = !site.motion || get('quiet', false) || e.matches
      document.body.classList.toggle('rquiet', paused)
      requestReserve()
    })
  }
  requestReserve()
}

export {
  arrowArt,
  toTaste,
  reserveHeader,
  reserveMenu,
  reserveHero,
  reserveStore,
  reserveLabel,
  reserveIds,
  tourCustom,
  reserveName,
  exploreLabel,
  rLine,
  reserveKicker,
  reserveJourney,
  tasteTitles,
  tastingNotes,
  tasteCard,
  rc,
  rEase,
  palette,
  rMounted,
  rElements,
  rSelected,
  requestReserve,
  paintReserve,
  setupReserve,
}
