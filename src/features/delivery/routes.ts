import { staff } from '../admin/assignments.ts'
import { outlets } from '../partners/directory.ts'
import { inactive } from '../account/profiles.ts'
import { ensure, integer, read, perform, save } from '../../shared/storage.ts'
type Carrier = { name: string; outlet: string; rate: number; active: boolean }
export const carriers = () => read<Carrier[]>('localCouriers', [])
export const pickupSites = () =>
  outlets().filter((o) => o.active && !inactive(o.owner) && read<string[]>('pickupSites', []).includes(o.id))
export function pickupSite(id: string, on: boolean) {
  const list = read<string[]>('pickupSites', [])
  ensure(
    staff() === undefined && outlets().some((o) => o.id === id && o.active) && list.includes(id) !== on,
    'Check collection location.',
  )
  perform('Demo collection location', id, () =>
    save('pickupSites', on ? [...list, id] : list.filter((s) => s !== id)),
  )
}
export function carrier(name: string, outlet: string, rate: number, active: boolean) {
  name = name.trim()
  const rows = carriers(),
    old = rows.find((c) => c.name.toLowerCase() === name.toLowerCase())
  ensure(
    staff() === undefined &&
      name &&
      integer(rate, 0) &&
      (outlet === 'HQ' || outlets().some((o) => o.id === outlet && o.active)),
    'Check courier details.',
  )
  ensure(!old || old.active !== active, 'Duplicate carrier.')
  perform('Local courier', name, () =>
    save('localCouriers', [{ name, outlet, rate, active }, ...rows.filter((r) => r !== old)]),
  )
}
