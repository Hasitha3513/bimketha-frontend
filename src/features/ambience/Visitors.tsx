import './visitors.css'

// The far wing sits behind the body and the near wing in front. Their pivots
// are in each bird's own SVG coordinates, independent of the route it takes.
function Kingfisher() {
  return (
    <svg viewBox="0 0 168 114">
      <defs>
        <linearGradient id="bk-cobalt" x2="0.2" y2="1">
          <stop stopColor="#63f4ef" />
          <stop offset=".46" stopColor="#0bacd1" />
          <stop offset="1" stopColor="#103979" />
        </linearGradient>
        <radialGradient id="bk-chestnut" cx=".7" cy=".2" r=".78">
          <stop stopColor="#ce7341" />
          <stop offset=".6" stopColor="#984126" />
          <stop offset="1" stopColor="#58281d" />
        </radialGradient>
      </defs>
      <g className="rear">
        <path fill="#11395d" d="M79 58Q76 20 41 5L45 17 39 14 48 31 41 27 53 43 49 44 63 59Z" />
        <path fill="#3ccace" d="M60 50Q56 30 47 14Q69 33 79 55Z" />
      </g>
      <path fill="#0c3953" d="M46 52L2 60 9 70 51 65Z" />
      <path fill="url(#bk-cobalt)" d="M55 55L2 59 6 64 48 61Z" />
      <path
        fill="url(#bk-chestnut)"
        d="M29 60Q51 50 77 47C93 19 121 31 125 48L119 60Q111 80 84 78Q62 76 29 60"
      />
      <path fill="#fdf9e5" d="M86 63Q107 72 120 56Q119 72 93 78L78 75Z" />
      <path fill="#e45b39" d="M118 47L167 54 118 57 112 53Z" />
      <path fill="#852c26" d="M113 53L166 54 118 58Z" />
      <path fill="#ffb35d" d="M119 48L158 53 116 50Z" />
      <path fill="#612e27" d="M97 46Q103 42 120 49L116 54 102 54Z" />
      <circle cx="108" cy="47" r="4.7" fill="#f9b45a" />
      <circle cx="108.5" cy="47" r="3.8" fill="#0a1d29" />
      <circle cx="109" cy="45.5" r="1.35" fill="white" />
      <path fill="#09c8d9" d="M22 58Q56 43 80 50L69 57Z" />
      <g className="front">
        <path
          fill="#102c49"
          d="M84 61C77 30 35 8 10 6L20 15 11 13 25 25 14 22 30 36 21 35 37 49 31 49 55 62Q75 77 84 61Z"
        />
        <path fill="#eff3dd" d="M24 12L39 18 65 49 40 43Z" />
        <path
          fill="url(#bk-cobalt)"
          d="M85 56Q75 28 30 12L50 33 43 30 58 45 40 37 52 50 36 45Q70 79 85 59Z"
        />
        <path
          fill="none"
          stroke="#72e5dc"
          strokeWidth="1.4"
          d="M80 49Q73 34 46 21M74 51L56 40M69 56L50 48"
        />
        <path fill="#184a86" d="M84 61Q72 68 52 56Q72 74 84 61" />
      </g>
    </svg>
  )
}

function Parakeet() {
  return (
    <svg viewBox="0 0 200 120">
      <g className="rear">
        <path fill="#29582b" d="M142 61Q145 24 94 4L103 20 94 15 105 36 98 32 110 52 108 58Z" />
        <path fill="#98cf45" d="M138 55Q130 27 104 13L124 46Z" />
      </g>
      <g className="streamers">
        <path fill="#286438" d="M103 54L3 83 72 73 111 67Z" />
        <path fill="#339795" d="M96 56L1 82 88 66Z" />
        <path fill="#cbdf4b" d="M103 63L37 79 92 71Z" />
      </g>
      <path fill="#74ab33" d="M65 68Q92 42 144 46C159 26 187 36 187 55L180 68Q167 82 144 79Q108 81 65 68" />
      <path fill="#c1e459" d="M86 68Q142 83 166 62Q172 77 155 79Q110 81 86 68" />
      <path fill="#a8d94f" d="M147 47C158 28 183 36 186 50L181 60Q163 71 147 47Z" />
      <path fill="#16392c" d="M147 45Q157 71 180 59L176 66Q151 73 147 45" />
      <path fill="#e79572" d="M144 45Q148 66 167 67Q147 70 144 45" />
      <path fill="#821f26" d="M181 53L194 59Q192 66 182 65L178 59Z" />
      <path fill="#fc4730" d="M185 48Q204 52 194 68Q191 57 179 57Z" />
      <path fill="#ffac52" d="M186 49Q195 51 195 57L185 52Z" />
      <circle cx="172" cy="50" r="4.8" fill="#fceaab" />
      <circle cx="172.5" cy="50" r="3" fill="#172b22" />
      <circle cx="173" cy="49" r="1.1" fill="white" />
      <g className="front">
        <path
          fill="#1d5240"
          d="M136 62Q134 22 54 3L69 15 54 10 73 26 58 22 79 38 67 35 88 49 78 48 98 63Q123 77 136 62Z"
        />
        <path fill="#418c39" d="M135 58Q125 21 64 8L83 24 72 20 96 41 81 33 98 49 88 47 108 63Z" />
        <path
          fill="#89c937"
          d="M136 58Q130 30 87 16L105 33 95 30 113 47 99 41 110 55 96 52Q121 75 136 61Z"
        />
        <path fill="#d0eb65" d="M134 54Q121 27 87 16Q120 21 134 54M129 55L107 35 115 46Z" />
        <path fill="#175a36" d="M135 62Q117 69 94 56Q113 74 135 62Z" />
      </g>
    </svg>
  )
}

