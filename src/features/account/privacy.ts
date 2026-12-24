import { activeUser, customers, session, visits } from './profiles.ts'
import { consent, messages, awards, tickets } from '../engagement/service.ts'
import { plans } from '../community/community.ts'
import { orders, withdrawals, balance } from '../orders/fulfillment.ts'
import { outlets, transfers } from '../partners/network.ts'
import { alerts, viewed, connections } from './services.ts'
import { read, save, perform, ensure } from '../../shared/storage.ts'

type Request = {
  owner: string
  at: number
  state: 'Requested' | 'Closed' | 'Declined' | 'Withdrawn' | 'Reopened'
}
export const requests = () => read<Request[]>('privacyRequests', [])
export function exportSelf() {
  const u = activeUser()
  ensure(u, 'Sign in first.')
  const { ref, name, email, phone, joined } = u
  const own = <T extends { owner: string }>(rows: T[]) => rows.filter((x) => x.owner === ref)
  return {
    profile: { ref, name, email, phone, joined },
    marketing: !!consent()[ref],
    logins: visits(ref),
    connections: connections().map((x) => x.method),
    addresses: u.data.addresses?.value,
    bag: u.data.bag?.value,
    likes: u.data.likes?.value,
    recent: viewed(),
    alerts: alerts(),
    orders: orders(u).map(({ id, stage, amount, at, items, tracking, claim }) => ({
      id,
      stage,
      amount,
      at,
      items,
      tracking,
      status: claim?.state,
    })),
    rewards: balance(ref),
    subscriptions: own(plans()),
    support: own(tickets()),
    certificates: own(awards()),
    requests: own(requests()),
    inbox: messages()
      .filter((m) => m.recipients.includes(ref))
      .map((m) => ({ body: m.body, at: m.at })),
  }
}
export function requestClosure(withdraw = false) {
  const ref = activeUser()?.ref
  ensure(ref, 'Sign in first.')
  const existing = requests().find((x) => x.owner === ref)
  ensure((existing?.state === 'Requested') === withdraw, 'Refresh the account.')
  perform(
    'Account closure',
    ref,
    () =>
      save('privacyRequests', [
        { owner: ref, at: Date.now(), state: withdraw ? 'Withdrawn' : 'Requested' },
        ...requests(),
      ]),
    ref,
  )
}
export function reviewClosure(ref: string, state: 'Closed' | 'Declined' | 'Reopened') {
  const user = customers().find((x) => x.ref === ref)
  const last = requests().find((x) => x.owner === ref)
  ensure(user && last?.state === (state === 'Reopened' ? 'Closed' : 'Requested'), 'No matching request.')
  const closing = state === 'Closed'
  if (closing) {
    ensure(
      !orders(user).some(
        (o) =>
          (o.stage < 3 && o.cancellation?.status !== 'Cancelled') ||
          ['Requested', 'Approved'].includes(o.claim?.state || ''),
      ),
      'Resolve open orders and returns first.',
    )
    ensure(
      !outlets().some((o) => o.owner === ref && o.active) &&
        !transfers().some((t) => t.owner === ref && !['Received', 'Declined'].includes(t.state)) &&
        !withdrawals().some((w) => w.owner === ref && w.status === 'Pending'),
      'Resolve pending transfers, outlets and payouts first.',
    )
  }
  perform('Account · ' + state, ref, () => {
    save('privacyRequests', [{ owner: ref, at: Date.now(), state }, ...requests()])
    if (state !== 'Declined') save('disabled.' + ref, closing)
    if (closing) {
      save('consent', { ...consent(), [ref]: false })
      save('devices.' + ref, [])
      save(
        'plans',
        plans().map((p) => (p.owner === ref ? { ...p, status: 'paused' } : p)),
      )
    }
  })
  if (closing && session()?.scope === ref) save('session', null)
}
