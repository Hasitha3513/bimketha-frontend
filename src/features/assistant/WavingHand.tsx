// The forearm pivots at the edge of the badge. The palm waves independently at the gold cuff.
export function WavingHand() {
  return (
    <svg className="bimArm" viewBox="0 0 72 96" fill="none" stroke="#122e29" strokeWidth="2.5" strokeLinejoin="round">
      <defs>
        <linearGradient id="bimShell">
          <stop stopColor="#97bbb5" />
          <stop offset=".39" stopColor="#fffef5" />
          <stop offset=".74" stopColor="#f9f1d4" />
          <stop offset="1" stopColor="#a69570" />
        </linearGradient>
        <linearGradient id="bimBrass" x2="0.9" y2="0.4">
          <stop stopColor="#936320" />
          <stop offset=".5" stopColor="#fff1a9" />
          <stop offset="1" stopColor="#b47c2b" />
        </linearGradient>
      </defs>
      <path fill="url(#bimShell)" d="M29 61Q27 82 54 90Q63 90 61 78Q45 72 43 57Z" />
      <circle cx="56" cy="83" r="8" fill="url(#bimBrass)" />
      <circle cx="56" cy="83" r="3.5" fill="#67f7c3" />
      <g className="bimWrist" fill="url(#bimShell)">
        <path d="M24 55Q14 48 13 39L8 24Q7 18 12 17Q16 16 18 21L22 31L20 13Q20 7 25 7Q30 7 30 13L32 29L33 9Q33 4 38 4Q43 4 43 10L42 29L46 15Q47 10 52 12Q56 13 55 19L51 38L58 31Q64 26 67 32Q69 35 64 41L52 55Q49 58 45 59L27 59Z" />
        <path d="M17 34Q33 26 49 33M52 37Q44 36 42 43M11 26L18 24M22 19L30 18M34 16L42 16M45 22L53 24" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="33" cy="43" r="8" fill="url(#bimBrass)" />
        <circle cx="33" cy="43" r="4" fill="#71ffcb" strokeWidth="1.7" />
      </g>
      <rect x="23" y="56" width="25" height="10" rx="5" fill="url(#bimBrass)" />
    </svg>
  )
}
