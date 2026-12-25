import { activeUser, customers, inactive } from './profiles.ts'
import { ensure, integer, perform, read, save, uid } from '../../shared/storage.ts'
type Credit = { owner: string; amount: number; reason: string; at: number; id: string }
export const credits = () => read<Credit[]>('credits', [])
export function issueCredit(owner: string, amount: number, reason: string) {
  ensure(
    customers().some((x) => x.ref === owner) && integer(amount) && reason.trim(),
    'Check member, credit and reason.',
  )
  const id = uid('GC')
  perform('Gift credit', id, () =>
    save('credits', [{ owner, amount, reason, at: Date.now(), id }, ...credits()]),
  )
  return id
}
export const memberKey = (key: string) => key + '.' + (activeUser()?.ref || 'guest')
export const viewed = () => read<number[]>(memberKey('recent'), [])
export const historyEnabled = () => read(memberKey('keepRecent'), true)
export function retainHistory(enabled: boolean, owner: string) {
  ensure(activeUser()?.ref === owner, 'Sign in again')
  perform('History preference', String(enabled), () => save(memberKey('keepRecent'), enabled), owner)
}
export function remember(sku: number) {
  if (historyEnabled() && !window.BimContent.products[sku]?.hidden)
    save(memberKey('recent'), [sku, ...viewed().filter((x) => x !== sku)].slice(0, 8))
}
type Alert = { sku: number; price: number }
export const alerts = () => read<Alert[]>(memberKey('alerts'), [])
export function toggleAlert(sku: number, price: number) {
  ensure(activeUser() && integer(price, 0) && window.BimContent.products[sku], 'Check product and price.')
  const rest = alerts().filter((x) => x.sku !== sku)
  save(memberKey('alerts'), rest.length === alerts().length ? [{ sku, price }, ...rest] : rest)
}
type Link = { method: string; at: number }
export const connections = () => read<Link[]>(memberKey('linked'), [])
export function link(method: string) {
  ensure(activeUser() && ['Google', 'Facebook'].includes(method), 'Choose a demo provider.')
  const list = connections(),
    seen = list.some((x) => x.method === method)
  perform(
    'Demo profile ' + (seen ? 'disconnected' : 'connected'),
    method,
    () =>
      save(
        memberKey('linked'),
        seen ? list.filter((x) => x.method !== method) : [...list, { method, at: Date.now() }],
      ),
    activeUser()!.ref,
  )
}
type Identity = { owner: string; alias: string; status: string }
export const verifications = () => read<Identity[]>('verifications', [])
export function submitID(alias: string) {
  const owner = activeUser()?.ref,
    list = verifications()
  ensure(
    owner &&
      /^DEMO-[a-z0-9-]{2,24}$/i.test(alias) &&
      !list.some((x) => x.owner === owner && x.status !== 'Declined'),
    'Use a sample ID such as DEMO-01.',
  )
  perform(
    'Demo identity request',
    owner,
    () =>
      save('verifications', [
        { owner, alias, status: 'Pending' },
        ...list.filter((x) => x.owner !== owner),
      ]),
    owner,
  )
}
export function verifyID(owner: string, accept: boolean) {
  const list = verifications(),
    record = list.find((x) => x.owner === owner)
  ensure(record?.status === 'Pending', 'Review closed.')
  record.status = accept ? 'Verified' : 'Declined'
  perform('Identity ' + record.status, owner, () => save('verifications', list))
}

type GiftCard = { offer?: string; owner: string; id: string; amount: number; at: number }
export const giftCards = () => read<GiftCard[]>('giftCards', [])
export function issueGiftCard(owner: string, code: string, amount: number, offer?: string) {
  const id = code.trim().toUpperCase()
  ensure(/^DEMO-[A-Z0-9-]{2,24}$/.test(id) && integer(amount) &&
    customers().some(u => u.ref === owner && !inactive(owner)), 'Select an active member, DEMO- code and whole amount.')
  if (offer !== undefined) ensure(offer.trim() && offer.length <= 120 && read<Record<string,boolean>>('consent',{})[owner],
    'Choose an opted-in member and enter a sample offer of up to 120 characters.')
  perform(offer ? 'Issue demo voucher' : 'Issue demo gift card', id, () => {
    const cards = giftCards()
    ensure(!cards.some(c => c.id === id), 'Gift card reference already issued.')
    save('giftCards', [{ ...(offer ? {offer:offer.trim()} : {}), owner, id, amount, at: Date.now() }, ...cards])
  })
}
