// The shop mounts exactly one of these scenes. Each SVG uses local paint IDs
// so the homepage and the small customer preview can appear at the same time.
const SeasonArt = (() => {
  let counter = 0
  const palette: Record<string, string> = {
    festive: '#ffe2a5',
    newyear: '#ffd280',
    lantern: '#ffdebc',
    light: '#ffd08e',
    rose: '#ffcdc9',
    rain: '#d6ede2',
    midnight: '#e3ecff',
  }
  const copy: Record<string, string[]> = {
    festive: ['Christmas in Ceylon', 'ලක්දිව නත්තල', 'இலங்கையில் கிறிஸ்துமஸ்'],
    newyear: ['Avurudu favourites', 'අවුරුදු රස', 'புத்தாண்டுச் சுவைகள்'],
    light: ['Happy Deepavali', 'සුබ දීපාවලියක්', 'இனிய தீபாவளி'],
    lantern: ['Vesak in Ceylon', 'වෙසක් සිරිය', 'வெசாக் சிறப்பு'],
    rose: ['Gifts with love', 'ආදර තෑගි', 'அன்புப் பரிசுகள்'],
    rain: ['Rainy day rituals', 'වැසි දින රස', 'மழைக்காலச் சுவைகள்'],
    midnight: ['Midnight collection', 'රාත්‍රී එකතුව', 'இரவு தொகுப்பு'],
  }
  const series = (n: number, fn: (i: number) => string) =>
    Array.from({ length: n }, (_, i) => fn(i)).join('')
  const svg = (view: string, content: string) =>
    '<svg viewBox="' +
    view +
    '" aria-hidden="true" focusable="false">' +
    content.replaceAll('@', 'bkSeason' + ++counter + '_') +
    '</svg>'
  const snow = (stroke = '#fff') =>
    series(
      6,
      (i) =>
        `<path transform="rotate(${60 * i} 12 12)" d="M12 12V1m-3 3 3 3 3-3" stroke="${stroke}" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
    )
  const gilded =
    '<linearGradient id="@gold" x1="0" x2="1" y1="0" y2="0"><stop stop-color="#83511b"/><stop offset=".23" stop-color="#f4bb54"/><stop offset=".46" stop-color="#fff4bf"/><stop offset=".8" stop-color="#f6bd5a"/><stop offset="1" stop-color="#873c11"/></linearGradient>'
  function bauble(gold: boolean) {
    const colors = gold
      ? ['#fff9c8', '#ffcf6b', '#d58b2a', '#7d370a', '#f3aa3a']
      : ['#ffb198', '#ec5142', '#bf1225', '#64051c', '#ca2635']
    return svg(
      '0 0 100 118',
      `<defs>${gilded}<radialGradient id="@glass" cx=".32" cy=".22" r=".81">
   ${colors.map((x, i) => '<stop offset="' + [0, 0.18, 0.46, 0.89, 1][i] + '" stop-color="' + x + '"/>').join('')}
   </radialGradient><clipPath id="@ball"><circle cx="50" cy="67" r="47"/></clipPath></defs>
   <circle cx="50" cy="7" r="5" stroke="#ffe5a2" fill="none" stroke-width="2"/>
   <path d="M39 25V13Q50 8 61 13V25Z" fill="url(#@gold)"/>
   <circle cx="50" cy="67" r="47" fill="url(#@glass)" stroke="#ffda8a" stroke-opacity=".76"/>
   <g clip-path="url(#@ball)" fill="none" stroke="${gold ? '#fff8d6' : '#ffe7aa'}" stroke-width="1.4">
    <path d="M-4 31Q50 66 104 31M-3 36Q50 71 103 36M-6 73Q50 110 106 73M-6 78Q50 115 106 78"/>
    ${series(8, (i) => `<path d="M${i * 14} ${64 - (i * 14 - 50) ** 2 / 150}l3 5-3 5-3-5Z" fill="#ffe096"/>`)}
   </g><g transform="translate(34 53) scale(1.28)">${snow('#fff1c8')}</g>
   <ellipse cx="32" cy="37" rx="13" ry="5" transform="rotate(-28 32 37)" fill="#fff" opacity=".51"/>
   <path d="M11 72Q15 98 41 108" stroke="#fff4b3" stroke-width="2.3" opacity=".37" fill="none"/>`,
    )
  }
  function lantern() {
    return svg(
      '0 0 108 166',
      `<defs>
   <radialGradient id="@paper"><stop stop-color="#fff"/><stop offset=".58" stop-color="#fff9dd"/><stop offset="1" stop-color="#ffc875"/></radialGradient>
   <linearGradient id="@tail" x2="0" y2="1"><stop stop-color="#f4ae59"/><stop offset=".25" stop-color="#fff0b9"/><stop offset="1" stop-color="#fff4d6" stop-opacity=".54"/></linearGradient>
   </defs><g class="bkGlow"><path d="M33 4H75L103 33V72L75 99H33L5 72V33Z" fill="url(#@paper)"/>
   <path d="M33 4V33H5M75 4V33H103M33 99V72H5M75 99V72H103" fill="#fffdf4"/>
   <path d="M5 33L33 72H5M103 33L75 72H103M33 4L75 33V4M33 99L75 72V99" fill="#ff9a3c" opacity=".32"/>
   <path d="M33 4H75L103 33V72L75 99H33L5 72V33ZM33 4V99M75 4V99M5 33H103M5 72H103M5 33L33 4M103 33L75 4" fill="none" stroke="#c47829" stroke-width="1.15"/>
   <path d="M54 39l6 8 9 6-9 6-6 8-6-8-9-6 9-6Z" fill="none" stroke="#edac48" stroke-width="1.1"/>
   </g><g class="bkFringe" fill="url(#@tail)">${series(11, (i) => `<path d="M${32 + i * 4.2} 99h3.1v${60 - 2 * Math.abs(i - 5) - (i % 2) * 6}l-1.6 -3-1.5 3Z"/>`)}
   ${[6, 94].map((x) => series(3, (i) => `<path d="M${x + 3 * i} 74h2v45l-1 4-1-4Z"/>`)).join('')}</g>`,
    )
  }
  const hang = (graphic: string, index: number) =>
    `<div class="bkHang bkH${index}"><span></span>${graphic}</div>`
  function lamp() {
    return svg(
      '0 0 156 139',
      `<defs>${gilded}
   <radialGradient id="@aura"><stop stop-color="#fff7aa" stop-opacity=".92"/><stop offset=".35" stop-color="#ffa323" stop-opacity=".45"/><stop offset="1" stop-color="#ff952b" stop-opacity="0"/></radialGradient>
   <linearGradient id="@flame" x2="0" y2="1"><stop stop-color="#fff9c2"/><stop offset=".67" stop-color="#ffd22b"/><stop offset="1" stop-color="#f75c0a"/></linearGradient>
   <linearGradient id="@clay" x2="0" y2="1"><stop stop-color="#f8902c"/><stop offset=".44" stop-color="#cc4020"/><stop offset="1" stop-color="#761324"/></linearGradient></defs>
   <ellipse cx="78" cy="128" rx="61" ry="6" fill="#1e0800" opacity=".35"/>
   <path d="M40 126q38-23 76 0Z" fill="url(#@gold)"/>
   <path d="M11 75Q78 98 145 75Q78 173 11 75Z" fill="url(#@clay)" stroke="#ffe38c" stroke-width="2"/>
   <path d="M24 90Q78 135 132 90M35 102Q78 135 121 102" fill="none" stroke="#ffb932" stroke-width="2"/>
   ${series(11, (i) => `<circle cx="${33 + 9 * i}" cy="${105 - (i - 5) ** 2 * 0.58}" r="2.6" fill="#ffedac"/>`)}
   <path d="M11 75Q78 53 145 75Q78 109 11 75Z" fill="#8b2c16" stroke="url(#@gold)" stroke-width="3"/>
   <ellipse cx="78" cy="79" rx="36" ry="5" fill="#f5921f"/>
   <circle cx="78" cy="54" r="62" fill="url(#@aura)" class="bkGlow"/>
   <g class="bkFlame"><path d="M78 80C45 68 78 33 83 10C79 43 114 63 78 80Z" fill="url(#@flame)"/>
   <path d="M78 78C67 73 72 57 80 46C78 58 91 68 78 78" fill="#fffde5"/></g>`,
    )
  }
  function sun() {
    return svg(
      '0 0 144 144',
      `<defs>${gilded}<radialGradient id="@face"><stop stop-color="#fff5bb"/><stop offset="1" stop-color="#ffc446"/></radialGradient></defs>
   <g class="bkRays" fill="url(#@gold)">${series(16, (i) => `<path transform="rotate(${i * 22.5} 72 72)" d="M68 34Q56 24 72 3Q70 16 78 21Q82 29 76 34L72 24Z"/>`)}</g>
   <circle cx="72" cy="72" r="39" fill="url(#@face)" stroke="#ad581e" stroke-width="2"/>
   <circle cx="72" cy="72" r="35" fill="none" stroke="#cf6723" stroke-dasharray="2 3" stroke-width="4"/>
   <g fill="none" stroke="#82391b" stroke-width="2.4" stroke-linecap="round">
    <path d="M48 65Q58 57 69 64M96 65Q86 57 75 64M52 70Q59 75 66 70M92 70Q85 75 78 70M71 68L69 80H74M61 85Q72 95 83 85"/></g>`,
    )
  }
  const flake = () => svg('0 0 24 24', snow())
  const petal = (i: number) =>
    svg(
      '0 0 30 32',
      `<defs><linearGradient id="@blush" x2=".75" y2="1"><stop stop-color="${i % 2 ? '#ffada9' : '#ffe1dd'}"/><stop offset=".48" stop-color="#f56579"/><stop offset="1" stop-color="#ad1037"/></linearGradient></defs>
 <path d="M4 16Q-2 1 12 5C21-3 34 10 24 21Q17 29 14 31Q3 27 4 16" fill="url(#@blush)"/><path d="M4 14Q5 24 17 27Q5 20 4 14" fill="#ffe2df" opacity=".6"/>`,
    )
  const bloom = (i: number) =>
    svg(
      '0 0 34 24',
      `<path d="M1 22C1 6 13 1 32 3Q13 5 13 16L4 22Z" fill="${i % 2 ? '#ff6a28' : '#ff331a'}"/><path d="M2 22Q13 13 23 19L16 22Z" fill="#ff9733"/><path d="M4 21Q14 10 30 15" fill="none" stroke="#ffd441"/>`,
    )
  const star = () =>
    svg('0 0 24 24', '<path d="M12 0Q13 11 23 12Q13 13 12 24Q11 13 1 12Q11 11 12 0Z" fill="#fffbce"/>')
  function particles(kind: string, n: number, draw?: (i: number) => string) {
    return series(n, (i) => {
      const seed = (i * 47 + 7) % 101,
        x = (i * 61.8034 + 4) % 99
      const duration =
        kind === 'rain' ? 1 + seed * 0.009 : kind === 'midnight' ? 2 + (i % 5) : 8 + seed * 0.09
      return `<i style="--x:${x.toFixed(2)}%;--y:${7 + ((i * 39) % 60)}%;--delay:-${((duration * ((13 + 37 * i) % 101)) / 101).toFixed(2)}s;--duration:${duration.toFixed(2)}s;--scale:${(0.46 + seed * 0.007).toFixed(2)};--drift:${i % 2 ? -1 : 1};--alpha:${(0.4 + seed * 0.005).toFixed(2)}">${draw ? draw(i) : ''}</i>`
    })
  }
  const scenes: Record<string, () => string> = {
    festive: () =>
      hang(bauble(false), 0) +
      hang(bauble(true), 1) +
      hang(bauble(false), 2) +
      hang(bauble(true), 3) +
      particles('snow', 30, flake),
    lantern: () => series(4, (i) => hang(lantern(), i)),
    light: () => '<div class="bkLamps">' + lamp() + lamp() + '</div>',
    newyear: () => '<div class="bkSun">' + sun() + '</div>' + particles('bloom', 18, bloom),
    rain: () => particles('rain', 92),
    rose: () => particles('rose', 23, petal),
    midnight: () => particles('midnight', 24, star),
  }
  function markup(type: string, speed = 1) {
    if (!Object.hasOwn(scenes, type)) return ''
    return `<div aria-hidden="true" class="bkWeather" data-scene="${type}" style="--speed:${[0.6, 1, 1.5].includes(speed) ? speed : 1}">${scenes[type]()}</div>`
  }
  return { palette, copy, markup }
})()

export { SeasonArt }
