import { smallArt } from '../../shared/brand'

export const bimImage = 'media/bim-ai.webp'
export const askBim = ['Ask BIM AI', 'BIM AI වෙතින් අහන්න', 'BIM AI-யிடம் கேளுங்கள்']

export const greetings = [
  ['Hi! Need a hand?', 'ආයුබෝවන්! උදව්වක් ඕනෙද?', 'வணக்கம்! உதவி வேண்டுமா?'],
  ['Shall we pick a tea?', 'තේ වර්ගයක් තෝරමුද?', 'தேநீர் தேர்வு செய்யலாமா?'],
  ['Have a budget in mind?', 'කීයකට වගේ හොයනවද?', 'உங்கள் பட்ஜெட் என்ன?'],
  ['Compare a few products?', 'භාණ්ඩ සසඳලා බලමුද?', 'பொருட்களை ஒப்பிடலாமா?'],
]
export const muteGreetings = [
  'Hide greetings for this visit',
  'මේ වතාවට පණිවිඩ සඟවන්න',
  'இந்த முறை செய்திகளை மறை',
]

// Shared with the assistant's sign-in and welcome views. The enclosing control supplies the name.
export const bimPortrait = `<span class="bimPortrait" aria-hidden="true"><img class="bim-ai-img" src="${bimImage}" ${smallArt(bimImage) ? 'srcset="'+smallArt(bimImage)+'"' : ''} width="1024" height="1024" alt=""></span>`
