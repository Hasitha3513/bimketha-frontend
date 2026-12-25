import { BrandSeal } from '../../shared/BrandSeal'
import { requestClosure, requests, exportSelf } from './privacy'
import { visits } from './profiles'
import { customerLabel } from './labels'
import { useState } from 'react'
import { activeUser } from './profiles'
import { balance, orders, paid } from '../orders/fulfillment'
import { availableUnits } from '../inventory/stock'
import {
  alerts,
  toggleAlert,
  credits,
  connections,
  link,
  verifications,
  submitID,
  viewed, historyEnabled, retainHistory,
} from './services'
import { EditorForm } from '../admin/controls'
export type MemberProps = {
  lang: number
  open: (i: number) => void
  price: (i: number) => number
  currency: (x: number) => string
  qr: (s: string) => string
}
export function MemberTools({ lang, open, price, currency, qr }: MemberProps) {
  const user = activeUser(),
    [printId, select] = useState(''), [feedback, report] = useState(''), [history, setHistory] = useState(historyEnabled)
  if (!user) return null
  const t = (en: string, si: string, ta: string) => [en, si, ta][lang]
  const site = window.BimContent,
    b = balance(user.ref),
    stock = availableUnits(site),
    list = orders(user)
  const identity = verifications().find((x) => x.owner === user.ref)
  const itemName = (i: number) => site.products[i]?.name[lang] || site.products[i]?.name[0]
  const cardLabel = t('Gift card','තෑගි කාඩ්පත','பரிசு அட்டை')
  const linkURL = location.origin + '/?ref=' + encodeURIComponent(user.ref)
  const closing = requests().find((x) => x.owner === user.ref)
  function downloadProfile() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(exportSelf(), null, 2)], { type: 'application/json' }),
    )
    a.download = 'BIMKETHA-account.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }
  const receipt = list.find((x) => x.id === printId)
  if (receipt)
    return (
      <section className="partnerHub">
        <article className="memberReceipt">
          <BrandSeal size={56} />
          <h2>{site.brand}</h2>
          <strong>
            {t('Demo invoice', 'ආදර්ශ ඉන්වොයිසිය', 'மாதிரி விலைப்பட்டியல்')} · {receipt.id}
          </strong>
          <p>
            {user.name} · {receipt.at && new Date(receipt.at).toLocaleDateString()}
          </p>
          {Object.entries(receipt.items).map(([sku, n]) => (
            <p key={sku}>
              {receipt.names?.[sku]?.[lang] || receipt.names?.[sku]?.[0] || itemName(+sku)} × {n}
            </p>
          ))}
          <p>
            {t('Delivery', 'බෙදාහැරීම', 'விநியோகம்')} · {currency(receipt.delivery?.fee || 0)}
          </p>
          <p>
            {t('Points', 'ලකුණු', 'புள்ளிகள்')} · {receipt.benefits?.points || 0}
          </p>
          <p>
            {t('Store credit', 'ගිණුමේ මුදල්', 'கடை வரவு')} · {currency(receipt.benefits?.credit || 0)}
          </p>
          {receipt.benefits?.giftCard && <p>{cardLabel} · {receipt.benefits.giftCard.id} · {currency(receipt.benefits.giftCard.amount)}</p>}
          <h3>
            {t('Paid', 'ගෙවූ මුදල', 'செலுத்தியது')} · {currency(receipt.amount)}
          </h3>
        </article>
        <button className="primary" onClick={() => print()}>
          {t('Print invoice', 'මුද්‍රණය', 'அச்சிடுக')}
        </button>
        <button onClick={() => select('')}>{t('Back', 'ආපසු', 'பின்')}</button>
      </section>
    )
  return (
    <section className="partnerHub">
      <label><input type="checkbox" style={{width:18}} checked={history} onChange={e=>{
        retainHistory(e.target.checked,user.ref)
        setHistory(e.target.checked)
      }}/>{t('Remember future product views','ඉදිරියේදී බලන නිෂ්පාදන මතක තබාගන්න','இனி பார்க்கும் பொருட்களை நினைவில் கொள்')}</label>
      <div className="metrics">
        <span>
          {t('Store credit', 'ගිණුමේ මුදල්', 'கடை வரவு')}
          <strong>{currency(b.credit)}</strong>
        </span>
        <span>
          {t('Available points', 'ලකුණු ශේෂය', 'புள்ளிகள்')}
          <strong>{b.available}</strong>
        </span>
      </div>
      <details className="panel" open>
        <summary>
          {t('Payments & invoices', 'ගෙවීම් සහ ඉන්වොයිසි', 'கட்டணங்கள் மற்றும் விலைப்பட்டியல்கள்')}
        </summary>
        {!list.length && <p>{t('No orders yet', 'ඇණවුම් නැත', 'ஆர்டர்கள் இல்லை')}</p>}
        {list.map((o) => (
          <div className="line" key={o.id}>
            <span>
              {o.id} · {currency(o.amount)}
              <small>{o.payment?.reference}</small>
            </span>
            {paid(o) ? (
              <button onClick={() => select(o.id)}>{t('Invoice', 'ඉන්වොයිසිය', 'விலைப்பட்டியல்')}</button>
            ) : (
              <span>
                {o.claim?.state === 'Refunded'
                  ? t('Refunded', 'මුදල් ආපසු දුන්නා', 'திருப்பப்பட்டது')
                  : o.stage === 4
                    ? t('Rejected', 'ප්‍රතික්ෂේප විය', 'நிராகரிக்கப்பட்டது')
                    : t('Under review', 'පරීක්ෂා කරමින්', 'பரிசீலனையில்')}
              </span>
            )}
          </div>
        ))}
        {b.cards.map(c => <p key={c.id}>{c.offer ? t('Personal voucher','පුද්ගලික වවුචරය','தனிப்பட்ட வவுச்சர்')+' · '+c.offer : cardLabel} · {c.id} · {currency(c.amount)}</p>)}
        {credits()
          .filter((c) => c.owner === user.ref)
          .map((c) => (
            <p key={c.id}>
              {c.id} · {currency(c.amount)} · {c.reason}
            </p>
          ))}
      </details>
      <details className="panel">
        <summary>
          {t('Membership & referral link', 'සාමාජිකත්වය සහ යොමු සබැඳිය', 'உறுப்பினர் மற்றும் பரிந்துரை')}
        </summary>
        <h3>
          {b.loyalty >= 1000 ? 'Gold' : b.loyalty >= 250 ? 'Silver' : 'Green'} · {user.ref}
        </h3>
        <p>{t('Loyalty points','පක්ෂපාතිත්ව ලකුණු','விசுவாசப் புள்ளிகள்')} · {b.loyalty} · Green 0 / Silver 250 / Gold 1000</p>
        <progress value={Math.min(1000,Math.max(0,b.loyalty))} max={1000} aria-label={t('Tier progress','මට්ටමේ ප්‍රගතිය','நிலை முன்னேற்றம்')}/>
        <button type="button" onClick={async () => {
          try {
            await navigator.clipboard.writeText(linkURL)
            report(t('Link copied','සබැඳිය පිටපත් කළා','இணைப்பு நகலெடுக்கப்பட்டது'))
          } catch {
            report(t('Copy the link below','පහත සබැඳිය පිටපත් කරන්න','கீழுள்ள இணைப்பை நகலெடுக்கவும்'))
          }
        }}>{t('Copy referral link','යොමු සබැඳිය පිටපත් කරන්න','பரிந்துரை இணைப்பை நகலெடு')}</button>
        <p role="status">{feedback}</p>
        <a href={linkURL}>{linkURL}</a>
        <div style={{ maxWidth: 150 }} dangerouslySetInnerHTML={{ __html: qr(linkURL) }} />
      </details>
      <details className="panel">
        <summary>{t('Recently viewed', 'මෑතකදී බැලූ දෑ', 'சமீபத்தில் பார்த்தவை')}</summary>
        {viewed()
          .filter((i) => site.products[i] && !site.products[i].hidden)
          .map((i) => (
            <div key={i} className="line">
              <button onClick={() => open(i)}>
                {itemName(i)} · {currency(price(i))}
              </button>
            </div>
          ))}
      </details>
      <details className="panel">
        <summary>{t('Product alerts', 'නිෂ්පාදන දැනුම්දීම්', 'பொருள் அறிவிப்புகள்')}</summary>
        {alerts().map((x) => (
          <div key={x.sku} className="line">
            <span>
              {itemName(x.sku)} ·{' '}
              {stock[x.sku]
                ? price(x.sku) < x.price
                  ? t('Price dropped', 'මිල අඩු වී ඇත', 'விலை குறைந்தது')
                  : t('In stock', 'තොග ඇත', 'இருப்பில் உள்ளது')
                : t('Unavailable', 'තොග අවසන්', 'கையிருப்பில்லை')}
            </span>
            <button onClick={() => toggleAlert(x.sku, x.price)}>
              {t('Remove', 'ඉවත් කරන්න', 'நீக்கு')}
            </button>
          </div>
        ))}
      </details>
      <details className="panel">
        <summary>
          {t(
            'Demo identity & linked profiles',
            'ආදර්ශ අනන්‍යතාව සහ සම්බන්ධ ගිණුම්',
            'மாதிரி அடையாளம் மற்றும் கணக்குகள்',
          )}
        </summary>
        <p>
          {t(
            'Local simulation. Never enter a real ID.',
            'ආදර්ශ අංක පමණක් භාවිත කරන්න.',
            'மாதிரி எண்களை மட்டும் பயன்படுத்துங்கள்.',
          )}
        </p>
        {identity && (
          <span className="tag">
            {identity.alias} · {customerLabel(lang)(identity.status)}
          </span>
        )}
        {(!identity || identity.status === 'Declined') && (
          <EditorForm
            lang={lang}
            fields={[['alias', t('Sample ID', 'ආදර්ශ අංකය', 'மாதிரி எண்'), 'text', 'DEMO-01']]}
            submit={(v) => submitID(v.alias)}
            label={t('Submit', 'යවන්න', 'அனுப்பு')}
          />
        )}
        <div className="actions">
          {['Google', 'Facebook'].map((k) => (
            <button key={k} onClick={() => link(k)}>
              {connections().some((x) => x.method === k)
                ? t('Unlink', 'ඉවත් කරන්න', 'நீக்கு')
                : t('Link', 'සම්බන්ධ කරන්න', 'இணை')}{' '}
              · {k}
            </button>
          ))}
        </div>
      </details>
      <details className="panel">
        <summary>
          {t('Privacy & sign-in history', 'පෞද්ගලිකත්වය සහ පිවිසුම්', 'தனியுரிமை மற்றும் உள்நுழைவுகள்')}
        </summary>
        {visits(user.ref).map((v, i) => (
          <p key={i}>
            {v.method} · {new Date(v.at).toLocaleString()}
          </p>
        ))}
        <button onClick={downloadProfile}>
          {t('Download my data', 'මගේ දත්ත බාගන්න', 'எனது தரவைப் பதிவிறக்கு')}
        </button>
        <p>
          {t(
            'Closing disables login and pauses refills after review. Previous records remain in this browser.',
            'අනුමැතියෙන් පසු පිවිසීම හා නැවත ඇණවුම් නවතයි. පැරණි වාර්තා මෙම බ්‍රවුසරයේ පවතී.',
            'அனுமதிக்குப் பின் உள்நுழைவும் சந்தாக்களும் நிறுத்தப்படும். பதிவுகள் இந்த உலாவியில் இருக்கும்.',
          )}
        </p>
        {closing?.state === 'Requested' ? (
          <button onClick={() => requestClosure(true)}>
            {t('Withdraw closure request', 'ඉල්ලීම ඉවත් කරන්න', 'கோரிக்கையைத் திரும்பப் பெறவும்')}
          </button>
        ) : (
          <button onClick={() => requestClosure()}>
            {t('Request account closure', 'ගිණුම වැසීමට ඉල්ලන්න', 'கணக்கை மூடக் கோரவும்')}
          </button>
        )}
      </details>
    </section>
  )
}
