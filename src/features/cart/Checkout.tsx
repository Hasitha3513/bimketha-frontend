import {enabled} from '../engagement/templates'
import {activeUser} from '../account/profiles'
import {calendar,coupon} from '../promotions/coupons'
import {handoffs} from '../partners/agent'
import {pickupSites} from '../delivery/routes'
import { useState } from 'react'
import { uid } from '../../shared/storage'
import { balance, type Payment } from '../orders/fulfillment'
import { upload } from '../../shared/media'

type Submission = {
  address: string
  date: string
  slot: string
  fee: number
  pickup: boolean
  pickupSite:string
  save: boolean
  payment: Payment
  cardId: string
  cardAmount: number
  credit: number
  redeem: number
  coupon?:string
  saving?:number
  assist?:string
  referral: string
}
export interface CheckoutProps {
  basket?:Record<string,number>
  subtotal?:number
  lang: number
  referral?: string
  addresses: string[]
  slots: string[]
  earliest: string
  zone: string
  total: number
  fee: number
  delivery: boolean
  allowPickup?: boolean
  currency: (amount: number) => string
  submit: (data: Submission) => Promise<boolean>
}
export function Checkout(p: CheckoutProps) {
  const t = (en: string, si: string, ta: string) => [en, si, ta][p.lang]
  const [pickup, pick] = useState(false),
    [bank, transfer] = useState(false),
    [points, setPoints] = useState(0)
  const [ref] = useState(() => uid('BANK')),
    [error, show] = useState(''),
    [busy, wait] = useState(false)
  const [credit, setCredit] = useState(0),
    [decline, simulate] = useState(false)
  const [cardId, chooseCard] = useState('')
  const [code,apply]=useState('')
  const original=p.subtotal??p.total
  const promo=p.basket&&code?coupon(code,p.basket,original,original-p.total):undefined
  const net=promo?original-promo.discount:p.total
  const account = balance()
  const cards = account.cards.filter(c => c.amount > 0)
  const available = account.credit
  const cardAmount = Math.min(cards.find(c => c.id === cardId)?.amount || 0, net - points - credit)
  const fee = pickup ? 0 : p.fee,
    max = Math.max(0, Math.min(net, account.available))
  const fail = t(
    'Review your order and retry.',
    'ඇණවුම පරීක්ෂා කර නැවත උත්සාහ කරන්න.',
    'ஆர்டரைச் சரிபார்த்து மீண்டும் முயலவும்.',
  )
  return (
    <form
      className="ccStack"
      onSubmit={async (e) => {
        e.preventDefault()
        const form = e.currentTarget,
          d = new FormData(form),
          text = (k: string) => String(d.get(k) || '').trim()
        if (busy) return
        wait(true)
        show('')
        try {
          if (decline && !bank) {
            simulate(false)
            throw Error(
              t(
                'Demo payment declined. Your bag is saved. Try again.',
                'ආදර්ශ ගෙවීම අසාර්ථකයි. මල්ල සුරක්ෂිතයි. නැවත උත්සාහ කරන්න.',
                'மாதிரி கட்டணம் தோல்வி. பை சேமிக்கப்பட்டது. மீண்டும் முயலவும்.',
              ),
            )
          }
          const address = pickup ? p.zone : text('street')
          if (!pickup && p.delivery && address.length < 4) throw Error(fail)
          const payment: Payment = bank
            ? { method: 'Transfer', reference: text('reference') }
            : { method: 'Online' }
          if (bank && !/^[a-z0-9-]{4,40}$/i.test(text('reference')))
            throw Error(t('Check the demo bank reference.', 'ආදර්ශ බැංකු යොමුව පරීක්ෂා කරන්න.', 'மாதிரி வங்கி குறிப்பைச் சரிபார்க்கவும்.'))
          const file = d.get('slip')
          if (bank && file instanceof File && file.size)
            payment.slip = ((await upload(file)) as { id: string }).id
          if (
            form.isConnected &&
            !(await p.submit({
              payment,
              cardId,
              cardAmount,
              credit,
              address,
              date: text('date'),
              slot: text('slot'),
              fee,
              pickup,
              pickupSite:pickup?text('pickupSite'):'',
              save: d.has('keep'),
              redeem: points,
              coupon:promo?.label,saving:promo?.discount,
              assist:text('assist')||undefined,
              referral: text('referral'),
            }))
          )
            show(fail)
        } catch (e) {
          show((e as Error).message || fail)
        } finally {
          wait(false)
        }
      }}
    >
      {p.delivery && p.allowPickup !== false && (
        <label>
          {t('Delivery', 'බෙදාහැරීම', 'விநியோகம்')}
          <select value={pickup ? 'collect' : 'home'} onChange={(e) => pick(e.target.value === 'collect')}>
            <option value="home">{t('Home delivery', 'නිවසට ගෙන්වා ගන්න', 'வீட்டு விநியோகம்')}</option>
            <option value="collect">{t('Collect in store', 'වෙළඳසැලෙන් ලබාගන්න', 'கடையில் பெறுக')}</option>
          </select>
        </label>
      )}
      {p.delivery && (
        <>
          {pickup ? (
            <><p>{p.zone}</p>{!!pickupSites().length&&<label>{t('Collection location · demo','ලබාගන්නා ස්ථානය · ආදර්ශ','பெறும் இடம் · மாதிரி')}
              <select name="pickupSite"><option value="">HQ</option>{pickupSites().map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></label>}</>
          ) : (
            <>
              <label>
                {t('Delivery address', 'බෙදාහැරීමේ ලිපිනය', 'விநியோக முகவரி')}
                <input
                  name="street"
                  required
                  minLength={4}
                  maxLength={150}
                  defaultValue={p.addresses[0] || ''}
                  list="book"
                />
              </label>
              <datalist id="book">
                {p.addresses.map((a) => (
                  <option key={a} value={a} />
                ))}
              </datalist>
              {p.addresses.length < 8 && (
                <label className="ccRow">
                  <input type="checkbox" name="keep" />
                  {t('Save address', 'ලිපිනය සුරකින්න', 'முகவரியைச் சேமி')}
                </label>
              )}
            </>
          )}
          <div className="ccRow">
            <label>
              {t('Preferred delivery date', 'දිනය', 'தேதி')}
              <input type="date" name="date" min={p.earliest} defaultValue={p.earliest} required />
            </label>
            {!!p.slots.length && (
              <label>
                {t('Time slot', 'වේලාව', 'நேரம்')}
                <select name="slot">
                  {p.slots.map((s, i) => (
                    <option key={i}>{s}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </>
      )}
      <label>
        {t('Payment method', 'ගෙවීමේ ක්‍රමය', 'கட்டண முறை')}
        <select
          id="pay"
          value={bank ? 'bank' : 'online'}
          onChange={(e) => transfer(e.target.value === 'bank')}
        >
          <option value="online">{t('Online payment', 'මාර්ගගත ගෙවීම', 'இணையக் கட்டணம்')}</option>
          <option value="bank">{t('Bank transfer', 'බැංකු හුවමාරුව', 'வங்கிப் பரிமாற்றம்')}</option>
        </select>
      </label>
      {bank && (
        <>
          <label>
            {t('Sample bank reference', 'ආදර්ශ බැංකු යොමුව', 'மாதிரி வங்கி குறிப்பு')}
            <input name="reference" pattern="(?:[A-Za-z0-9]|-){4,40}" defaultValue={ref} required minLength={4} maxLength={40} />
          </label>
          <label>
            {t('Sample slip image · optional', 'ආදර්ශ රිසිට්පත · අවශ්‍ය නම්', 'மாதிரி ரசீது · விருப்பம்')}
            <input name="slip" type="file" accept="image/png,image/jpeg,image/webp" />
          </label>
        </>
      )}
      {p.basket&&enabled(activeUser()?.ref||'')&&calendar().some(c=>c.active)&&<label>{t('Coupon · best offer only','කූපනය · හොඳම වට්ටම පමණි','கூப்பன் · சிறந்த சலுகை மட்டும்')}
        <input value={code} onChange={e=>{apply(e.target.value);setPoints(0);setCredit(0)}}/>
        {code&&<span role="status">{promo?p.currency(promo.discount):t('Not eligible or a better offer applies','අදාළ නැත හෝ වඩා හොඳ වට්ටමක් ඇත','தகுதியில்லை அல்லது சிறந்த சலுகை உள்ளது')}</span>}
      </label>}
      {!!handoffs().length&&<label>{t('Confirm assisted order and enter agent ID below','සහාය තහවුරු කර නියෝජිත අංකය ඇතුළත් කරන්න','உதவியை உறுதிசெய்து முகவர் எண்ணை இடவும்')}
          <select name="assist"><option value="">—</option>{handoffs().map(r=><option key={r.id} value={r.id}>{r.agent} · SKU {r.sku+1} × {r.qty}</option>)}</select></label>}
        <label>
        {t(
          'Agent or referral ID · optional',
          'නියෝජිත හෝ යොමු අංකය · අවශ්‍ය නම්',
          'முகவர் அல்லது பரிந்துரை எண் · விருப்பம்',
        )}
        <input
          name="referral"
          maxLength={36}
          defaultValue={p.referral || ''}
        />
      </label>
      {!bank && (
        <details>
          <summary>{t('Test payment options', 'ගෙවීම පරීක්ෂා කරන්න', 'கட்டணச் சோதனை')}</summary>
          <label className="ccRow">
            <input type="checkbox" checked={decline} onChange={(e) => simulate(e.target.checked)} />
            {t('Decline next attempt', 'ඊළඟ උත්සාහය අසාර්ථක කරන්න', 'அடுத்த முயற்சியை நிராகரி')}
          </label>
        </details>
      )}
      {available > 0 && (
        <label>
          {t('Use store credit', 'ගිණුමේ මුදල් භාවිතය', 'கடை வரவைப் பயன்படுத்து')} · {p.currency(available)}
          <input
            type="number"
            min={0}
            max={Math.max(0, Math.min(available, net - points))}
            value={credit}
            onChange={(e) => setCredit(Math.max(0, Math.min(available, net - points, +e.target.value)))}
          />
        </label>
      )}
      {max > 0 && (
        <label>
          {t('Redeem points', 'ලකුණු භාවිත කරන්න', 'புள்ளிகளைப் பயன்படுத்தவும்')} · {max}
          <input
            type="number"
            min={0}
            max={max}
            value={points}
            onChange={(e) => {
              const next = Math.min(max, Math.max(0, +e.target.value))
              setPoints(next)
              setCredit(Math.min(credit, net - next))
            }}
          />
        </label>
      )}
      <div className="row">
        <span>{t('Delivery', 'බෙදාහැරීම', 'விநியோகம்')}</span>
        {p.currency(fee)}
      </div>
      {!!cards.length && <label>
        {t('Demo gift card','ආදර්ශ තෑගි කාඩ්පත','மாதிரி பரிசு அட்டை')}
        <select value={cardId} onChange={e => chooseCard(e.target.value)}>
          <option value="">{t('Do not use','භාවිත නොකරන්න','பயன்படுத்த வேண்டாம்')}</option>
          {cards.map(c => <option key={c.id} value={c.id}>{c.offer ? t('Voucher','වවුචරය','வவுச்சர்')+' · ' : ''}{c.id} · {p.currency(c.amount)}</option>)}
        </select>
        {cardAmount > 0 && <output>− {p.currency(cardAmount)}</output>}
      </label>}
      <div className="row total" aria-live="polite">
        <strong>{t('Total', 'මුළු මුදල', 'மொத்தம்')}</strong>
        <strong>{p.currency(net + fee - points - credit - cardAmount)}</strong>
      </div>
      {error && <p role="alert">{error}</p>}
      <button className="primary wide" disabled={busy}>
        {t('Place demo order', 'ආදර්ශ ඇණවුම යවන්න', 'மாதிரி ஆர்டர் செய்க')}
      </button>
    </form>
  )
}
