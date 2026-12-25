import { isAdminPath } from '../../shared/routes'
import { brandName, currentLogo, displayName, logo, shopImage } from '../../shared/brand'
import { BK } from '../catalog/storeData'
import { ClubData } from '../explore/club-data'
import { guideSettings } from '../buying-guides/model'
import { Sales, type SaleEvent } from '../promotions/sales'
// Shared, declarative content. Uploaded files and built-in media are the only image sources.
export const defaultPageTitle = 'BIMKETHA · Ceylon Reserve'
export const defaultDescription = 'Explore the flavours of Sri Lanka, from tea and spices to honey, mango and coffee.'
export const SiteModel = (() => {
  const live: { revision: number; content?: Record<string, unknown>; serverTime: number } = JSON.parse(
    document.getElementById('published')?.textContent || '{"revision":0,"content":{}}',
  )
  const q = new URLSearchParams(location.search)
  const preview = BK.isolated
  const blank = () => ['', '', '']
  const demo = () => ({
    id: 'welcome',
    on: true,
    version: 1,
    kind: 'percent',
    amount: 10,
    min: 0,
    delay: 3,
    frequency: 'once',
    trigger: 'timer',
    start: '',
    end: '',
    action: 'catalog',
    img: 'media/hamper.webp',
    label: ['Island welcome', 'ආයුබෝවන්', 'நல்வரவு'],
    title: [
      '10% off your favourites',
      'ඔබේ ප්‍රියතම දේට 10% වට්ටමක්',
      'உங்கள் விருப்பங்களுக்கு 10% தள்ளுபடி',
    ],
    body: [
      'Choose tea, spices or something sweet. Your discount also applies to the products in a custom gift.',
      'තේ, කුළුබඩු හෝ පැණි රස යමක් තෝරන්න. ඔබ හදන තෑග්ගේ නිෂ්පාදනවලටත් වට්ටම ලැබෙනවා.',
      'தேநீர், மசாலா அல்லது இனிப்பைத் தேர்ந்தெடுக்கவும். நீங்கள் உருவாக்கும் பரிசில் உள்ள பொருட்களுக்கும் இந்தச் சலுகை பொருந்தும்.',
    ],
    cta: ['Apply & shop', 'වට්ටම ලබා ගන්න', 'தள்ளுபடியைப் பெறுக'],
  })
  const base = () => ({
    club: ClubData.defaults(),
    brand: brandName,
    logo,
    pageTitle: defaultPageTitle,
    description: defaultDescription,
    locale: 0,
    theme: 'auto',
    gold: '#ffdf9c',
    ink: '#14392c',
    paper: '#fcf8ef',
    night: '#0b1e21',
    font: 'Reserve',
    corners: 40,
    columns: 4,
    motion: true,
    audio: true,
    plants: true,
    trio: true,
    story: true,
    gifts: true,
    showSearch: true,
    showAccount: true,
    showLang: true,
    showTheme: true,
    eyebrow: ['From the heart of Sri Lanka', 'ශ්‍රී ලංකාවේ හදවතින්', 'இலங்கையின் இதயத்திலிருந்து'],
    title: ['Flavours of', 'ලක්දිව', 'இலங்கையின்'],
    accent: ['Ceylon', 'රස අසිරිය', 'சுவைகள்'],
    shopText: ['Shop the collection', 'එකතුව බලන්න', 'தொகுப்பைக் காண்க'],
    heroAction: 'catalog',
    landscape: 'media/valley.webp',
    moon: 'media/moon.webp',
    art: 'media/reserve.webp',
    showArt: true,
    catalogTitle: blank(),
    catalogTag: blank(),
    giftTitle: blank(),
    giftBody: blank(),
    tourTitle: blank(),
    storyPages: [blank(), blank(), blank()],
    shopLabel: blank(),
    storyLabel: blank(),
    giftLabel: blank(),
    extraLabel: blank(),
    extraAction: 'offers',
    showPartners: true,
    showOutlets: true,
    scene0: 'media/scene0.webp',
    scene1: 'media/scene1.webp',
    scene2: 'media/scene2.webp',
    banner: blank(),
    bannerAction: 'offers',
    footer: blank(),
    email: '',
    phone: '',
    social: '',
    packPhoto: 'media/giftpack.webp',
    basketPhoto: 'media/hamper.webp',
    giftpack: 350,
    hamper: 750,
    delivery: 350,
    sections: [
      { id: 'catalog', on: true },
      { id: 'tour', on: true },
      { id: 'gifts', on: true },
    ] as {
      id: string
      on: boolean
      title?: string[]
      body?: string[]
      img?: string
      action?: string
      cta?: string[]
      flip?: boolean
    }[],
    tour: [0, 6, 7, 10],
    products: structuredClone(BK.items.slice(0, 12)),
    categories: structuredClone(BK.categories.slice(0, 10)),
    categoryEnabled: BK.categories.slice(0, 10).map(() => true),
    guides: BK.categories.slice(0, 10).map((_, i) => guideSettings(i)),
    order: [0, 6, 7, 1, 2, 8, 9, 10, 11, 3, 4, 5],
    flashSales: [] as SaleEvent[],
    campaigns: [demo()],
    popup: true,
    offersLabel: ['Offers', 'දීමනා', 'சலுகைகள்'],
  })
  function photo(src: unknown, fallback = 'media/1.jpeg') {
    if (typeof src === 'string' && src.startsWith('/bk-image/'))
      return window.BimLocal.media(src.slice(10)) || shopImage(fallback)
    if (typeof src === 'string' && src.startsWith('blob:')) return src
    return typeof src === 'string' &&
      /^(media\/[\w.-]+\.(?:jpeg|jpg|png|webp)|\/bk-image\/[a-f0-9-]{36})$/.test(src)
      ? shopImage(src)
      : shopImage(fallback)
  }
  function defaults(raw: Partial<ReturnType<typeof base>> & { layout?: unknown; layouts?: unknown } = {}) {
    // Historic releases and browser drafts can carry retired theme selectors.
    const { layout, layouts, ...content } = raw
    return {
      ...base(),
      ...content,
      categoryEnabled: (raw.categories || BK.categories.slice(0, 10)).map((_, i) => raw.categoryEnabled?.[i] !== false),
      guides: (raw.categories || BK.categories.slice(0, 10)).map((_, i) => guideSettings(i, raw.guides?.[i])),
      brand: displayName(content.brand),
      logo: currentLogo(content.logo),
      ...(content.pageTitle === 'BIM KETHA · Ceylon Reserve' && { pageTitle: 'BIMKETHA · Ceylon Reserve' }),
      flashSales: raw.flashSales ?? (!live.revision && !raw.products ? [Sales.demo()] : []),
      club: ClubData.merge(raw.club),
    }
  }
  let data = live.content
  if (preview)
    try {
      data = JSON.parse(sessionStorage.getItem('bimketha.browser.studioPreview') ?? 'null') || data
    } catch {}
  const cfg = defaults(data)
  const studio = isAdminPath(location.pathname) && q.has('studio')
  const localProducts = BK.items.length - 12,
    localCats = BK.categories.length - 10
  const idx = (i: number) => (i >= 12 ? i + localProducts : i)
  const cat = (i: number) => (i >= 10 ? i + localCats : i)
  // Keep IDs stable for orders and inventory. Availability only changes the customer view.
  const pausedCategories = new Set(cfg.categoryEnabled.flatMap((on, i) => on ? [] : [cat(i)]))
  const categoryOn = (i: number) => !pausedCategories.has(i)
  const customer = !isAdminPath(location.pathname)
  if (customer) {
    cfg.products = cfg.products.map(p => cfg.categoryEnabled[p.cat] === false ? { ...p, hidden: true } : p)
  }
  if (!studio) {
    cfg.categories.forEach((c, i) => (BK.categories[cat(i)] = c))
    cfg.products.forEach((p, i) => {
      BK.items[idx(i)] = { ...p, cat: cat(p.cat), img: photo(p.img, logo) }
    })
  }
  if (customer && pausedCategories.size) {
    BK.items.forEach((p, i) => { if (!categoryOn(p.cat)) BK.items[i] = { ...p, hidden: true } })
  }
  return { live, blank, demo, base, photo, defaults, cfg, preview, studio, idx, cat, categoryOn }
})()
export const site = SiteModel.cfg
window.BimContent = site
