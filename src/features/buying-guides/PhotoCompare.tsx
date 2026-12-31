import { useRef, useState, useEffect } from 'react'
import { ChevronDown, Columns2, X, ZoomIn } from 'lucide-react'
import { words } from './model'
import type { Example } from './photos'
import './photos.css'

type Props = { examples: Example[]; lang: number; tea: boolean; first?: number }
export function startingPair({ examples, first = 0, tea }: Props) {
  const a = first >= 0 && first < examples.length ? first : 0
  const b = tea && a === 0 && examples.length > 2 ? 2 : a === 0 ? 1 : 0
  return [a, b]
}
function Picture({ item }: { item: Example }) {
  return <img src={item.src} alt={item.label} className={item.tray ? 'bgTray' : undefined} />
}
export function CompareLink(props: Props & { open: () => void }) {
  const say = words(props.lang)
  return <button className="bgPeek" onClick={props.open} type="button">
    <span aria-hidden="true">{startingPair(props).map(i => <Picture item={props.examples[i]} key={i} />)}</span>
    {say(props.tea
      ? ['Compare tea photos', 'තේ ඡායාරූප සසඳන්න', 'தேயிலைப் படங்களை ஒப்பிடுக']
      : ['Compare photos', 'ඡායාරූප සසඳන්න', 'படங்களை ஒப்பிடுக'])}
    <Columns2 aria-hidden="true" />
  </button>
}

function Source({ item }: { item: Example }) {
  const credit = item.credit
  if (!credit) return null
  return <div className="bgCredit">
    <a href={credit.url} target="_blank" rel="noopener noreferrer">{credit.title}</a>
    {' · '}{credit.author}{' · '}
    <a href={credit.licenseUrl} target="_blank" rel="noopener noreferrer">{credit.license}</a>
  </div>
}

export function PhotoCompare(props: Props & { savedPair?: number[]; remember: (data: {pair:number[]}) => void }) {
  const { examples, lang, tea } = props
  const say = words(lang)
  const [pair, select] = useState<number[]>(() => {
    const pair = props.savedPair ?? history.state?.pair
    return Array.isArray(pair) && pair.length === 2 && pair[0] !== pair[1] &&
      pair.every(i => Number.isInteger(i) && examples[i]) ? pair : startingPair(props)
  })
  const [large, setLarge] = useState<Example>()
  const zoom = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (large && zoom.current && !zoom.current.open) zoom.current.showModal()
  }, [large])
  const choose = (side: number, index: number) => {
    const next = pair.slice()
    if (next[1 - side] === index) next[1 - side] = next[side]
    next[side] = index
    props.remember({pair:next})
    select(next)
  }
  const close = say(['Close photo', 'ඡායාරූපය වසන්න', 'படத்தை மூடுக'])
  const enlarge = say(['Enlarge', 'ලොකු කර බලන්න', 'பெரிதாக்கு'])
  return <section className="bgCompare">
    <h3>{say(['Compare side by side', 'එක ළඟ තබා සසඳන්න', 'அருகருகே ஒப்பிடுங்கள்'])}</h3>
    <div className="bgPair">
      {pair.map((index, side) => {
        const item = examples[index]
        return <div className="bgSample" key={side}>
          {examples.length > 2 ? <div className="bgSamplePicker">
            <select aria-label={side
              ? say(['Right sample', 'දකුණු සාම්පලය', 'வலது மாதிரி'])
              : say(['Left sample', 'වම් සාම්පලය', 'இடது மாதிரி'])}
              value={index} onChange={event => choose(side, Number(event.currentTarget.value))}>
              {examples.map((example, i) => <option key={i} value={i}>{example.label}</option>)}
            </select>
            <ChevronDown aria-hidden="true" />
          </div> : <strong className="bgSampleTitle">{item.label}</strong>}
          <button type="button" className="bgSamplePhoto" aria-haspopup="dialog"
            aria-label={enlarge + ' · ' + item.label} onClick={() => setLarge(item)}>
            <Picture item={item} />
            <span><ZoomIn aria-hidden="true" /></span>
          </button>
          <div className="bgSampleText" aria-live="polite">
            {item.subtitle && <b>{item.subtitle}</b>}
            <p>{item.tip}</p>
          </div>
        </div>
      })}
    </div>
    <p className="bgCaution">{say(tea
      ? ['Reference photos at different scales. Compare the leaf shapes. A photo cannot confirm grade, purity or added colour.',
        'මේ විවිධ පරිමාණවලින් ගත් නිදර්ශන ඡායාරූපයි. දලුවේ හැඩය සසඳන්න. ඡායාරූපයෙන් පමණක් ශ්‍රේණිය, පිරිසිදු බව හෝ වර්ණක යෙදූ බව තහවුරු කළ නොහැකියි.',
        'படங்களின் அளவுகள் வேறுபடும். இலை வடிவங்களை ஒப்பிடுங்கள். படத்தால் மட்டும் தரம், தூய்மை அல்லது சாயம் சேர்த்ததை உறுதிப்படுத்த முடியாது.']
      : ['Photos are examples. Check the product label for the exact contents.',
        'මේ නිදර්ශන ඡායාරූපයි. අඩංගු දේ නිවැරදිව දැනගන්න නිෂ්පාදනයේ ලේබලය බලන්න.',
        'இவை மாதிரிப் படங்கள். சரியான உள்ளடக்கத்தைப் பொருளின் பொதியில் பாருங்கள்.'])}</p>
    {examples.some(item => item.credit) && <details className="bgCredits">
      <summary>{say(['Photo credits', 'ඡායාරූප මූලාශ්‍ර', 'படங்களின் ஆதாரங்கள்'])}</summary>
      {examples.map((item, i) => item.credit && <div key={i}><b>{item.label}</b><Source item={item} /></div>)}
      <p>{say(['Wikimedia Commons images resized or cropped for display and converted to WebP. Original licences apply.',
        'Wikimedia Commons ඡායාරූප පෙන්වීමට ගැළපෙන ලෙස ප්‍රමාණය සකසා හෝ කොටසක් තෝරා WebP ලෙස සුරකින ලදී. මුල් බලපත්‍ර අදාළයි.',
        'Wikimedia Commons படங்கள் அளவு மாற்றப்பட்டு அல்லது வெட்டப்பட்டு WebP ஆக மாற்றப்பட்டன. அசல் உரிமங்கள் பொருந்தும்.'])}</p>
    </details>}
    <dialog className="bgZoom" ref={zoom} onClose={() => setLarge(undefined)} aria-label={large?.label} onClick={event => {
      if (event.target === zoom.current) zoom.current.close()
    }}>
      {large && <div>
        <div className="bgZoomHead">
          <strong>{large.label}</strong>
          <button type="button" aria-label={close} onClick={() => zoom.current?.close()}><X /></button>
        </div>
        <Picture item={large} />
        <p>{large.tip}</p>
        <Source item={large} />
      </div>}
    </dialog>
  </section>
}
