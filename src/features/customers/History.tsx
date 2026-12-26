import { localTime } from '../operations/settings'
import { timeline } from './timeline'
export function History({ owner }: { owner: string }) {
  const { wallet, memberships, support, events } = timeline(owner)
  return (
    <section className="panel">
      <h2>Customer 360 · {owner}</h2>
      <p>
        Loyalty {wallet.loyalty} · referral {wallet.referrals} · credit {wallet.credit}
      </p>
      {memberships.map((m, i) => (
        <p key={i}>
          <a href="#applications">{['Agent', 'Franchise', 'Trade'][m.role]}</a> · {m.state}
        </p>
      ))}
      {support.map((t) => (
        <p key={t.id}>
          <a href="#engagement">{t.id}</a> · {t.subject} · {t.status}
        </p>
      ))}
      {events.map((e) => (
        <p key={e.page + e.id}>
          <a href={'#' + e.page + (e.page === 'orders' ? '?entry=' + encodeURIComponent(e.id) : '')}>
            {e.id}
          </a>{' '}
          · {localTime(e.at)} · {e.detail}
        </p>
      ))}
      {!events.length && <p>No orders or receipts.</p>}
    </section>
  )
}
