import { logo } from '../../shared/brand'
import { credits } from './credits'
import { grades } from './tea'
import { relevantProducts, words, type Copy, type GuideSettings, type Topic } from './model'
import type { Product } from '../catalog/types'

type Reference = {
  file: string
  name: Copy
  desc: Copy
  fullName?: string
}
const ref = (id: string, name: Copy, desc: Copy, fullName?: string): Reference =>
  ({ file: id + '.webp', name, desc, fullName })

export const references: Record<Topic, Reference[]> = {
  tea: [
    ...grades.map(g => ref('tea-' + g.code.toLowerCase(), [g.code, g.code, g.code], g.text, g.name)),
    ref('tea-green', ['Green tea', 'හරිත තේ', 'பச்சைத் தேயிலை'], [
      'This green tea has long, curled leaves. Other green teas can be rolled into small pellets.',
      'මේ හරිත තේ සාම්පලයේ දිගට ඇඹරුණු දලු බලන්න. සමහර හරිත තේ කුඩා ගුලි වගේ රෝල් කරනවා.',
      'இந்தப் பச்சைத் தேயிலையில் நீண்ட சுருண்ட இலைகளைப் பாருங்கள். சில வகைகள் சிறு உருண்டைகளாகவும் இருக்கும்.',
    ], 'Iddalgashinna OP1 Special'),
  ],
  pepper: [
    ref('pepper-whole', ['Whole pepper', 'ගම්මිරිස් ඇට', 'முழு மிளகு'], [
      'Look for the wrinkled skin on each berry. Grind just before serving for a coarse finish.',
      'ඇටයේ රැලි සහිත පිට පොත්ත බලන්න. කෑමට උඩින් ඉහින්න කලින් රළුවට කොටාගන්න.',
      'ஒவ்வொரு மிளகிலும் சுருங்கிய தோல் தெரியும். பரிமாறும் முன் கரகரப்பாக இடித்துத் தூவலாம்.',
    ]),
    ref('pepper-ground', ['Ground pepper', 'ගම්මිරිස් කුඩු', 'மிளகுத் தூள்'], [
      'Small dark and pale flecks mix evenly into a marinade. Check the ingredients for added spices.',
      'සිහින් කළු සහ ළා පාට කැබලි පදම් කරන මිශ්‍රණයක හොඳින් පැතිරෙනවා. වෙනත් කුළුබඩු දාලාද කියලා ලේබලයේ බලන්න.',
      'கருமையும் வெளிர் நிறமும் கலந்த சிறு துகள்கள் மசாலாவில் சமமாகக் கலக்கும். பிற மசாலா சேர்த்துள்ளார்களா எனப் பாருங்கள்.',
    ]),
  ],
  cinnamon: [
    ref('cinnamon-ceylon', ['Ceylon cinnamon', 'ලංකා කුරුඳු', 'இலங்கைப் பட்டை'], [
      'Look at the cut end. Several thin layers curl inside one another.',
      'කූරේ කැපුම් මුහුණත බලන්න. සිහින් පොතු ස්තර කිහිපයක් එකක් ඇතුළේ එකක් එතිලා තියෙනවා.',
      'வெட்டிய முனையில் பல மெல்லிய அடுக்குகள் ஒன்றினுள் ஒன்று சுருண்டிருப்பதைக் கவனியுங்கள்.',
    ]),
    ref('cinnamon-cassia', ['Cassia', 'කැසියා', 'காசியா'], [
      'Often a thick piece of bark with a more open curl. Confirm the species on the pack.',
      'බොහෝ විට ඝන පොත්තක් අතරින් හිඩැසක් ඇතිව එතිලා තියෙනවා. වර්ගය පැකට්ටුවෙන් තහවුරු කරගන්න.',
      'பொதுவாகத் தடித்த பட்டை இடைவெளியுடன் சுருண்டிருக்கும். வகையைப் பொதியில் உறுதிப்படுத்துங்கள்.',
    ]),
  ],
  honey: [
    ref('honey-liquid', ['Liquid honey', 'දියර මී පැණි', 'திரவத் தேன்'], [
      'Notice how it pours in a ribbon. Convenient for drizzling on curd.',
      'එක දිගට ගලා යන හැටි බලන්න. මුදවපු කිරි උඩට වත් කරන්න ලේසියි.',
      'தாரையாக ஊற்ற முடிவதைக் கவனியுங்கள். தயிரின் மீது ஊற்ற ஏற்றது.',
    ]),
    ref('honey-set', ['Crystallised honey', 'කැටි ගැසුණු මී පැණි', 'படிகமான தேன்'], [
      'Light grains are visible here. Honey can crystallise naturally. Texture alone cannot prove purity.',
      'ළා පාට කැටි බලන්න. මී පැණි ස්වභාවිකවම කැටි ගැහෙන්න පුළුවන්. ඒකෙන් විතරක් පිරිසිදු බව කියන්න බැහැ.',
      'வெளிர் நிறத் துகள்கள் தெரிகின்றன. தேன் இயற்கையாகப் படிகமாகலாம். தோற்றம் மட்டும் தூய்மையை நிரூபிக்காது.',
    ]),
  ],
  fruit: [
    ref('fruit-mango', ['Dried mango', 'වියළි අඹ', 'உலர் மாம்பழம்'], [
      'Wide slices with visible fibres. Try as a snack or cut small for a fruit mix.',
      'කෙඳි පෙනෙන පළල් පෙති. කෙටි ආහාරයක් විදිහට හෝ කුඩාවට කපා පලතුරු මිශ්‍රණයකට ගන්න.',
      'நார்கள் தெரியும் அகலமான துண்டுகள். சிற்றுண்டியாகவோ நறுக்கிப் பழக் கலவையிலோ சேர்க்கலாம்.',
    ]),
    ref('fruit-raisins', ['Raisins', 'මුද්දරප්පලම්', 'உலர் திராட்சை'], [
      'Small wrinkled fruits spread easily through a cake mix. Check the pack for added ingredients.',
      'කුඩා රැලි සහිත ගෙඩි කේක් මිශ්‍රණය පුරා බෙදාගන්න ලේසියි. අමතර අමුද්‍රව්‍ය ලේබලයේ බලන්න.',
      'சிறிய சுருங்கிய பழங்களைக் கேக் மாவில் எளிதில் கலக்கலாம். சேர்க்கைகளைப் பொதியில் பாருங்கள்.',
    ]),
  ],
  coconut: [
    ref('coconut-fresh', ['Fresh coconut', 'නැවුම් පොල්', 'புதிய தேங்காய்'], [
      'Thick white flesh inside the shell. Grate for sambol or squeeze for coconut milk.',
      'කටුව ඇතුළේ තියෙන ඝන සුදු මදය බලන්න. සම්බෝලයට ගාන්න හෝ කිරි මිරිකන්න.',
      'ஓட்டினுள் தடித்த வெள்ளைச் சதை உள்ளது. சம்பலுக்குத் துருவலாம் அல்லது பால் பிழியலாம்.',
    ]),
    ref('coconut-dried', ['Coconut flakes', 'වියළි පොල් පෙති', 'உலர் தேங்காய்ச் சீவல்'], [
      'Thin dried pieces for toppings. Check for added sugar. Oil processing cannot be identified by sight alone.',
      'කෑම සරසන්න ගන්න සිහින් වියළි පෙති. සීනි දාලාද බලන්න. පොල්තෙල් නිපදවූ ක්‍රමය පෙනුමෙන් විතරක් හඳුනාගන්න බැහැ.',
      'உணவின் மேல் தூவ மெல்லிய உலர்ந்த துண்டுகள். சர்க்கரை சேர்த்துள்ளார்களா எனப் பாருங்கள். எண்ணெயின் தயாரிப்பு முறையைப் பார்வையால் மட்டும் அறிய முடியாது.',
    ]),
  ],
  nuts: [
    ref('nuts-cashew', ['Cashews', 'කජු', 'முந்திரி'], [
      'Curved, rounded kernels. Choose whole for serving or pieces for curries.',
      'වක්‍ර හැඩයේ ඇට. කෑමට පිළිගන්වන්න සම්පූර්ණ ඇටත් ව්‍යංජනවලට කෑලිත් තෝරාගන්න.',
      'வளைந்த பருப்புகள். பரிமாற முழுதாகவும் கறிக்குத் துண்டுகளாகவும் தேர்ந்தெடுக்கலாம்.',
    ]),
    ref('nuts-almond', ['Almonds', 'ආමන්ඩ්', 'பாதாம்'], [
      'A tapered end and ridged brown skin. Check the actual allergen label for either choice.',
      'සිහින් අගක් සහ ඉරි සහිත දුඹුරු පොත්තක් තියෙනවා. වර්ග දෙකටම පැකට්ටුවේ අසාත්මිකතා පිළිබඳ තොරතුරු බලන්න.',
      'கூர்மையான முனையும் வரிகளுள்ள பழுப்பு நிறத் தோலும் தெரியும். இரண்டுக்கும் பொதியின் ஒவ்வாமைத் தகவலைப் பாருங்கள்.',
    ]),
  ],
  coffee: [
    ref('coffee-beans', ['Whole beans', 'කෝපි ඇට', 'காப்பிக் கொட்டைகள்'], [
      'Look for the central groove. Grind a small amount to suit your brewer.',
      'ඇටයේ මැද තියෙන කානුව බලන්න. කෝපි හදන උපකරණයට ගැළපෙන ප්‍රමාණයට ටික ටික අඹරන්න.',
      'நடுவிலுள்ள பள்ளத்தைக் கவனியுங்கள். உங்கள் கருவிக்கு ஏற்றவாறு சிறிது அரைக்கலாம்.',
    ]),
    ref('coffee-ground', ['Ground coffee', 'අඹරපු කෝපි', 'அரைத்த காப்பி'], [
      'Ready to brew. Check the grind size on the pack for your filter or press.',
      'අඹරලා තියෙන නිසා කෙළින්ම හදන්න පුළුවන්. ෆිල්ටරයට හෝ ප්‍රෙස් එකට ගැළපෙනවද කියලා ලේබලය බලන්න.',
      'அரைத்துப் பொதியிட்டது. உங்கள் வடிகட்டி அல்லது பிரெஸ்ஸுக்கு அரைப்பின் அளவு பொருந்துமா எனப் பாருங்கள்.',
    ]),
  ],
  spices: [
    ref('spices-turmeric', ['Ground turmeric', 'කහ කුඩු', 'மஞ்சள் தூள்'], [
      'A single spice. For plain turmeric, look for just turmeric on the ingredient list.',
      'තනි කුළුබඩුවක්. කහ විතරක් අවශ්‍ය නම් අමුද්‍රව්‍ය ලැයිස්තුවේ කහ පමණක් තියෙනවද බලන්න.',
      'ஒரே மசாலா. தனி மஞ்சள் வேண்டுமெனில் மூலப்பொருள் பட்டியலில் மஞ்சள் மட்டும் உள்ளதா பாருங்கள்.',
    ]),
    ref('spices-curry', ['Curry powder', 'තුනපහ කුඩු', 'கறித் தூள்'], [
      'A blend. Read the spice list and roasting description rather than judging heat by colour.',
      'කුළුබඩු මිශ්‍රණයක්. පාටෙන් සැර තීරණය කරන්න බැහැ. කුළුබඩු ලැයිස්තුව සහ බැදලාද කියලා බලන්න.',
      'மசாலாக் கலவை. நிறத்தை வைத்து காரத்தைக் கணிக்க முடியாது. மசாலாப் பட்டியலையும் வறுத்த விதத்தையும் பாருங்கள்.',
    ]),
  ],
  gifts: [
    ref('gifts-tea', ['Tea set', 'තේ කට්ටලය', 'தேநீர்த் தொகுப்பு'], [
      'A set to use again. Confirm the number of cups and whether tea is included.',
      'නැවත භාවිත කළ හැකි තෑග්ගක්. කෝප්ප ගණන සහ තේ පැකට් ඇතුළත්ද බලන්න.',
      'மீண்டும் பயன்படுத்தலாம். கோப்பைகளின் எண்ணிக்கையையும் தேயிலை உள்ளதா என்பதையும் சரிபாருங்கள்.',
    ]),
    ref('gifts-hamper', ['Fruit hamper', 'පලතුරු බඳුන', 'பழக் கூடை'], [
      'A selection to share. Check the exact contents and arrange delivery when the recipient is available.',
      'බෙදාගෙන කන්න පුළුවන් එකතුවක්. අඩංගු දේවල් සහ ලබන්නා සිටින දවසට බෙදාහැරීම තහවුරු කරගන්න.',
      'பகிர்ந்து உண்ணலாம். உள்ளடக்கத்தை உறுதிப்படுத்தி பெறுபவர் இருக்கும் நாளில் அனுப்புங்கள்.',
    ]),
  ],
  general: [],
}

