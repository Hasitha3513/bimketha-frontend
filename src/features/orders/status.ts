import type { Order } from './fulfillment.ts'

const labels = {
  review: ['Payment under review', 'ගෙවීම පරීක්ෂා කරමින්', 'கட்டணம் ஆய்வில்'],
  correction: ['Payment correction requested', 'ගෙවීම් විස්තර නිවැරදි කරන්න', 'கட்டண விவரங்களைத் திருத்தவும்'],
  rejected: ['Payment rejected', 'ගෙවීම ප්‍රතික්ෂේප විය', 'கட்டணம் நிராகரிக்கப்பட்டது'],
  confirmed: ['Payment confirmed', 'ගෙවීම තහවුරු කළා', 'கட்டணம் உறுதி செய்யப்பட்டது'],
  cancelled: ['Cancelled', 'අවලංගු කළා', 'ரத்து செய்யப்பட்டது'],
  pending: ['Cancellation under review', 'අවලංගු කිරීම සලකා බලමින්', 'ரத்து கோரிக்கை பரிசீலனையில்'],
  declined: ['Cancellation declined', 'අවලංගු කිරීම ප්‍රතික්ෂේප විය', 'ரத்து கோரிக்கை நிராகரிக்கப்பட்டது'],
  refunded: ['Refunded', 'මුදල් ආපසු දුන්නා', 'திருப்பப்பட்டது'],
} as const

// A cancelled paid order still has a refund. A declined cancellation
// leaves the original payment and delivery stage intact.
export function orderStatus(o: Order, lang = 0) {
  const text = (key: keyof typeof labels) => labels[key][lang] ?? labels[key][0]
  const cancelled = o.cancellation?.status === 'Cancelled'
  const cancellation = cancelled ? text('cancelled') :
    o.cancellation?.status === 'Pending' ? text('pending') :
    o.cancellation?.status === 'Declined' ? text('declined') : ''
  const refunded = o.claim?.state === 'Refunded'
  const payment = refunded ? text('refunded') : cancelled ? text('cancelled') :
    o.stage === 4 ? text('rejected') : o.stage === 0 ?
      text(o.payment?.correction ? 'correction' : 'review') : text('confirmed')
  return { cancelled, cancellation, refunded, payment,
    summary: cancellation && cancellation !== payment ? cancellation + ' · ' + payment : payment }
}
