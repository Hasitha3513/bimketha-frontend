import type { Choice, Copy, Lesson, Topic } from './model'
import { tea } from './tea'

const pick = (label: Copy, tip: Copy): Choice => ({ label, tip })
export const lessons: Record<Topic, Lesson> = {
  tea,
  pepper: {
    title: ['Whole or ground pepper?', 'ගම්මිරිස් ඇටද, කුඩුද?', 'முழு மிளகா, மிளகுத் தூளா?'],
    photo: 'media/cat1.webp',
    choices: [
      pick(['For the table', 'කෑමට උඩින් ඉහින්න', 'மேலே தூவ'],
        ['Choose whole peppercorns and crack them just before serving. A coarse grind gives little bursts of heat.', 'ගම්මිරිස් ඇට අරගෙන කෑම පිළිගන්වන්න කලින් රළු ලෙස තලාගන්න. හැපෙන විට සැර හොඳින් දැනෙනවා.', 'முழு மிளகைத் தேர்வு செய்து பரிமாறும் முன் ஒன்றிரண்டாக இடியுங்கள். கடிக்கும்போது காரம் நன்கு தெரியும்.']),
      pick(['For a marinade', 'මස් මාළු පදම් කරන්න', 'ஊற வைக்க'],
        ['Finely ground pepper mixes evenly through a paste. If you use it occasionally, buy a small sealed pack.', 'සිහින් ගම්මිරිස් කුඩු පදම් කරන මිශ්‍රණයට හොඳින් කලවම් වෙනවා. ඉඳහිට පාවිච්චි කරනවා නම් කුඩා පැකට්ටුවක් ගන්න.', 'நைசாக அரைத்த மிளகு விழுதில் சமமாகக் கலக்கும். அரிதாகப் பயன்படுத்தினால் சிறிய பொதி வாங்குங்கள்.']),
    ],
    checks: [
      ['For whole pepper, look for dry, wrinkled berries with little loose debris.', 'ඇට ගන්නවා නම් වියළි, රැලි සහිත, වෙනත් කැබලි අඩු ඇට තෝරන්න.', 'உலர்ந்த, சுருக்கமான, குப்பை அதிகமில்லாத மிளகுகளைத் தேர்ந்தெடுங்கள்.'],
      ['For pure pepper powder, check for black pepper as the only ingredient. Floating in water alone cannot prove adulteration.', 'පිරිසිදු කුඩුවල අමුද්‍රව්‍ය ලෙස ගම්මිරිස් පමණක් සඳහන් දැයි බලන්න. වතුරේ පාවීමෙන් පමණක් මිශ්‍රණයක් තහවුරු කරන්න බැහැ.', 'தூளின் மூலப்பொருளாகக் கருமிளகு மட்டும் உள்ளதா பாருங்கள். நீரில் மிதப்பதை மட்டும் வைத்து கலப்படத்தை உறுதிப்படுத்த முடியாது.'],
    ],
  },
  cinnamon: {
    title: ['Choose your cinnamon', 'කුරුඳු තෝරමු', 'இலவங்கப்பட்டையைத் தேர்ந்தெடுங்கள்'],
    photo: 'media/cat2.webp',
    choices: [
      pick(['Tea or curry', 'තේ හෝ ව්‍යංජන', 'தேநீர் அல்லது கறி'],
        ['A quill infuses as it simmers and is easy to remove. Try a short piece in milk tea or a pot of dhal.', 'කුරුඳු කූරක් තැම්බෙන විට රසය එක් වෙනවා. පස්සේ ඉවත් කරන්නත් ලේසියි. කිරි තේ එකට හෝ පරිප්පුවට කුඩා කැබැල්ලක් දා බලන්න.', 'பட்டை கொதிக்கும்போது சுவை தரும். பின்னர் எளிதாக எடுக்கலாம். பால் தேநீரிலோ பருப்பிலோ சிறு துண்டு சேருங்கள்.']),
      pick(['Baking', 'කේක් හා රසකැවිලි', 'கேக் செய்ய'],
        ['Use ground cinnamon for even flavour through a batter or a dusting over fruit.', 'කේක් මිශ්‍රණයට රසය සමව ලැබෙන්න හෝ පලතුරු උඩට ඉහින්න කුරුඳු කුඩු ගන්න.', 'கேக் மாவில் சீராகக் கலக்கவும் பழத்தின் மேல் தூவவும் பட்டைத்தூளைப் பயன்படுத்துங்கள்.']),
    ],
    checks: [
      ['Ceylon cinnamon quills usually show many thin layers at the cut end. Cassia often has a thicker single curl.', 'ලංකා කුරුඳු කූරක කැපුම් මුහුණේ සාමාන්‍යයෙන් සිහින් ස්තර රැසක් පේනවා. කැසියා බොහෝ විට තනි ඝන රෝලක් වගේ.', 'சிலோன் பட்டையின் வெட்டுமுகத்தில் பொதுவாகப் பல மெலிந்த அடுக்குகள் தெரியும். காசியாவில் பெரும்பாலும் தடித்த ஒற்றைச் சுருள் இருக்கும்.'],
      ['Appearance is a clue. For powder especially, look for Cinnamomum verum and the country of origin on the label.', 'පෙනුම ඉඟියක් විතරයි. විශේෂයෙන් කුඩු ගනිද්දී ලේබලයේ Cinnamomum verum සහ නිෂ්පාදිත රට බලන්න.', 'தோற்றம் ஒரு குறிப்பு மட்டுமே. குறிப்பாகத் தூளில் Cinnamomum verum என்ற பெயரையும் பிறப்பிட நாட்டையும் பாருங்கள்.'],
    ],
  },
  honey: {
    title: ['How to choose honey', 'මී පැණි තෝරමු', 'தேனைத் தேர்ந்தெடுப்பது எப்படி?'],
    photo: 'media/mood2.webp',
    choices: [
      pick(['For tea', 'තේවලට', 'தேநீருக்கு'],
        ['Look for a mild floral description if you want the tea to come through. Start with a small spoonful.', 'තේ රසය රැකගන්න මෘදු මල් සුවඳක් ඇති මී පැණි සොයන්න. ටිකකින් පටන්ගන්න.', 'தேநீரின் சுவை தெரிய மென்மையான மலர் மணம் உள்ள தேனைத் தேடுங்கள். சிறிதளவு சேர்த்துப் பாருங்கள்.']),
      pick(['For toast', 'පාන්වලට', 'ரொட்டிக்கு'],
        ['Choose a thicker or creamed honey for spreading. For drizzling over curd, choose a runnier texture.', 'පාන්වල තවරන්න ඝන මී පැණි බලන්න. මුදවපු කිරි උඩින් වක්කරන්න දියාරු මී පැණි පහසුයි.', 'தடவக் கெட்டியான தேனைத் தேர்ந்தெடுங்கள். தயிரின் மேல் ஊற்றத் திரவத் தேன் வசதியானது.']),
    ],
    checks: [
      ['Read the ingredients for added syrups. Look for a named producer, origin and batch number.', 'සිරප් එක් කර ඇත්දැයි අමුද්‍රව්‍ය බලන්න. නිෂ්පාදකයා, මූලාශ්‍රය හා කාණ්ඩ අංකය සොයන්න.', 'சர்க்கரைப் பாகு சேர்த்துள்ளதா என மூலப்பொருட்களைப் பாருங்கள். உற்பத்தியாளர், தோற்ற இடம், தொகுதி எண்ணைத் தேடுங்கள்.'],
      ['Real honey can crystallise. Neither crystals nor a water-drop test proves purity.', 'ස්වාභාවික මී පැණිත් කැට ගැහෙන්න පුළුවන්. කැට ගැහීමෙන් හෝ වතුරට බිංදුවක් දාලා පිරිසිදු බව තහවුරු කරන්න බැහැ.', 'இயற்கைத் தேனிலும் படிகங்கள் உருவாகலாம். படிகங்களோ நீர்த்துளிச் சோதனையோ தூய்மையை உறுதிப்படுத்தாது.'],
    ],
  },
  fruit: {
    title: ['Pick your dried fruit', 'වියළි පලතුරු තෝරමු', 'உலர் பழங்களைத் தேர்ந்தெடுங்கள்'],
    photo: 'media/mood0.webp',
    choices: [
      pick(['Snacking', 'කෙටි ආහාරයට', 'சிற்றுண்டிக்கு'],
        ['Try soft slices for a chewy snack. Look for a fruit-only ingredient list if you prefer no added sugar.', 'හපලා කන්න මෘදු පෙති බලන්න. සීනි එකතු කර නැති ඒවාට කැමති නම් අමුද්‍රව්‍ය ලැයිස්තුවේ පලතුර පමණක් තිබේද බලන්න.', 'மென்று சாப்பிட மென்மையான துண்டுகளைத் தேர்ந்தெடுங்கள். சர்க்கரை சேர்க்காதது வேண்டுமெனில் பழம் மட்டும் உள்ளதா பாருங்கள்.']),
      pick(['Baking', 'බේකරි කෑමට', 'கேக் செய்ய'],
        ['Choose evenly cut pieces to mix through a cake. Check whether they are sweetened before adjusting your recipe.', 'කේක් එකට සමව කලවම් කරන්න එක සමාන කැබලි බලන්න. වට්ටෝරුවේ සීනි වෙනස් කරන්න කලින් පලතුරට සීනි දාලාද බලන්න.', 'கேக்கில் கலக்க சம அளவுத் துண்டுகளைத் தேர்ந்தெடுங்கள். செய்முறையில் சர்க்கரையை மாற்றுமுன் பழத்தில் சர்க்கரை சேர்த்துள்ளதா பாருங்கள்.']),
    ],
    checks: [
      ['Check the ingredients for sugar, syrup and preservatives such as sulphites. Colour alone cannot tell you what was added.', 'සීනි, සිරප් හා සල්ෆයිට් වැනි කල් තබාගැනීමේ ද්‍රව්‍ය ලේබලයෙන් බලන්න. පාට විතරක් බලා එකතු කළ දේ කියන්න බැහැ.', 'சர்க்கரை, பாகு, சல்பைட் போன்ற பதப்படுத்திகள் உள்ளனவா பாருங்கள். நிறம் மட்டும் சேர்க்கப்பட்டதைச் சொல்லாது.'],
      ['Compare net weights. Check for an intact seal and follow the storage advice after opening.', 'ශුද්ධ බර සසඳන්න. මුද්‍රාව හා විවෘත කළ පසු ගබඩා කරන උපදෙස් බලන්න.', 'நிகர எடையை ஒப்பிட்டு முத்திரையையும் திறந்தபின் சேமிக்கும் வழிமுறையையும் பாருங்கள்.'],
    ],
  },
  coconut: {
    title: ['Choose coconut products', 'පොල් නිෂ්පාදන තෝරමු', 'தேங்காய்ப் பொருட்களைத் தேர்ந்தெடுங்கள்'],
    photo: 'media/10.jpeg',
    choices: [
      pick(['Coconut aroma', 'පොල් සුවඳට', 'தேங்காய் மணம்'],
        ['If coconut is part of the flavour you want, look for virgin coconut oil with a distinct coconut aroma.', 'කෑමට පොල් සුවඳ ඕනෙ නම් පොල් සුවඳ ඇති වර්ජින් පොල් තෙල් බලන්න.', 'தேங்காய் மணம் வேண்டுமெனில் அந்த மணமுள்ள வெர்ஜின் தேங்காய் எண்ணெயைப் பாருங்கள்.']),
      pick(['Mild flavour', 'මෘදු රසයට', 'மென்மையான சுவை'],
        ['For a milder taste, compare refined oils labelled for cooking and check the intended use on the bottle.', 'මෘදු රසකට ආහාර පිසීමට සුදුසු ලෙස ලේබල් කළ පිරිපහදු කළ තෙල් සසඳන්න.', 'மென்மையான சுவைக்கு சமையலுக்கெனக் குறிக்கப்பட்ட சுத்திகரித்த எண்ணெய்களை ஒப்பிடுங்கள்.']),
    ],
    checks: [
      ['For cooking, choose an edible oil and check whether other oils are blended in.', 'ආහාර පිසීමට ගන්නවා නම් ආහාරයට සුදුසු බව සහ වෙනත් තෙල් මිශ්‍ර කර ඇත්දැයි බලන්න.', 'சமையலுக்கு உணவுக்கான எண்ணெயைத் தேர்வு செய்து பிற எண்ணெய்களின் கலப்பு உள்ளதா பாருங்கள்.'],
      ['Coconut oil can turn solid in a cool room. This change alone does not verify purity.', 'සීතලේදී පොල් තෙල් මිදෙන්න පුළුවන්. ඒක විතරක් පිරිසිදු බවට සාක්ෂියක් නොවේ.', 'குளிரில் தேங்காய் எண்ணெய் உறையலாம். இது மட்டும் தூய்மைக்குச் சான்றாகாது.'],
    ],
  },
  nuts: {
    title: ['Choose nuts for the occasion', 'කජු හා ඇට වර්ග තෝරමු', 'கொட்டை வகைகள் தேர்வு'],
    photo: 'media/11.jpeg',
    choices: [
      pick(['For a snack', 'කෙටි ආහාරයට', 'சிற்றுண்டிக்கு'],
        ['Roasted whole nuts give a good crunch. Compare salted and unsalted packs before choosing.', 'හැපෙන රසයට බැදපු සම්පූර්ණ ඇට ගන්න. ලුණු සහිත හා රහිත පැකට් සසඳන්න.', 'மொறுமொறுப்புக்கு வறுத்த முழுக் கொட்டைகளைத் தேர்வு செய்யுங்கள். உப்பு உள்ளதா பாருங்கள்.']),
      pick(['For cooking', 'ආහාර පිසීමට', 'சமையலுக்கு'],
        ['Pieces work well in curries and bakes. Choose plain ones when you want to control the seasoning.', 'ව්‍යංජන හා කේක්වලට කැබලි හොඳයි. ඔබට ඕනෑ විදිහට රස ගන්වන්න කුළුබඩු නැති ඒවා බලන්න.', 'கறிக்கும் கேக்கிற்கும் துண்டுகள் ஏற்றவை. நீங்களே சுவையூட்ட மசாலா சேர்க்காததைத் தேர்ந்தெடுங்கள்.']),
    ],
    checks: [
      ['Read the allergen and shared-equipment warnings on the actual pack, including for flavoured nuts.', 'රස ගැන්වූ ඇට ඇතුළු සියලුම පැකට්වල අසාත්මිකතා හා පොදු උපකරණ භාවිතය පිළිබඳ අනතුරු ඇඟවීම් කියවන්න.', 'சுவையூட்டிய கொட்டைகள் உட்பட பொதியில் உள்ள ஒவ்வாமை மற்றும் பகிர்ந்த சாதனங்கள் பற்றிய எச்சரிக்கைகளைப் படியுங்கள்.'],
      ['Check the seal and date. Compare the price per 100 g for whole nuts and pieces.', 'මුද්‍රාව හා දිනය බලන්න. සම්පූර්ණ ඇට හා කැබලිවල ග්‍රෑම් 100ක මිල සසඳන්න.', 'முத்திரையையும் தேதியையும் சரிபார்த்து முழுக் கொட்டைகள் மற்றும் துண்டுகளின் 100 கிராம் விலையை ஒப்பிடுங்கள்.'],
    ],
  },
  coffee: {
    title: ['Coffee for your brewer', 'ඔබ හදන විදිහට කෝපි', 'உங்கள் முறைக்கேற்ற காப்பி'],
    photo: 'media/12.jpeg',
    choices: [
      pick(['Filter coffee', 'ෆිල්ටර් කෝපි', 'வடிகட்டிக் காப்பி'],
        ['For a drip filter, start with a medium grind. If you have no grinder, look for a pack marked for your brewer.', 'ඩ්‍රිප් ෆිල්ටරයකට මධ්‍යම ප්‍රමාණයට අඹරපු කෝපි බලන්න. ඇඹරුම් යන්ත්‍රයක් නැත්නම් ඔබේ උපකරණයට ගැළපෙන කුඩු ගන්න.', 'டிரிப் வடிகட்டிக்கு நடுத்தரமாக அரைத்த காப்பியை முயலுங்கள். அரைப்பான் இல்லையெனில் உங்கள் கருவிக்கான தூளை வாங்குங்கள்.']),
      pick(['French press', 'ෆ්‍රෙන්ච් ප්‍රෙස්', 'ஃபிரெஞ்ச் பிரஸ்'],
        ['Look for a coarse grind for the mesh plunger. Whole beans let you grind a little for each brew.', 'දැල් පෙරණයට රළු ලෙස අඹරපු කෝපි බලන්න. කෝපි ඇට ගත්තොත් හදන වෙලාවට අවශ්‍ය ටික අඹරගන්න පුළුවන්.', 'வலை வடிகட்டிக்குக் கொரகொரப்பாக அரைத்த காப்பி ஏற்றது. முழுக் கொட்டைகளை ஒவ்வொரு முறையும் தேவைக்கேற்ப அரைக்கலாம்.']),
    ],
    checks: [
      ['Look for beans, ground coffee or instant coffee on the label. These need different preparation methods.', 'කෝපි ඇට, ඇඹරූ කෝපි හෝ ක්ෂණික කෝපි දැයි බලන්න. ඒවා හදන ක්‍රම වෙනස්.', 'கொட்டையா, அரைத்த காப்பியா, உடனடிக் காப்பியா எனப் பாருங்கள். தயாரிப்பு முறைகள் வேறுபடும்.'],
      ['Compare the roast date, grind and net weight. Ask the seller if the grind is missing.', 'බැදපු දිනය, ඇඹරුම් ප්‍රමාණය හා ශුද්ධ බර සසඳන්න. ඇඹරුම සඳහන් නැත්නම් අහන්න.', 'வறுத்த தேதி, அரைப்பின் அளவு மற்றும் நிகர எடையை ஒப்பிடுங்கள். அரைப்பின் அளவு தெரியாவிட்டால் கேளுங்கள்.'],
    ],
  },
  spices: {
    title: ['Build your spice shelf', 'කුළුබඩු තෝරමු', 'மசாலாப் பொருட்கள் தேர்வு'],
    photo: 'media/mood3.webp',
    choices: [
      pick(['One spice', 'තනි කුළුබඩුවක්', 'தனி மசாலா'],
        ['Choose single spices such as ground turmeric if you like to adjust each flavour separately.', 'රස වෙන වෙනම පාලනය කරන්න කහ කුඩු වැනි තනි කුළුබඩු බලන්න.', 'ஒவ்வொரு சுவையையும் தனியாகச் சரிசெய்ய மஞ்சள் தூள் போன்ற தனி மசாலாவைத் தேர்வு செய்யுங்கள்.']),
      pick(['A blend', 'මිශ්‍රණයක්', 'கலவை'],
        ['For an everyday curry, compare roasted and unroasted blends and check the chilli and salt in each.', 'ව්‍යංජන සඳහා බැදපු හා අමු තුනපහ සසඳන්න. මිරිස් හා ලුණු දාලාද බලන්න.', 'கறிக்கு வறுத்த மற்றும் வறுக்காத கலவைகளை ஒப்பிட்டு மிளகாய், உப்பு உள்ளதா பாருங்கள்.']),
    ],
    checks: [
      ['An intense colour cannot tell you whether turmeric is pure. Look for a clear ingredient list and a traceable packer.', 'තද කහ පාට විතරක් බලා කහවල පිරිසිදු බව තීරණය කරන්න බැහැ. අමුද්‍රව්‍ය හා ඇසුරුම්කරුගේ විස්තර බලන්න.', 'அடர் நிறம் மட்டும் மஞ்சளின் தூய்மையைத் தெரிவிக்காது. மூலப்பொருட்களையும் பொதியிட்டவர் விவரத்தையும் பாருங்கள்.'],
      ['Check that the pack is dry and sealed. Compare the packing date and choose a size you can use while fragrant.', 'පැකට්ටුව වියළිද, මුද්‍රා තබා ඇත්ද බලන්න. ඇසුරුම් කළ දිනය හා භාවිතයට අවශ්‍ය ප්‍රමාණය සසඳන්න.', 'பொதி உலர்ந்து மூடியுள்ளதா பாருங்கள். பொதியிட்ட தேதியைப் பார்த்து மணம் இருக்கும் போதே பயன்படுத்தக்கூடிய அளவை வாங்குங்கள்.'],
    ],
  },
  gifts: {
    title: ['A gift they’ll use', 'ගැළපෙන තෑග්ගක් තෝරමු', 'அவருக்கேற்ற பரிசு'],
    photo: 'media/giftpack.webp',
    choices: [
      pick(['A tea lover', 'තේ රසිකයෙකුට', 'தேநீர் பிரியருக்கு'],
        ['For milk tea fans, try a full-bodied black tea. For someone who drinks tea plain, look for a leafy tea or a sampler.', 'කිරි තේ රසිකයන්ට තද කළු තේ බලන්න. කහට බොන කෙනෙකුට ලොකු දලු තේ හෝ වර්ග කිහිපයක් ඇති පෙට්ටියක් බලන්න.', 'பால் தேநீருக்குச் செறிவான கறுப்புத் தேயிலை பாருங்கள். பால் இல்லாமல் குடிப்பவருக்கு நீளமான இலை அல்லது பல வகைகள் கொண்ட தொகுப்பு பாருங்கள்.']),
      pick(['A home cook', 'කෑම හදන කෙනෙකුට', 'சமையல் விரும்பிக்கு'],
        ['Pair whole pepper with cinnamon quills for someone who cooks often. Choose smaller packs for a first tasting.', 'නිතර කෑම හදන කෙනෙකුට ගම්මිරිස් ඇට එක්ක කුරුඳු කූරු ගැළපෙනවා. මුලින් රස බලන්න කුඩා පැකට් බලන්න.', 'அடிக்கடி சமைப்பவருக்கு முழு மிளகுடன் இலவங்கப்பட்டை சேருங்கள். முதலில் சுவைக்கச் சிறிய பொதிகளைப் பாருங்கள்.']),
    ],
    checks: [
      ['Read the exact item list, individual pack weights and allergen statements before choosing for someone else.', 'ඇතුළත් දේවල්, එක් එක් පැකට්ටුවේ බර හා අසාත්මිකතා ලේබල් බලන්න.', 'உள்ளடக்கம், ஒவ்வொரு பொதியின் எடை, ஒவ்வாமை விவரங்களைப் படியுங்கள்.'],
      ['Allow for delivery and packing in your budget. Confirm the address and date before ordering.', 'ඇසුරුම් හා බෙදාහැරීමේ ගාස්තුත් ගණන් ගන්න. ඇණවුමට කලින් ලිපිනය හා දිනය බලන්න.', 'பொதியிடும் செலவையும் விநியோகக் கட்டணத்தையும் சேர்த்துக் கணக்கிடுங்கள். முகவரி மற்றும் தேதியைச் சரிபாருங்கள்.'],
    ],
  },
  general: {
    title: ['Before you choose', 'තෝරන්න කලින්', 'தேர்வு செய்யும் முன்'],
    photo: 'media/valley.webp',
    choices: [
      pick(['First time', 'පළමු වතාවට', 'முதல் முறை'],
        ['Compare the description with how you plan to use it. Try a small pack first.', 'ඔබේ අවශ්‍යතාවට ගැළපෙනවාදැයි විස්තර බලන්න. මුලින් කුඩා පැකට්ටුවක් බලන්න.', 'பயன்பாட்டுக்கு ஏற்றதா என விவரத்தைப் படியுங்கள். முதலில் சிறிய பொதி முயலுங்கள்.']),
      pick(['Everyday use', 'දිනපතා භාවිතයට', 'தினசரி பயன்பாடு'],
        ['Compare the price for the same weight or volume and consider how long an opened pack lasts.', 'එකම බරකට හෝ පරිමාවකට මිල සසඳන්න. විවෘත කළ පසු තබාගන්න පුළුවන් කාලයත් බලන්න.', 'ஒரே எடை அல்லது அளவுக்கான விலையையும் திறந்தபின் வைக்கக்கூடிய காலத்தையும் ஒப்பிடுங்கள்.']),
    ],
    checks: [
      ['Check the ingredients, source and producer details.', 'අමුද්‍රව්‍ය, මූලාශ්‍රය හා නිෂ්පාදකයා බලන්න.', 'மூலப்பொருட்கள், தோற்ற இடம் மற்றும் உற்பத்தியாளரைப் பாருங்கள்.'],
      ['Check the seal, batch number, dates and storage instructions.', 'මුද්‍රාව, කාණ්ඩ අංකය, දිනය හා ගබඩා උපදෙස් බලන්න.', 'முத்திரை, தொகுதி எண், தேதிகள், சேமிப்பு அறிவுறுத்தல்களைப் பாருங்கள்.'],
    ],
  },
}
