import { t, show, N, paused, storefrontAppState, $, b, icon, all, filmTimer } from '../storefront/start'
import { artSrc, custom } from '../storefront/sections'
import { site } from '../storefront/core'
const storyText = () => [
  t(
    'Our collection starts with tea and spices from Sri Lankan suppliers. Each lot is recorded before packing.',
    'අපේ එකතුව ඇරඹෙන්නේ දේශීය සැපයුම්කරුවන්ගෙන් ලැබෙන තේ සහ කුළුබඩුවලින්. ඇසුරුම් කිරීමට පෙර එක් එක් තොගය ලියාපදිංචි කරනවා.',
    'இலங்கை வழங்குநர்களின் தேயிலை மற்றும் மசாலாப் பொருட்களுடன் எங்கள் பயணம் தொடங்குகிறது. பொதி செய்வதற்கு முன் ஒவ்வொரு தொகுதியும் பதிவு செய்யப்படுகிறது.',
  ),
  t(
    'From whole peppercorns to cinnamon quills, each pack carries its own batch identity.',
    'ගම්මිරිස් ඇටයේ සිට කුරුඳු කූර දක්වා සෑම ඇසුරුමකටම අදාළ තොග අංකයක් තිබෙනවා.',
    'மிளகு முதல் பட்டை வரை ஒவ்வொரு பொதிக்கும் தனித் தொகுதி எண் உண்டு.',
  ),
  t(
    'The collection comes together at your table, in a morning cup or a dish shared with friends.',
    'උදෑසන තේ කෝප්පයකින් හෝ මිතුරන් සමඟ බෙදාගන්නා බත් වේලකින් ඒ රස ඔබේ මේසයට එනවා.',
    'காலைத் தேநீரிலோ நண்பர்களுடன் பகிரும் உணவிலோ இந்தச் சுவைகள் உங்கள் மேசையை வந்தடைகின்றன.',
  ),
]
let sceneIndex = 0
function movie() {
  sceneIndex = 0
  show(N()[2], '<div id="story"></div><div class="row" id="storyTools"></div>', 'big')
  scene(0)
  if (!paused) storefrontAppState.filmTimer = setInterval(() => { if (!document.hidden) scene(1) }, 6500)
}
function scene(n: number) {
  sceneIndex = (sceneIndex + n + 3) % 3
  $('story').innerHTML =
    `<img src="${artSrc(Reflect.get(site, 'scene' + sceneIndex))}" alt=""><p>${custom(site.storyPages[sceneIndex], storyText()[sceneIndex])}</p>`
  $('storyTools').innerHTML =
    b(icon('prev'), 'manualScene(-1)', 'round', t('Previous', 'පෙර', 'முந்தைய')) +
    b(all(), 'shop()', 'filter') +
    b(icon('next'), 'manualScene(1)', 'round', t('Next', 'ඊළඟ', 'அடுத்த'))
}
function manualScene(n: number) {
  clearInterval(filmTimer)
  scene(n)
}

export { movie, storyText, sceneIndex, scene, manualScene }
