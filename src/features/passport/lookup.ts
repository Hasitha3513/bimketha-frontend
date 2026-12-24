import {
  items,
  openBox,
  L,
  prod,
  c,
  D,
  home,
  getURL,
  s,
  metric,
  list,
  action,
  art,
  qr,
  line,
  day,
  id,
  link,
} from '../explore/club'
import { empty, N, esc, tr, b, addText, money, P, $, dlg } from '../storefront/start'
import { Flash } from '../promotions/flash'
import { gBackLabel } from '../gifting/hamper'
function passport(i?: number) {
  if (i === undefined) i = items()[0]
  if (i === undefined) return openBox(L('passport'), empty())
  const p = prod(i),
    lot = c.lots[i] || D.lot(i)
  if (!p) return home()
  const url = getURL('passport', { batch: lot.code })
  const tag =
    lot.status === 'sample'
      ? s(
          'Demo batch · not authenticated',
          'ආදර්ශ කාණ්ඩයකි · සත්‍යාපනය කර නැත',
          'மாதிரி தொகுதி · சரிபார்க்கப்படவில்லை',
        )
      : lot.status === 'hold'
        ? s('On hold', 'අත්හිටුවා ඇත', 'நிறுத்தப்பட்டது')
        : s('Batch on file', 'කාණ්ඩය ලියාපදිංචියි', 'தொகுதி பதிவாகியுள்ளது')
  metric('passport.' + i)
  openBox(
    L('passport'),
    `<select aria-label="${N()[1]}" onchange="Club.passport(+this.value)">${list(i)}</select>
  <div class="ccRow"><input id="lotCode" placeholder="${s('Enter batch code', 'කාණ්ඩ අංකය', 'தொகுதி எண்')}" maxlength="250">${action(N()[5], "look(document.getElementById('lotCode').value)")}${c.scan && window.BarcodeDetector ? action(art('passport') + s('Scan', 'ස්කෑන්', 'ஸ்கேன்'), 'scan()') : ''}</div>
  <div id="lotNote" role="status"></div><div class="ccTwo ccPassport"><img src="${p.img}" alt=""><div><strong>${esc(lot.code)}</strong>${qr(url)}<small>${s('Scan with your phone camera', 'දුරකථනයෙන් ස්කෑන් කරන්න', 'கைபேசி மூலம் ஸ்கேன் செய்க')}</small></div></div>
  <b>${tag}</b>${line(s('Origin', 'මූලාශ්‍රය', 'தோற்றம்'), tr(lot.origin))}${line(s('Packed', 'ඇසුරුම් කළ දිනය', 'பொதியிட்டது'), esc(lot.packed || '—'))}${line(s('Best before', 'භාවිතයට සුදුසු කාලය', 'பயன்பாட்டு தேதி'), esc(lot.expiry || '—'))}
  ${[s('Ingredients', 'අඩංගු දෑ', 'பொருட்கள்'), s('Storage', 'ගබඩා කිරීම', 'சேமிப்பு'), s('Quality', 'ගුණත්වය', 'தரம்')].map((l, j) => line(l, tr([lot.ingredients, lot.storage, lot.note][j]) || '—')).join('')}
  ${lot.status !== 'hold' && (!lot.expiry || lot.expiry >= day()) ? b(addText() + ' · ' + money(Flash.unit(id(i))), 'add(' + id(i) + ');cart()', 'primary') : ''}`,
  )
}
function look(code: string) {
  if (!code) return passport()
  try {
    code = new URL(code).searchParams.get('batch') || code
  } catch {}
  const i = items().find((i) => (c.lots[i] || D.lot(i)).code.toLowerCase() === code.trim().toLowerCase())
  if (i !== undefined) {
    metric('scan.' + i)
    return passport(i)
  }
  const batch = window.BimLocal?.lookupBatch?.(code)
  if (batch && P[batch.sku]) {
    const state = batch.blocked
      ? s('On hold or expired', 'අත්හිටුවා ඇත හෝ කල් ඉකුත් වී ඇත', 'நிறுத்தப்பட்டது அல்லது காலாவதியானது')
      : s('Released', 'නිකුත් කර ඇත', 'வெளியிடப்பட்டது')
    return openBox(
      L('passport'),
      line(N()[1], esc(tr(P[batch.sku].name))) +
        line(s('Batch', 'කාණ්ඩය', 'தொகுதி'), esc(batch.code)) +
        line(s('Source lot', 'මූලාශ්‍ර කාණ්ඩය', 'மூலத் தொகுதி'), esc(batch.source)) +
        line(s('Best before', 'කල් ඉකුත් වීම', 'சிறந்த பயன்பாட்டு நாள்'), esc(batch.expiry)) +
        '<p>' +
        batch.size +
        ' g · ' +
        state +
        '</p>',
    )
  }
  openBox(
    L('passport'),
    s(
      'No matching batch. Check the printed code.',
      'කාණ්ඩය හමු නොවීය. අංකය පරීක්ෂා කරන්න.',
      'தொகுதி கிடைக்கவில்லை.',
    ) + link('passport'),
  )
}
async function scan() {
  let stream
  const el = $('lotNote')
  try {
    const detector = new BarcodeDetector({ formats: ['qr_code'] })
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
    el.innerHTML = '<video muted playsinline autoplay></video>' + action(gBackLabel(), 'passport()')
    const v = el.querySelector<HTMLVideoElement>('video')!
    v.srcObject = stream
    for (let n = 0; n < 90 && v.isConnected && dlg.open; n++) {
      await new Promise((r) => setTimeout(r, 220))
      if (v.readyState < 2) continue
      const hits = await detector.detect(v)
      if (hits.length && dlg.open && v.isConnected) {
        look(hits[0].rawValue)
        return
      }
    }
  } catch {
  } finally {
    stream?.getTracks().forEach((t) => t.stop())
    el.textContent = s(
      'Use your camera app or enter the printed code.',
      'කැමරාව හෝ අංකය භාවිත කරන්න.',
      'கேமரா அல்லது குறியீட்டைப் பயன்படுத்தவும்.',
    )
  }
}

export { passport, look, scan }
