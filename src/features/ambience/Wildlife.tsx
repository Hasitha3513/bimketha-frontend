import { DayVisitors, NightVisitors } from './Visitors'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { subscribeTheme, isNight } from './appearance'
import './wildlife.css'

// Each wing pivots around its own shoulder. The parent only controls the flight path.
function Swallow() {
  return (
    <svg viewBox="0 0 100 76">
      <g className="farWing">
        <path fill="#183f48" d="M45 39Q43 16 14 2Q21 19 26 32L38 42Z" />
        <path fill="#d7b67a" d="M19 7L39 30L30 24Z" />
      </g>
      <path fill="#0e2c34" d="M60 34Q72 24 82 34L96 37L82 39Q73 51 55 49L25 45L1 55L18 41L1 34L27 39Z" />
      <path fill="#f6e0b4" d="M32 43Q52 44 73 37L81 39Q68 56 32 43" />
      <path fill="#ed8e49" d="M69 36Q74 39 82 36Q81 43 74 44Z" />
      <circle cx="77" cy="34" r="1.35" fill="#fbedb3" />
      <g className="nearWing">
        <path fill="#123439" d="M61 41Q53 12 13 3L23 13L18 11L31 24L24 21L37 35L30 32L42 44Q53 49 61 41Z" />
        <path fill="#377f79" d="M60 40Q52 16 22 8L47 28L37 23L51 37Z" />
        <path fill="#ffe5a5" d="M58 36Q50 17 25 10Q50 20 58 36Z" />
      </g>
    </svg>
  )
}
function Butterfly() {
  return (
    <svg viewBox="0 0 78 66">
      {[false, true].map((side) => (
        <g key={String(side)} transform={side ? 'translate(78 0) scale(-1 1)' : undefined}>
          <g className="silkWing">
            <path
              fill="#182c2c"
              stroke="#f9d68f"
              strokeWidth=".8"
              d="M39 37Q25 8 5 4C-2 4 3 27 16 35C9 47 16 54 22 53L24 62L28 52Q38 55 39 37Z"
            />
            <path
              fill="currentColor"
              d="M36 34Q20 11 8 11Q14 24 36 34M33 36Q17 31 8 18Q11 35 33 36M36 39Q25 38 18 38C13 50 32 53 36 39Z"
            />
            <path d="M36 37L18 46M34 38L28 50" stroke="#243634" strokeWidth="1.5" />
            {[
              [6, 9],
              [6, 17],
              [9, 26],
              [15, 32],
              [17, 44],
              [21, 49],
              [30, 50],
            ].map(([x, y]) => (
              <circle key={y} cx={x} cy={y} r="1.45" fill="#fff4cf" />
            ))}
          </g>
        </g>
      ))}
      <path stroke="#1e2b2a" strokeWidth="1.3" fill="none" d="M32 15Q39 20 39 32Q40 20 46 15" />
      <ellipse cx="39" cy="38" rx="2.6" ry="12" fill="#142323" />
    </svg>
  )
}
function Bat() {
  return (
    <svg viewBox="0 0 104 65">
      {[false, true].map((side) => (
        <g key={String(side)} transform={side ? 'translate(104 0) scale(-1 1)' : undefined}>
          <g className="leatherWing">
            <path
              fill="#111529"
              stroke="#a8bad7"
              strokeOpacity=".65"
              strokeWidth=".9"
              d="M51 33L33 10L29 3L30 10Q10 15 1 35Q15 28 18 41Q28 33 33 47Q39 39 51 49Z"
            />
            <path
              fill="#38344b"
              d="M29 13Q14 17 5 31Q16 27 18 38ZM31 14L21 37Q29 33 32 43ZM33 16L36 42Q42 39 47 43Z"
            />
          </g>
        </g>
      ))}
      <path fill="#100f20" d="M45 36L43 21L50 27H54L61 21L59 36L63 46L56 45L52 54L48 45L41 46Z" />
      <path fill="#896f71" d="M47 30L52 33L57 30L52 36Z" />
    </svg>
  )
}
// These are the close calls in the 37.2-second night loop. Observe the media
// clock so seeking, mute, backgrounding and autoplay restrictions stay in sync.
const calls = [
  [2.45, 3.24],
  [18.81, 19.65],
  [26.94, 27.4],
  [27.71, 28.2],
]
function Owl() {
  const perch = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const player = document.querySelector<HTMLAudioElement>('#gardenSounds')
    const element = perch.current
    if (!player || !element) return
    const events = new AbortController()
    const update = () => {
      const calling =
        !player.paused &&
        !player.muted &&
        player.volume > 0 &&
        calls.some(([start, end]) => player.currentTime >= start && player.currentTime < end)
      element.classList.toggle('calling', calling)
    }
    for (const event of ['playing', 'pause', 'timeupdate', 'seeked', 'volumechange', 'emptied'])
      player.addEventListener(event, update, { signal: events.signal })
    update()
    return () => events.abort()
  }, [])
  return (
    <svg ref={perch} className="perch" viewBox="0 0 158 162">
      <path fill="#322f2d" d="M158 99Q105 133 3 116Q33 129 72 130L37 142Q81 139 109 126L158 119Z" />
      <path fill="#8f7653" d="M158 99Q96 130 6 116Q113 138 158 104Z" />
      <path
        fill="#37665b"
        d="M113 117Q118 93 147 88Q139 108 113 117M114 118Q129 77 115 75Q101 97 114 118M46 124Q18 123 11 96Q39 100 46 124M70 131Q45 149 26 130Q40 126 70 131Z"
      />
      <path fill="#618477" d="M118 111L142 91L129 97L118 111M44 122L15 100L29 106Z" />
      <path fill="#493831" d="M59 92L44 147L57 141L61 147L72 137L81 144L84 94Z" />
      <path
        fill="#6a5141"
        stroke="#9d8a70"
        strokeWidth="1"
        d="M74 50Q111 49 112 111L112 129L96 114Q82 127 55 117L37 124L43 85Q50 54 74 50Z"
      />
      <ellipse fill="#ceb18b" cx="73" cy="90" rx="24" ry="29" />
      <path fill="#eddbb7" d="M53 78Q58 112 82 114L73 117Q53 114 53 78" />
      <path fill="#493b35" d="M88 68Q87 95 108 120L106 95L99 72ZM56 67Q54 97 40 116L43 89Z" />
      <g fill="none" stroke="#845f48" strokeWidth="2.6" strokeLinecap="round">
        {[0, 1, 2].map((i) => (
          <path
            key={i}
            transform={'translate(0 ' + i * 9 + ')'}
            d="M60 82l3 3 3-3m5 0 3 3 3-3m5 0 3 3 2-3"
          />
        ))}
      </g>
      <g className="owlFace">
        <path
          fill="#73584a"
          stroke="#a8997a"
          strokeWidth="1"
          d="M36 20L51 27Q72 15 93 27L109 18L103 42Q114 74 73 80Q30 74 41 42Z"
        />
        <path fill="#dec59e" d="M41 33Q62 32 72 46Q88 30 104 33Q102 55 97 64L72 78L48 64Z" />
        {[57, 87].map((cx) => (
          <g key={cx} transform={'translate(' + cx + ' 52)'}>
            <circle r="15" fill="#594336" />
            <g className="owlEyes">
              <circle r="10.5" fill="#f1b953" />
              <circle r="7.5" fill="#101b24" />
              <circle cx="-3" cy="-3" r="2.5" fill="ivory" />
            </g>
          </g>
        ))}
        <path fill="#bfa27c" d="M40 29L70 44L72 55L59 42ZM103 29L75 44L72 55L85 42Z" />
        <path className="owlThroat" fill="#482417" d="M66 59H78L72 71Z" />
        <path className="owlBill" fill="#d98233" d="M67 60H77L72 70Z" />
        <path fill="#ffbd54" d="M65 60L72 55L79 60L72 68Z" />
      </g>
      <path
        fill="none"
        stroke="#d19a54"
        strokeWidth="3.5"
        strokeLinecap="round"
        d="M59 122q0-9 4-5l1 6q1-9 5-1m11 0q0-9 4-5l1 6q1-9 5-1"
      />
    </svg>
  )
}

export function Wildlife() {
  const night = useSyncExternalStore(subscribeTheme, isNight)
  return (
    <div className="wildlife" aria-hidden="true">
      {!night ? (
        <div className="dayGarden" key="day">
          <DayVisitors />
          {[1, 2, 3].map((n) => (
            <div className={'flight bird flight' + n} key={n}>
              <Swallow />
            </div>
          ))}
          {[1, 2, 3].map((n) => (
            <div className={'flight butterfly flutter' + n} key={n}>
              <Butterfly />
            </div>
          ))}
        </div>
      ) : (
        <div className="nightGarden" key="night">
          <NightVisitors />
          {[1, 2, 3].map((n) => (
            <div className={'flight bat flight' + n} key={n}>
              <Bat />
            </div>
          ))}
          <Owl />
        </div>
      )}
    </div>
  )
}