function Sunbird() {
  return (
    <svg viewBox="0 0 130 110">
      <g className="rear">
        <path fill="#315249" d="M64 54Q55 25 30 7L35 19 29 16 41 44 48 55Z" />
      </g>
      <path fill="#172733" d="M41 64L5 94 17 91 12 99 55 77Z" />
      <path fill="#06494c" d="M49 62L13 89 50 72Z" />
      <path fill="#ffca34" d="M30 74Q41 52 62 42L93 46Q85 85 30 74Z" />
      <path fill="#e88c20" d="M40 74Q76 67 85 53Q87 70 58 76Z" />
      <path fill="#1a323f" d="M41 62Q53 41 66 39C74 20 96 23 101 41Q98 56 76 65L63 56Z" />
      <path fill="#0f9794" d="M59 49Q75 15 97 33Q82 29 78 41L73 49Z" />
      <path fill="#835bba" d="M69 51Q89 56 98 43Q92 56 76 61Z" />
      <path d="M96 39Q119 40 129 67Q117 46 95 44Z" fill="#101b20" />
      <circle cx="89" cy="38" r="4" fill="#0d191f" stroke="#eed490" strokeWidth="1" />
      <circle cx="90" cy="36.7" r="1.25" fill="white" />
      <g className="front">
        <path fill="#132938" d="M62 55Q57 21 14 4L25 18 14 13 28 31 18 26 33 44 24 40 38 58Q56 66 62 55Z" />
        <path fill="#405f63" d="M59 55Q50 23 26 13L41 33 27 23 43 42 31 35 44 51 36 48Z" />
        <path fill="#4fc0aa" d="M61 54L46 29 50 43 40 37 53 51 44 50Z" />
      </g>
    </svg>
  )
}

function Flower() {
  return (
    <svg className="nectar" viewBox="0 0 100 104">
      <path d="M-3 102Q21 44 74 39" fill="none" stroke="#547445" strokeWidth="4" />
      <path
        fill="#214e37"
        d="M9 84Q-8 44 8 21Q34 44 9 84M19 71Q51 59 71 84Q39 92 19 71M34 57Q20 32 35 15Q54 33 34 57"
      />
      <path d="M9 75L9 33M34 52L35 27M22 72L57 81" stroke="#90ae55" strokeWidth="1.4" />
      <path
        d="M58 43Q34 25 51 15Q58 12 63 23C53 -4 80 1 77 21C98 6 99 31 83 35C101 45 84 60 71 46Q58 58 58 43"
        fill="#d9422c"
      />
      <path fill="#ff8853" d="M65 39L51 22 67 31 69 12 75 29 90 23 79 36 84 45Z" />
      <circle cx="78" cy="32" r="6" fill="#ffc149" />
      <circle cx="79" cy="30" r="3" fill="#ffe69b" />
    </svg>
  )
}

export function DayVisitors() {
  return (
    <div className="visitors">
      <div className="visitor kingfisher">
        <Kingfisher />
      </div>
      <div className="visitor parakeet">
        <Parakeet />
      </div>
      <div className="visitor parakeet companion">
        <Parakeet />
      </div>
      <Flower />
      <div className="visitor sunbird">
        <Sunbird />
      </div>
    </div>
  )
}

function MoonMoth() {
  return (
    <svg viewBox="0 0 106 118">
      {[false, true].map((side) => (
        <g key={String(side)} transform={side ? 'translate(106 0) scale(-1 1)' : undefined}>
          <g className="moonWing">
            <path
              fill="#c5e9ad"
              stroke="#f8ebc2"
              strokeWidth="1"
              d="M53 41Q24 15 3 9Q6 45 22 48Q15 61 31 70C35 85 19 91 34 112C29 90 45 85 46 67L53 56Z"
            />
            <path fill="#82cdb3" d="M51 43L10 17Q14 51 51 43M51 47L27 50Q23 65 40 68Q50 64 51 47" />
            <path fill="#824855" d="M54 39Q23 8 2 8L5 22 7 14Q24 16 54 42Z" />
            <path fill="none" d="M49 43L16 29M49 44L21 40M50 51L33 66" stroke="#daecaf" strokeWidth="1.4" />
            {[
              [30, 32],
              [37, 57],
            ].map(([x, y]) => (
              <g key={x}>
                <circle cx={x} cy={y} r="5.8" fill="#efcc6a" />
                <circle cx={x} cy={y} r="4.5" fill="#503a51" />
                <circle cx={x + 1} cy={y - 1} r="2.7" fill="#fef5cd" />
              </g>
            ))}
          </g>
        </g>
      ))}
      <path fill="none" stroke="#ffe9b2" strokeWidth="1.7" d="M41 17Q51 20 53 42Q55 20 65 17" />
      <ellipse cx="53" cy="48" rx="3.2" ry="17" fill="#faf4d2" />
    </svg>
  )
}

export function NightVisitors() {
  return (
    <div className="visitors">
      {Array.from({ length: 14 }, (_, i) => (
        <span
          key={i}
          className="firefly"
          style={{
            left: (i % 2 ? 97 - ((i * 7) % 21) : 2 + ((i * 5) % 24)) + '%',
            top: 28 + ((i * 17) % 51) + '%',
            animationDelay: -i * 2.8 + 's',
            animationDuration: 11 + (i % 7) + 's',
          }}
        >
          <i style={{ animationDelay: -i * 1.7 + 's', animationDuration: 3.9 + (i % 5) * 0.58 + 's' }} />
        </span>
      ))}
      <div className="visitor moonMoth">
        <MoonMoth />
      </div>
    </div>
  )
}
