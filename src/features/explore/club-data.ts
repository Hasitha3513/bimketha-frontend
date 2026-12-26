import { SeasonCalendar } from '../seasons/season-calendar'
import type { RecipeEntry } from '../recipes/recipe-book'
export const ClubData = (() => {
  const labels = {
    assistant: ['Shopping assistant', 'සාප්පු සහායක', 'வாங்க உதவி'],
    designer: ['Design a gift', 'තෑග්ගක් හදන්න', 'பரிசை வடிவமைக்க'],
    play: ['Daily rewards', 'දවසේ තෑගි', 'தினசரி பரிசுகள்'],
    passport: ['Product passport', 'නිෂ්පාදන තොරතුරු', 'பொருள் விவரம்'],
    kitchen: ['Recipe book', 'වට්ටෝරු පොත', 'சமையல் குறிப்புகள்'],
    plans: ['Subscriptions', 'නැවත ඇණවුම්', 'சந்தாக்கள்'],
    delivery: ['Track delivery', 'බෙදාහැරීම බලන්න', 'விநியோக நிலை'],
    community: ['Community', 'අපේ හවුල', 'சமூகம்'],
    seasons: ['Seasonal themes', 'උත්සව තේමා', 'பருவத் தோற்றங்கள்'],
    mobile: ['Mobile app', 'ජංගම යෙදුම', 'கைபேசி செயலி'],
  }
  const themes: Record<string, string[]> = {
    classic: ['Ceylon garden', 'ලක් උයන', 'இலங்கைத் தோட்டம்'],
    festive: ['Christmas', 'නත්තල', 'கிறிஸ்துமஸ்'],
    newyear: ['Avurudu', 'අවුරුදු', 'புத்தாண்டு'],
    lantern: ['Vesak', 'වෙසක්', 'வெசாக்'],
    light: ['Deepavali', 'දීපාවලි', 'தீபாவளி'],
    rose: ['Valentine’s Day', 'ආදරවන්තයන්ගේ දිනය', 'காதலர் தினம்'],
    rain: ['Monsoon', 'වැසි සමය', 'மழைக்காலம்'],
    midnight: ['Midnight', 'මැදියම', 'நள்ளிரவு'],
  }
  const blank = () => ['', '', '']
  const lot = (i: number) => ({
    code: 'BK-SAMPLE-' + String(i + 1).padStart(3, '0'),
    origin: ['Sri Lanka · Sample', 'ශ්‍රී ලංකාව · ආදර්ශය', 'இலங்கை · மாதிரி'],
    packed: '',
    expiry: '',
    storage: blank(),
    note: blank(),
    ingredients: blank(),
    status: 'sample',
  })
  const recipes = (): RecipeEntry[] => [
    {
      name: ['Cinnamon milk tea', 'කුරුඳු කිරි තේ', 'பட்டை பால் தேநீர்'],
      time: 8,
      serves: 2,
      items: [0, 2, 6],
      img: '',
      art: 0,
      on: true,
      pantry: [
        'Black tea · 2 tsp|Cinnamon · 1 quill|Honey · 1 tsp|Water · 250 ml|Milk · 200 ml',
        'කළු තේ තේ හැඳි 2|කුරුඳු කැබලි 1|මී පැණි තේ හැඳි 1|වතුර මිලි 250|කිරි මිලි 200',
        'தேயிலை 2 தேக்கரண்டி|பட்டை 1|தேன் 1 தேக்கரண்டி|நீர் 250 மி.லி.|பால் 200 மி.லி.',
      ],
      method: [
        'Simmer cinnamon in water for 3 minutes.|Remove from heat and steep the tea for 3 minutes.|Strain, stir in warm milk and finish with honey.',
        'වතුරට කුරුඳු දමා විනාඩි 3ක් උතුරවන්න.|ලිපෙන් ඉවතට ගෙන තේ දමා විනාඩි 3ක් තබන්න.|පෙරා උණු කිරි සහ මී පැණි මිශ්‍ර කරන්න.',
        'நீரில் பட்டையை 3 நிமிடம் கொதிக்க விடவும்.|அடுப்பிலிருந்து இறக்கித் தேயிலையை 3 நிமிடம் ஊற வைக்கவும்.|வடிகட்டி சூடான பால் மற்றும் தேன் சேர்க்கவும்.',
      ],
    },
    {
      name: ['Mango & honey iced tea', 'අඹ සහ මී පැණි අයිස් තේ', 'மாம்பழத் தேன் ஐஸ் டீ'],
      time: 12,
      serves: 2,
      items: [3, 7, 6],
      img: '',
      art: 1,
      on: true,
      pantry: [
        'Green tea · 2 tsp|Dried mango · 40 g|Honey · 2 tsp|Water · 400 ml|Ice & mint',
        'හරිත තේ තේ හැඳි 2|වියළි අඹ ග්‍රෑම් 40|මී පැණි තේ හැඳි 2|වතුර මිලි 400|අයිස් සහ මින්චි',
        'பச்சைத் தேயிலை 2 தேக்கரண்டி|உலர் மாம்பழம் 40 கிராம்|தேன் 2 தேக்கரண்டி|நீர் 400 மி.லி.|ஐஸ் மற்றும் புதினா',
      ],
      method: [
        'Soak diced mango in a little warm water.|Steep green tea for 2 minutes, strain and stir in honey.|Divide the mango between two glasses. Add ice, tea and mint.',
        'අඹ කුඩා කැබලිවලට කපා උණු වතුරේ පොඟවන්න.|හරිත තේ විනාඩි 2ක් තබා පෙරා මී පැණි එක් කරන්න.|වීදුරු දෙකට අඹ, අයිස්, තේ සහ මින්චි දමන්න.',
        'மாம்பழத் துண்டுகளை வெந்நீரில் ஊற வைக்கவும்.|தேயிலையை 2 நிமிடம் ஊற வைத்து வடிகட்டித் தேன் சேர்க்கவும்.|இரு கண்ணாடிக் கோப்பைகளில் மாம்பழம், ஐஸ், தேநீர், புதினா சேர்க்கவும்.',
      ],
    },
    {
      name: ['Coconut & cashew pudding', 'පොල් කිරි කජු පුඩිම', 'தேங்காய் முந்திரிப் பாயசம்'],
      time: 18,
      serves: 2,
      items: [9, 4, 6],
      img: '',
      art: 2,
      on: true,
      pantry: [
        'Cooked rice · 1 cup|Coconut milk · 300 ml|Roasted cashews · 30 g|Cinnamon · ½ tsp|Honey · 1 tbsp',
        'පිසූ බත් කෝප්ප 1|පොල් කිරි මිලි 300|බැදපු කජු ග්‍රෑම් 30|කුරුඳු කුඩු තේ හැඳි භාගයක්|මී පැණි මේස හැඳි 1',
        'சோறு 1 கோப்பை|தேங்காய்ப் பால் 300 மி.லி.|வறுத்த முந்திரி 30 கிராம்|பட்டைத் தூள் ½ தேக்கரண்டி|தேன் 1 மேசைக்கரண்டி',
      ],
      method: [
        'Combine cooked rice, coconut milk and cinnamon.|Simmer gently for 15 minutes, stirring until creamy.|Spoon into bowls and finish with cashews and honey.',
        'බත්, පොල් කිරි සහ කුරුඳු මිශ්‍ර කරන්න.|ඝන වන තුරු විනාඩි 15ක් අඩු ගින්දරේ හැඳි ගාන්න.|බඳුන්වලට දමා කජු සහ මී පැණි එක් කරන්න.',
        'சோறு, தேங்காய்ப் பால், பட்டைத் தூள் சேர்க்கவும்.|குறைந்த தீயில் 15 நிமிடம் கிளறவும்.|கிண்ணங்களில் ஊற்றி முந்திரி, தேன் சேர்க்கவும்.',
      ],
    },
  ]
  const defaults = () => ({
    ...(Object.fromEntries(Object.keys(labels).map((k) => [k, true])) as Record<
      keyof typeof labels,
      boolean
    >),
    deliveryNote: ['', '', ''],
    memberAssistant: true,
    assistantLauncher: true,
    assistantGreetings: true,
    memberCommunity: false,
    group: true,
    analytics: true,
    auto: true,
    voice: true,
    media: true,
    share: true,
    scan: true,
    previewMotion: true,
    intro: blank(),
    limit: 5000,
    featured: 0,
    accent: '#e9c988',
    ribbon: 0,
    goal: 5000,
    prize: 15,
    min: 0,
    game: 'both',
    bulk: 0,
    bulkQty: 4,
    lots: Array.from({ length: 12 }, (_, i) => lot(i)),
    recipes: recipes(),
    days: 30,
    slot1: '09:00 – 12:00',
    slot2: '13:00 – 17:00',
    slot3: '17:00 – 20:00',
    pickup: true,
    sameday: false,
    zone: ['Colombo', 'කොළඹ', 'கொழும்பு'],
    shipping: 350,
    poll: [
      ['Ginger tea', 'ඉඟුරු තේ', 'இஞ்சித் தேநீர்'],
      ['Chilli cashews', 'මිරිස් කජු', 'மிளகாய் முந்திரி'],
      ['Pineapple chips', 'අන්නාසි පෙති', 'அன்னாசி சிப்ஸ்'],
    ],
    calendarVersion: 2,
    theme: 'auto',
    calendar: SeasonCalendar.defaults(),
    alt: blank(),
    test: false,
    offline: true,
    showcase: true,
    modules: ['designer', 'kitchen', 'plans'],
    motion: 1,
    free: true,
  })
  function merge(data?: Partial<ReturnType<typeof defaults>>) {
    const club = { ...defaults(), ...data, theme: 'auto' }
    if (data && data.calendarVersion !== 2) club.calendar = SeasonCalendar.upgrade(data.calendar)
    if (!Array.isArray(club.calendar)) club.calendar = SeasonCalendar.defaults()
    club.calendarVersion = 2
    return club
  }
  return { labels, themes, lot, defaults, merge, blank }
})()
