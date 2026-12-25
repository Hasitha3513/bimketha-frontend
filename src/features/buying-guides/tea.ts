import type { Copy, Lesson } from './model'

export const tea: Lesson = {
  title: ['Find your kind of tea', 'ඔබේ රසයට තේ තෝරමු', 'உங்கள் சுவைக்கேற்ற தேநீர்'],
  photo: 'media/cat0.webp',
  choices: [
    {
      label: ['With milk', 'කිරි තේ', 'பால் தேநீர்'],
      tip: [
        'Try BOPF for a bold cup that still tastes of tea after you add milk. Prefer less bite? Start with BOP and add milk a little at a time.',
        'කිරි දැම්මත් තේ රස හොඳින් දැනෙන්න BOPF බලන්න. කහට ගතිය අඩුවෙන් කැමති නම් BOP වලින් පටන්ගෙන කිරි ටික ටික එක් කරන්න.',
        'பால் சேர்த்த பிறகும் தேநீரின் சுவை நன்றாகத் தெரிய BOPF முயலுங்கள். துவர்ப்பு குறைவாக வேண்டுமெனில் BOP எடுத்து சிறிது சிறிதாகப் பால் சேருங்கள்.',
      ],
      styles: ['BOPF', 'BOP', 'black'],
    },
    {
      label: ['Plain black tea', 'කහට තේ', 'பால் இல்லாமல்'],
      tip: [
        'For a leafy black tea, look for OP or OP1. Taste it plain first. For a fuller cup, try BOP. Compare with the same amount of leaf, water and brewing time.',
        'ලොකු කොළ සහිත කළු තේ රස බලන්න OP හෝ OP1 තෝරන්න. මුලින් කිරි නැතිව බොන්න. වඩා තද රසකට BOP බලන්න. සසඳන විට තේ ප්‍රමාණය, වතුර ප්‍රමාණය හා තැම්බෙන කාලය සමානව තබන්න.',
        'நீளமான இலை கொண்ட கறுப்புத் தேநீருக்கு OP அல்லது OP1 பாருங்கள். முதலில் பால் இல்லாமல் சுவையுங்கள். செறிவான சுவைக்கு BOP முயலுங்கள். ஒப்பிடும்போது தேயிலை, நீர் மற்றும் ஊறும் நேரத்தை ஒரே அளவில் வையுங்கள்.',
      ],
      styles: ['OP', 'OP1', 'PEKOE', 'BOP', 'black'],
    },
    {
      label: ['Fresh & green', 'හරිත තේ', 'பச்சைத் தேநீர்'],
      tip: [
        'Try green tea for fresh, leafy notes. Follow the temperature and time on the pack. If the cup tastes bitter, try a shorter steep next time.',
        'නැවුම් දලු රසකට හරිත තේ බලන්න. පැකට්ටුවේ සඳහන් උෂ්ණත්වය හා කාලය අනුව හදන්න. තිත්ත වැඩි නම් ඊළඟ වතාවේ අඩු කාලයක් තම්බන්න.',
        'பசுமையான இலை மணத்துக்குப் பச்சைத் தேநீர் முயலுங்கள். பொதியில் உள்ள நீரின் வெப்பநிலையையும் நேரத்தையும் பின்பற்றுங்கள். கசப்பு அதிகமானால் அடுத்த முறை ஊறும் நேரத்தைக் குறையுங்கள்.',
      ],
      styles: ['green'],
    },
  ],
  checks: [
    [
      'Black tea naturally releases colour. Leaf size, water temperature and steeping time all affect the cup. A dark brew, fast colour release or a cold-water test alone cannot confirm or rule out added dye.',
      'කළු තේවලින් ස්වභාවිකවම පාට එනවා. කොළයේ ප්‍රමාණය, වතුරේ උෂ්ණත්වය හා තැම්බෙන කාලය අනුව පාට වෙනස් වෙනවා. තද පාටක්, ඉක්මනින් පාට එන එක හෝ සීතල වතුරේ කරන පරීක්ෂාවක් විතරක් බලා වර්ණක එකතු කරලාද නැද්ද කියලා තහවුරු කරන්න බැහැ.',
      'கறுப்புத் தேயிலை இயற்கையாகவே நிறம் தரும். இலை அளவு, நீரின் வெப்பநிலை, ஊறும் நேரம் ஆகியவை நிறத்தை மாற்றும். கருமை, நிறம் விரைவில் இறங்குவது அல்லது குளிர்ந்த நீர்ச் சோதனை மட்டும் வைத்து சாயம் சேர்த்ததா இல்லையா என உறுதிப்படுத்த முடியாது.',
    ],
    [
      'For plain tea, look for tea as the only ingredient. Check the seal, packer, batch code and date. The Sri Lanka Tea Board’s Lion Logo identifies pure Ceylon tea packed in Sri Lanka.',
      'සාමාන්‍ය තේ ගන්නවා නම් අමුද්‍රව්‍ය ලෙස තේ පමණක් සඳහන් දැයි බලන්න. මුද්‍රාව, ඇසුරුම්කරු, කාණ්ඩ අංකය හා දිනය පරීක්ෂා කරන්න. ශ්‍රී ලංකා තේ මණ්ඩලයේ සිංහ ලාංඡනය ශ්‍රී ලංකාවේ ඇසුරුම් කළ පිරිසිදු ලංකා තේ හඳුන්වන ලකුණක්.',
      'கலப்பில்லாத தேநீருக்கு மூலப்பொருளாகத் தேயிலை மட்டும் உள்ளதா பாருங்கள். முத்திரை, பொதியிட்டவர், தொகுதி எண், தேதி ஆகியவற்றைப் பாருங்கள். இலங்கை தேயிலைச் சபையின் சிங்கச் சின்னம் இலங்கையில் பொதியிட்ட தூய சிலோன் தேயிலையைக் குறிக்கிறது.',
    ],
    [
      'If you suspect added colour, set the tea aside. Keep the pack, batch code and receipt and contact the seller or the Tea Board. Confirmation needs appropriate laboratory analysis.',
      'වර්ණක දමා ඇති බවට සැක නම් දැනට තේ භාවිතය නවත්වන්න. පැකට්ටුව, කාණ්ඩ අංකය හා බිල්පත තබාගෙන වෙළෙන්දාට හෝ තේ මණ්ඩලයට දන්වන්න. තහවුරු කරන්න සුදුසු රසායනාගාර පරීක්ෂාවක් අවශ්‍යයි.',
      'சாயம் சேர்த்திருக்கலாம் எனச் சந்தேகித்தால் பயன்படுத்துவதை நிறுத்துங்கள். பொதி, தொகுதி எண், ரசீதை வைத்துக்கொண்டு விற்பனையாளர் அல்லது தேயிலைச் சபையைத் தொடர்பு கொள்ளுங்கள். உறுதிப்படுத்த உரிய ஆய்வகப் பரிசோதனை தேவை.',
    ],
  ],
}

