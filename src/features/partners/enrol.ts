import { t, show, N, icon, b, lang, get, $, dlg, toast } from '../storefront/start'
import { Member } from '../account/membership'
import { isPreview } from '../storefront/sections'
import { Club } from '../explore/club'
import { BK } from '../storefront/core'
const places = () => [
  [t('Colombo', 'කොළඹ', 'கொழும்பு')],
  [t('Kandy', 'මහනුවර', 'கண்டி')],
  [t('Galle', 'ගාල්ල', 'காலி')],
]
function outlets() {
  show(
    N()[3],
    `<div class="stack"><p>${t('Demo locations only. Select a town to preview collection hours.', 'ආදර්ශ ස්ථාන පමණි. විවෘත වේලාවන් බැලීමට නගරයක් තෝරන්න.', 'மாதிரி இடங்கள் மட்டும். திறந்திருக்கும் நேரம் அறிய நகரத்தைத் தேர்ந்தெடுங்கள்.')}</p>${places()
      .map(
        (c, i) =>
          `<details><summary>${icon('pin')} ${c}</summary><p>${t('Daily', 'දිනපතා', 'தினமும்')} · ${['09:00 – 18:00', '09:30 – 17:30', '10:00 – 18:00'][i]}</p></details>`,
      )
      .join('')}</div>`,
  )
}
const roles = () => [
  t('Marketing agent', 'අලෙවි නියෝජිත', 'விற்பனை முகவர்'),
  t('Franchise partner', 'ෆ්‍රැන්චයිස් හවුල්කරු', 'உரிமக் கூட்டாளர்'),
  t('Wholesale', 'තොග වෙළඳාම', 'மொத்த விற்பனை'),
]
function partners() {
  show(
    N()[4],
    `<div class="stack">${roles()
      .map(
        (role, i) =>
          `<details><summary>${role}</summary><p>${[t('Share products and earn commission on eligible sales.', 'නිෂ්පාදන හඳුන්වාදී සුදුසුකම් ලත් අලෙවි සඳහා කොමිස් ලබන්න.', 'பொருட்களை அறிமுகப்படுத்தி தகுதியான விற்பனைக்கு கமிஷன் பெறுங்கள்.'), t('Apply to operate an approved BIM KETHA outlet.', 'BIM KETHA අලෙවිසැලක් සඳහා අයදුම් කරන්න.', 'BIM KETHA கடையை நடத்த விண்ணப்பிக்கவும்.'), t('Request a quote for a business order.', 'ව්‍යාපාරික ඇණවුමකට මිල ගණන් ඉල්ලන්න.', 'வணிக ஆர்டருக்கு விலை கோரவும்.')][i]}</p>${b(t('Try application', 'ආදර්ශ අයදුම්පත', 'மாதிரி விண்ணப்பம்'), 'applyFor(' + i + ')', 'filter wide')}</details>`,
      )
      .join('')}</div>`,
  )
}
function partnerWorkspace() {
  if (Member.block('partner', partnerWorkspace) || isPreview) return
  show(N()[4], '<div id="partnerView"></div>')
  window.BimViews.partner(applyFor, Club.qr, lang)
}
function applyFor(i: number) {
  if (Member.block('partner', () => applyFor(i))) return
  if (get('applications', []).some((x) => x.role === i)) return partnerWorkspace()
  show(
    roles()[i],
    `<div class="stack"><label>${t('Business name or alias', 'ව්‍යාපාර නාමය', 'வணிகப் பெயர்')}<input id="partnerName" maxlength="90" required></label><select id="city">${places()
      .map((x) => '<option>' + x + '</option>')
      .join(
        '',
      )}</select>${b(t('Submit sample', 'ආදර්ශය යවන්න', 'மாதிரியை அனுப்புக'), 'submitPartner(' + i + ')', 'primary')}</div>`,
  )
}
async function submitPartner(i: number) {
  if (Member.block('partner', () => applyFor(i))) return
  const city = $('city'),
    btn = city?.nextElementSibling
  if (!(btn instanceof HTMLButtonElement) || btn.disabled || isPreview) return
  btn.disabled = true
  if (!(await Member.verify()) || !city.isConnected || !dlg.open) {
    btn.disabled = false
    return
  }
  const field = $('partnerName')
  if (!field.reportValidity() || !field.value.trim()) {
    btn.disabled = false
    return
  }
  let a = get('applications', [])
  if (a.some((x) => x.role === i)) return partnerWorkspace()
  a.push({ role: i, city: $('city').selectedIndex, business: field.value.trim() })
  if (!(await BK.write('applications', a))) {
    btn.disabled = false
    return toast(t('Storage unavailable', 'ගබඩා ඉඩ නැහැ', 'சேமிக்க இடமில்லை'))
  }
  partnerWorkspace()
}

export { places, outlets, roles, partners, partnerWorkspace, applyFor, submitPartner }
