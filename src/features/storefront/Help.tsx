import { courses } from '../engagement/service'
import { rows, directory } from '../records/directory'
import { settings } from '../orders/fulfillment'
import { useState } from 'react'
export function Help({ lang, contact }: { lang: number; contact: () => void }) {
  const t = (en: string, si: string, ta: string) => [en, si, ta][lang]
  const [amount, change] = useState(1000)
  const policy = window.BimContent.club.deliveryNote?.[lang]
  const faq = directory.find((x) => x.type === 'faq')
  return (
    <section className="partnerHub">
      <details className="panel" open>
        <summary>
          {t('Delivery and returns', 'බෙදාහැරීම සහ ආපසු යැවීම', 'விநியோகம் மற்றும் திருப்புதல்')}
        </summary>
        <p>
          {t(
            'Choose a date at checkout. Open My orders to track a delivery or request a return after delivery.',
            'ඇණවුම සකසන විට දිනයක් තෝරන්න. මගේ ඇණවුම් තුළින් ගමන් මග බලන්න හෝ ලැබුණු භාණ්ඩයක් ආපසු යැවීමට ඉල්ලන්න.',
            'கட்டணத்தின் போது தேதியைத் தேர்ந்தெடுக்கவும். எனது ஆர்டர்களில் விநியோகத்தைக் கண்காணிக்கலாம் அல்லது பெற்ற பின் திருப்பிக் கொடுக்கக் கோரலாம்.',
          )}
        </p>
        {policy && <p>{policy}</p>}
      </details>
      <details className="panel">
        <summary>
          {t(
            'Privacy and demo terms',
            'පෞද්ගලිකත්වය සහ ආදර්ශ කොන්දේසි',
            'தனியுரிமை மற்றும் மாதிரி விதிமுறைகள்',
          )}
        </summary>
        <p>
          {t(
            'Use sample details only. Records stay in this browser. No real purchases or payments are made.',
            'ආදර්ශ තොරතුරු පමණක් යොදන්න. දත්ත මෙම බ්‍රවුසරයේ පවතී. සැබෑ මිලදී ගැනීම් හෝ ගෙවීම් සිදු නොවේ.',
            'மாதிரித் தகவல்களை மட்டும் பயன்படுத்துங்கள். பதிவுகள் இந்த உலாவியில் இருக்கும். உண்மையான கொள்முதல் அல்லது கட்டணம் இல்லை.',
          )}
        </p>
      </details>
      <details className="panel">
        <summary>{t('Learning centre', 'ඉගෙනුම් මධ්‍යස්ථානය', 'கற்றல் மையம்')}</summary>
        <p>
          {t(
            'Sign in and open your inbox to study and take a quiz.',
            'ඉගෙන ගැනීමට සහ ප්‍රශ්නවලට පිළිතුරු දීමට ගිණුමේ පණිවිඩ විවෘත කරන්න.',
            'பாடங்களுக்கும் வினாடி வினாக்களுக்கும் உள்நுழைந்து செய்திகளைத் திறக்கவும்.',
          )}
        </p>
        {courses()
          .filter((c) => c.published)
          .map((c) => (
            <p key={c.id}>{c.title}</p>
          ))}
      </details>
      <details className="panel">
        <summary>{t('Sample agent earnings', 'ආදර්ශ නියෝජිත ආදායම', 'மாதிரி முகவர் வருவாய்')}</summary>
        <label>
          {t('Eligible sales', 'සුදුසුකම් ලබන අලෙවිය', 'தகுதியான விற்பனை')} · LKR
          <input
            type="number"
            min={0}
            value={amount}
            onChange={(e) => change(Math.max(0, +e.target.value))}
          />
        </label>
        <output>
          {settings().commission}% · LKR {Math.floor((amount * settings().commission) / 100)}
        </output>
      </details>
      {faq &&
        rows(faq)
          .filter((x) => x.status === 'Published')
          .map((x) => (
            <details className="panel" key={x.id}>
              <summary>{x.values[0]}</summary>
              <p>{x.values[1]}</p>
            </details>
          ))}
      <button className="primary" onClick={contact}>
        {t('Contact us', 'අප අමතන්න', 'தொடர்பு கொள்ளுங்கள்')}
      </button>
    </section>
  )
}
