import type { Product } from './types'
import type { Account, Device } from '../account/profiles'
import type { Order } from '../orders/fulfillment'
export type MemberSession = {
  until: number
  scope?: string
  admin?: boolean
  legacy?: boolean
  displayName?: string
  known?: boolean
  storeRevision?: number
  storeTime?: number
  method?: string
}
type Published = {
  member: MemberSession
  preview: boolean
  data: Account['data']
  queue?: Record<string, unknown[]>
  providers: Record<string, boolean>
}
interface CustomerData {
  applications: import('../orders/fulfillment').Application[]
  dailyPrize: import('../storefront/model').Prize | null
  myDesign: Partial<import('../storefront/model').GiftDraft> | null
  giftDraft: Partial<import('../storefront/model').GiftDraft> | null
  bag: Record<string, number>
  orders: Order[]
  likes: number[]
  categories: string[][]
  items: Product[]
  addresses: string[]
  cookbook: number[]
}
type Fields = Record<string, unknown>
function syncFailure(reason: unknown) {
  const e = reason as { status?: number; reason?: string; message?: string }
  window.dispatchEvent(new CustomEvent('store-failure', { detail: e }))
  return e
}
export const BK = (() => {
  const published: Published = JSON.parse(document.getElementById('published')?.textContent || '{}')
  const member = published.member || { until: 0 }
  // A studio frame must never borrow the active shop's identity or local records.
  let isolated = false
  if (published.preview && window.top !== window)
    try {
      isolated = window.parent.location.pathname === '/admin.html' && window.frameElement?.id === 'custView'
    } catch {}
  const memory = new Map<string, string>(),
    store: Pick<Storage, 'getItem' | 'setItem'> = isolated
      ? { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) }
      : { getItem: (k) => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) }
  const personal = new Set([
    'likes',
    'giftDraft',
    'myDesign',
    'orders',
    'applications',
    'addresses',
    'cookbook',
    'dailyPrize',
    'appliedCampaign',
  ])
  function storageKey(key: string) {
    if (!personal.has(key) || isolated) return 'bimketha.browser.' + key
    return member.scope && (member.admin || member.until > Date.now())
      ? 'bimketha.browser.' + member.scope + '.' + key
      : null
  }
  function useMember(fresh: MemberSession) {
    Object.assign(member, fresh)
    if (isolated) return
    // Only the existing site editor can adopt this browser's earlier owner-only demo data.
    try {
      localStorage.removeItem('bimketha.browser.user')
      if (member.legacy && member.scope)
        for (const k of personal) {
          const old = 'bimketha.browser.' + k,
            dest = storageKey(k),
            v = localStorage.getItem(old)
          if (dest && v != null && localStorage.getItem(dest) == null) {
            localStorage.setItem(dest, v)
            if (localStorage.getItem(dest) === v) localStorage.removeItem(old)
          }
        }
    } catch {}
  }
  useMember(member)
  let remote = published.data || {},
    admin = published.queue || {},
    writing = Promise.resolve(true),
    pending = 0
  const syncing = () => !isolated && !!member.scope && member.until > Date.now()
  const keys = new Set([...personal, 'bag'])
  function get<K extends keyof CustomerData>(key: K, fallback: CustomerData[K]): CustomerData[K]
  function get<T>(key: string, fallback: T): T
  function get(key: string, fallback: unknown): unknown {
    try {
      if (!isolated && member.admin && ['orders', 'applications', 'people'].includes(key))
        return structuredClone(admin[key] || [])
      if (syncing() && keys.has(key)) return structuredClone(remote[key]?.value ?? fallback)
      if (!isolated && personal.has(key)) return fallback
      const name = storageKey(key)
      return name ? (JSON.parse(store.getItem(name) ?? 'null') ?? fallback) : fallback
    } catch {
      return fallback
    }
  }
  function api(path: 'data'): Promise<Account['data']>
  function api(path: 'data', data: Fields): Promise<{ revision: number }>
  function api(path: 'profile'): Promise<Account & { left: number; devices: Device[] }>
  function api(path: 'setup', data: Fields): Promise<{ manual: string; uri: string }>
  function api(path: string, data?: Fields): Promise<{ codes?: string[] }>
  async function api(path: string, data?: Fields): Promise<unknown> {
    return window.BimLocal.shop(path, data, member.scope)
  }
  function write(key: string, v: unknown, importEarlier = false) {
    if (!syncing() || !keys.has(key)) return Promise.resolve(false)
    const entry = (remote[key] ??= { revision: 0, value: null })
    const data = structuredClone(v)
    entry.value = data
    pending++
    writing = writing.then(async () => {
      try {
        const r = await api('data', { kind: key, value: data, revision: entry.revision, importEarlier })
        entry.revision = r.revision
        if (key === 'orders') entry.value = data
        try {
          localStorage.setItem('bimketha.browser.records', crypto.randomUUID())
        } catch {}
        return true
      } catch (e) {
        if (syncFailure(e)?.status === 401) return false
        try {
          remote[key] = (await api('data'))[key]
        } catch {
          delete remote[key]
        }
        return false
      } finally {
        pending--
      }
    })
    return writing
  }
  function set(key: string, v: unknown) {
    if (syncing() && keys.has(key)) {
      write(key, v)
      return true
    }
    if (!isolated && personal.has(key)) return false
    try {
      const name = storageKey(key)
      if (!name) return false
      store.setItem(name, JSON.stringify(v))
      return true
    } catch {
      return false
    }
  }
  function legacyKeys() {
    if (!syncing() || !member.legacy) return []
    try {
      return [...personal].filter(
        (k) =>
          !remote[k] &&
          localStorage.getItem(storageKey(k)!) != null &&
          localStorage.getItem(storageKey(k)!) !== 'null',
      )
    } catch {
      return []
    }
  }
  async function importOld() {
    for (const k of legacyKeys()) {
      const v = localStorage.getItem(storageKey(k)!)
      if (!(await write(k, JSON.parse(v!), true))) return false
      if (localStorage.getItem(storageKey(k)!) === v) localStorage.removeItem(storageKey(k)!)
    }
    return true
  }
  async function hydrate(fresh: MemberSession) {
    const db = await api('data')
    const guest = get('bag', {})
    remote = db
    useMember(fresh)
    if (Object.keys(guest).length) {
      const merged = { ...get('bag', {}) }
      for (const [k, q] of Object.entries(guest)) merged[k] = (merged[k] || 0) + q
      if (await write('bag', merged))
        try {
          localStorage.removeItem('bimketha.browser.bag')
        } catch {}
    }
  }
  async function refresh() {
    if (syncing() && !pending) {
      const fresh = await api('data')
      if (!pending && syncing())
        for (const k of Object.keys(fresh)) {
          if (!remote[k] || fresh[k].revision > remote[k].revision) remote[k] = fresh[k]
        }
    }
  }
  const categories = [
    ['Tea', 'තේ', 'தேயிலை'],
    ['Black pepper', 'ගම්මිරිස්', 'மிளகு'],
    ['Cinnamon', 'කුරුඳු', 'இலவங்கப்பட்டை'],
    ['Honey', 'මී පැණි', 'தேன்'],
    ['Dried fruit', 'වියළි පලතුරු', 'உலர் பழங்கள்'],
    ['Coconut', 'පොල් නිෂ්පාදන', 'தேங்காய்'],
    ['Nuts', 'කජු හා ඇට වර්ග', 'கொட்டை வகைகள்'],
    ['Coffee', 'කෝපි', 'காப்பி'],
    ['Spices', 'කුළුබඩු', 'மசாலாப் பொருட்கள்'],
    ['Gifts', 'තෑගි', 'பரிசுகள்'],
    ...get('categories', []),
  ]
  const items: Product[] = (
    [
      [
        0,
        1250,
        '100 g',
        ['Ceylon Black Tea', 'ලංකා කළු තේ', 'இலங்கைக் கறுப்புத் தேயிலை'],
        [
          'A full-bodied cup with a deep amber colour. Enjoy it plain or with a little milk.',
          'තද රන්වන් පැහැයෙන් යුතු රසවත් තේ කෝප්පයක්. කිරි සමඟ හෝ කහට ලෙස රස විඳින්න.',
          'ஆழ்ந்த பொன்னிறமும் செறிந்த சுவையும் கொண்ட தேநீர். தனியாகவோ பாலுடனோ சுவையுங்கள்.',
        ],
      ],
      [
        1,
        750,
        '100 g',
        ['Whole Black Pepper', 'ගම්මිරිස් ඇට', 'கருப்பு மிளகு'],
        [
          'Crush just before serving for a lively, peppery finish.',
          'සුවඳ සහ සැර රස රැකගන්න පිළිගැන්වීමට පෙර අඹරාගන්න.',
          'பரிமாறும் முன் இடித்துச் சேர்த்தால் மணமும் காரமும் கூடும்.',
        ],
      ],
      [
        2,
        890,
        '50 g',
        ['Cinnamon Quills', 'කුරුඳු කූරු', 'இலவங்கப்பட்டைக் குச்சிகள்'],
        [
          'Add a warm, sweet aroma to curries, tea and desserts.',
          'ව්‍යංජන, තේ සහ අතුරුපසට මිහිරි කුරුඳු සුවඳක් එක් කරන්න.',
          'கறி, தேநீர், இனிப்புகளுக்கு இனிய மணம் சேர்க்கும்.',
        ],
      ],
      [
        0,
        1350,
        '100 g',
        ['Ceylon Green Tea', 'ලංකා හරිත තේ', 'இலங்கைப் பச்சைத் தேயிலை'],
        [
          'Light and delicate for a quiet afternoon cup.',
          'සවස් යාමයට ගැළපෙන සැහැල්ලු තේ රසක්.',
          'மாலை நேரத்திற்கு ஏற்ற மென்மையான தேநீர்.',
        ],
      ],
      [
        2,
        650,
        '50 g',
        ['Cinnamon Powder', 'කුරුඳු කුඩු', 'இலவங்கப்பட்டைத் தூள்'],
        [
          'A fine dusting for coffee, porridge and baking.',
          'කෝපි, කැඳ හා බේකරි රසකැවිලි සඳහා.',
          'காப்பி, கஞ்சி, பலகாரங்களில் தூவிச் சுவைக்கலாம்.',
        ],
      ],
      [
        9,
        3200,
        '3 × 50 g',
        ['Heritage Gift Box', 'උරුම තෑගි පෙට්ටිය', 'பாரம்பரியப் பரிசுப் பெட்டி'],
        [
          'Three small tins in a ribboned presentation box.',
          'කුඩා ටින් තුනක් අඩංගු තෑගි පෙට්ටියකි.',
          'மூன்று சிறு டப்பாக்கள் கொண்ட பரிசுப் பெட்டி.',
        ],
      ],
      [
        3,
        1650,
        '250 g',
        ['Golden Honey', 'රන්වන් මී පැණි', 'பொன்னிறத் தேன்'],
        [
          'Drizzle over toast, fruit or warm pancakes.',
          'පාන්, පලතුරු සහ පෑන්කේක් සමඟ රස විඳින්න.',
          'ரொட்டி, பழங்கள் அல்லது தோசையுடன் சுவையுங்கள்.',
        ],
      ],
      [
        4,
        980,
        '100 g',
        ['Dried Mango', 'වියළි අඹ', 'உலர்ந்த மாம்பழம்'],
        [
          'Sweet, tangy slices for a snack on the go.',
          'ගමනට රැගෙන යන්න රසවත් අඹ පෙති.',
          'பயணத்திற்கு ஏற்ற புளிப்பும் இனிப்பும் நிறைந்த மாம்பழத் துண்டுகள்.',
        ],
      ],
      [
        5,
        1300,
        '250 ml',
        ['Coconut Oil', 'පොල් තෙල්', 'தேங்காய் எண்ணெய்'],
        [
          'A fragrant pantry staple for everyday cooking.',
          'දිනපතා ආහාර පිසීමට සුවඳවත් පොල් තෙල්.',
          'அன்றாடச் சமையலுக்கு மணமுள்ள தேங்காய் எண்ணெய்.',
        ],
      ],
      [
        6,
        1490,
        '150 g',
        ['Roasted Cashews', 'බැදපු කජු', 'வறுத்த முந்திரி'],
        [
          'Crunchy roasted kernels. Contains cashew nuts.',
          'හැපෙනසුලු රසයෙන් යුතු බැදපු කජු. කජු අඩංගුයි.',
          'மொறுமொறுப்பான வறுத்த முந்திரி. முந்திரிப் பருப்பு உள்ளது.',
        ],
      ],
      [
        7,
        1850,
        '200 g',
        ['Ceylon Coffee', 'ලංකා කෝපි', 'இலங்கைக் காப்பி'],
        [
          'A fragrant morning brew with a rich finish.',
          'උදෑසනට සුවඳවත් කෝපි කෝප්පයක්.',
          'காலைக்கேற்ற மணமும் செறிவும் கொண்ட காப்பி.',
        ],
      ],
      [
        8,
        520,
        '100 g',
        ['Ground Turmeric', 'කහ කුඩු', 'மஞ்சள் தூள்'],
        [
          'A pinch brings a warm golden hue to rice and curries.',
          'බත් සහ ව්‍යංජන රන්වන් පැහැ කරවන කහ කුඩු.',
          'சோற்றுக்கும் கறிக்கும் பொன்னிறம் சேர்க்கும் மஞ்சள்.',
        ],
      ],
    ] as [number, number, string, string[], string[]][]
  )
    .map(([cat, price, size, name, desc], i) => ({
      cat,
      price,
      size,
      name,
      desc,
      img: 'media/' + (i + 2) + '.jpeg',
    }))
    .concat(get('items', []))
  return {
    get,
    set,
    write,
    api,
    hydrate,
    refresh,
    importOld,
    legacyKeys,
    wait: () => writing,
    providers: published.providers || {},
    member,
    useMember,
    isolated,
    storageKey,
    items,
    categories,
    escape: (v: unknown) =>
      String(v).replace(
        /[&<>"']/g,
        (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x]!,
      ),
  }
})()