export type Example = {
  src: string
  label: string
  tip: string
  subtitle?: string
  credit?: typeof credits[number]
  tray?: boolean
}

export function examplesFor(guide: GuideSettings, products: Product[], cat: number, lang: number,
  photo: (src: string) => string): Example[] {
  const say = words(lang)
  const examples: Example[] = references[guide.topic].map(({ file, name, desc, fullName }) => ({
    src: 'media/compare/' + file,
    label: say(name),
    tip: say(desc),
    subtitle: fullName,
    credit: credits.find(item => item.file === file),
    tray: ['tea-bop.webp', 'tea-bopf.webp', 'tea-op.webp', 'tea-pekoe.webp'].includes(file),
  }))
  for (const item of guide.photos) {
    if (!say(item.name) || !item.img) continue
    const src = photo(item.img)
    if (src && src !== logo && !examples.some(sample => sample.src === src))
      examples.push({ src, label: say(item.name), tip: say(item.desc) })
  }
  if (guide.topic === 'general') {
    for (const i of relevantProducts(products, cat)) {
      const item = products[i]
      if (item.img && item.img !== logo && !examples.some(sample => sample.src === item.img))
        examples.push({ src: item.img, label: say(item.name), tip: say(item.desc), subtitle: item.size })
    }
  }
  return examples
}