export const grades: { code: string; name: string; text: Copy }[] = [
  {
    code: 'BOPF', name: 'Broken Orange Pekoe Fannings',
    text: ['Fine pieces, smaller than BOP. A good starting point for strong milk tea.', 'BOP වලට වඩා කුඩා තේ කැබලි. තද කිරි තේ හදන්න අත්හදා බලන්න.', 'BOP ஐ விடச் சிறிய துகள்கள். செறிவான பால் தேநீருக்கு முயலலாம்.'],
  },
  {
    code: 'BOP', name: 'Broken Orange Pekoe',
    text: ['Medium broken leaf. Try it for a balance of flavour and strength.', 'මධ්‍යම ප්‍රමාණයේ කැඩුණු කොළ. රසයත් කහට ගතියත් සමබරව කැමති නම් බලන්න.', 'நடுத்தர அளவிலான உடைந்த இலை. சுவையும் செறிவும் சமமாக விரும்பினால் முயலுங்கள்.'],
  },
  {
    code: 'OP', name: 'Orange Pekoe',
    text: ['Long rolled leaves, less wiry than OP1. The name does not mean orange flavour.', 'OP1 තරම් සිහින් නැති දිගට ඇඹරුණු කොළ. නමේ Orange තිබුණත් දොඩම් රසක් අදහස් වෙන්නේ නැහැ.', 'OP1 அளவுக்கு மெலிதாக இல்லாத நீளமான சுருட்டிய இலைகள். பெயரில் Orange என்பது ஆரஞ்சுச் சுவையைக் குறிக்காது.'],
  },
  {
    code: 'OP1', name: 'Orange Pekoe 1',
    text: ['Slender, tightly twisted long leaves. Compare with OP without milk to notice differences in aroma.', 'දිග, සිහින්, හොඳින් ඇඹරුණු දලු. සුවඳේ වෙනස බලන්න කිරි නැතිව OP එක්ක සසඳන්න.', 'நீண்ட, மெல்லிய, நன்கு முறுக்கிய இலைகள். மண வித்தியாசத்தை அறியப் பால் இல்லாமல் OP உடன் ஒப்பிடுங்கள்.'],
  },
  {
    code: 'PEKOE', name: 'Pekoe',
    text: ['Often curled or rounded. Check the tasting notes for the strength of this particular tea.', 'බොහෝ විට රැලි ගැසුණු හෝ ගුලි හැඩයේ කොළ. රසයේ තද බව ගැන පැකට්ටුවේ විස්තර බලන්න.', 'பெரும்பாலும் சுருண்ட அல்லது உருண்ட இலைகள். செறிவை அறியப் பொதியில் உள்ள சுவைக் குறிப்பைப் பாருங்கள்.'],
  },
]
export const gradeIntro: Copy = [
  'These black tea grades describe the shape and size of the leaf. The number in OP1 is not a score. Green tea is a separate style of tea with its own grades.',
  'කළු තේවල මේ ශ්‍රේණි කියන්නේ කොළවල හැඩය හා ප්‍රමාණය ගැනයි. OP1 හි 1 ගුණාත්මක ලකුණක් නෙවෙයි. හරිත තේ කියන්නේ තමන්ගේම ශ්‍රේණි තියෙන වෙනම තේ වර්ගයක්.',
  'இந்தக் கறுப்புத் தேயிலைத் தரக்குறியீடுகள் இலையின் வடிவத்தையும் அளவையும் குறிக்கின்றன. OP1 இல் 1 என்பது மதிப்பெண் அல்ல. பச்சைத் தேயிலை தனக்கெனத் தரக்குறியீடுகள் கொண்ட வேறு வகை.',
]
export const spelling: Copy = [
  'Seen “BOPFF”? The Tea Board lists BOPF. Ask the packer what the extra F means before treating the two labels as equivalent.',
  'පැකට්ටුවේ “BOPFF” කියලා තියෙනවද? තේ මණ්ඩලයේ ලැයිස්තුවේ තියෙන්නේ BOPF. දෙකම එකම ශ්‍රේණිය කියලා හිතන්න කලින් අමතර F අකුරේ තේරුම ඇසුරුම්කරුගෙන් අහන්න.',
  'பொதியில் “BOPFF” என உள்ளதா? தேயிலைச் சபையின் பட்டியலில் BOPF உள்ளது. இரண்டும் ஒன்றே எனக் கருதும் முன் கூடுதல் F என்பதன் பொருளைப் பொதியிட்டவரிடம் கேளுங்கள்.',
]
