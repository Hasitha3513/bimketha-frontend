import { staff } from '../admin/assignments.ts'
import { customers } from '../account/profiles.ts'
import { leads } from '../partners/network.ts'
import { read, save, perform, ensure, today, uid } from '../../shared/storage.ts'
import { validDate } from '../operations/authority.ts'
type Lead = ReturnType<typeof leads>[number]
const hq = () => ensure(staff() === undefined, 'Head office required.')
const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ')
export function issues() {
  hq()
  return customers().flatMap((c) => {
    const list = leads(c.ref)
    return list.flatMap((l, i) => {
      const same = list.slice(0, i).find((x) => normalize(x.name) === normalize(l.name))
      const error = !l.name.trim()
        ? 'Missing name'
        : !validDate(l.due)
          ? 'Invalid due date'
          : same
            ? 'Duplicate lead'
            : ''
      return error ? [{ owner: c.ref, lead: l, error, duplicate: same?.id }] : []
    })
  })
}
type Merge = { owner: string; prior: Lead; target: string; reason: string; at: number }
export const merges = () => read<Merge[]>('leadCorrections', [])
export function repair(
  owner: string,
  id: string,
  version: string,
  name: string,
  due: string,
  reason: string,
) {
  const row = issues().find((r) => r.owner === owner && r.lead.id === id)
  ensure(row && JSON.stringify(row.lead) === version && reason.trim(), 'Refresh issue or provide a reason.')
  const list = leads(owner).filter((x) => x.id !== id)
  const target = list.find((x) => x.id === row.duplicate)
  if (target) {
    target.history = [
      ...(target.history || []),
      ...(row.lead.history || []),
      { ...row.lead, at: Date.now(), note: reason },
    ]
  } else {
    ensure(
      name.trim() && validDate(due) && !list.some((x) => normalize(x.name) === normalize(name)),
      'Check lead name and date.',
    )
    list.unshift({ ...row.lead, name: name.trim(), due })
  }
  perform('Correct lead', id, () => {
    save('leadCorrections', [
      { owner, prior: row.lead, target: target?.id || id, reason, at: Date.now() },
      ...merges(),
    ])
    save('leads.' + owner, list)
  })
}
type Document = {
  id: string
  title: string
  category: string
  expiry: string
  body: string
  site: string
  archived: boolean
  at: number
}
export const documents = () => read<Document[]>('demonstrationDocs', [])
const validSite = (site: string) => site === 'HQ' || outlets().some((o) => o.id === site && o.active)
export function invalidLinks() {
  hq()
  return documents().filter((d) => !d.archived && !validSite(d.site))
}
export function fileDemo(title: string, category: string, expiry: string, body: string, site: string) {
  hq()
  ensure(validSite(site), 'Choose an active destination.')
  ensure(
    title.trim() && category.trim() && validDate(expiry) && body.startsWith('DEMO ') && body.length <= 4000,
    'Use a short fictional text beginning DEMO and a valid date.',
  )
  const id = uid('DOC')
  perform('Demo document version', id, () =>
    save('demonstrationDocs', [
      { id, title, category, expiry, body, site, archived: false, at: Date.now() },
      ...documents(),
    ]),
  )
  return id
}
export function archive(id: string, archived: boolean) {
  hq()
  const list = documents(),
    r = list.find((d) => d.id === id)
  ensure(r && r.archived !== archived && (archived || validSite(r.site)), 'Refresh document.')
  r.archived = archived
  perform(archived ? 'Archive sample' : 'Restore sample', id, () => save('demonstrationDocs', list))
}
export function material(site: string) {
  const user = activeUser()
  ensure(
    user && outlets().some((o) => o.id === site && o.active && o.owner === user.ref),
    'Choose your active outlet.',
  )
  return documents().filter(
    (d, i, list) =>
      d.site === site &&
      !d.archived &&
      d.expiry >= today() &&
      list.findIndex((x) => x.site === site && x.title === d.title) === i,
  )
}
import { activeUser } from '../account/profiles.ts'
import { outlets } from '../partners/network.ts'
