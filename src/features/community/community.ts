import { activeUser } from '../account/profiles.ts'
import { read, save } from '../../shared/storage.ts'
export type Plan = {
  owner: string
  id: string
  contents: string
  status: string
  due: string
  days: number
  ready: boolean
}
export type Post = {
  owner: string
  id: string
  kind: string
  item: number
  score: number
  comment: string
  media: string
  state: string
  reply: string
}
const tally = (items: string[]) =>
  Object.entries(
    items.reduce<Record<string, number>>((r, k) => {
      r[k] = (r[k] || 0) + 1
      return r
    }, Object.create(null)),
  )
const today = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10)
const next = (p: Plan) => new Date(Date.parse(p.due) + p.days * 86400000).toISOString().slice(0, 10)
const posts = () => read<Post[]>('posts', [])
const votes = () => read<Record<string, number>>('votes', {})
export const plans = () => read<Plan[]>('plans', [])
const results = () => tally(Object.values(votes()).map(String)).map(([k, n]) => ({ choice: +k, n }))

export function community(path: string, body?: Record<string, unknown>) {
  const owner = activeUser()?.ref
  if (path === 'event') {
    const stats = read<Record<string, number>>('stats', {}),
      event = String(body?.event)
    if (/^[\w.-]{1,128}$/.test(event)) save('stats', { ...stats, [event]: (stats[event] || 0) + 1 })
    if(owner&&/^(visit|checkout|bag|product\.\d+)$/.test(event)&&read<Record<string,boolean>>('consent',{})[owner]){
      const day=today(),all=read<Record<string,Record<string,number>>>('dailyEngagement',{})
      const row=all[day]||{}
      save('dailyEngagement',{...all,[day]:{...row,[event]:(row[event]||0)+1}})
    }
    return {}
  }
  if (path === 'feed')
    return {
      posts: posts().filter((p) => p.state === 'approved'),
      pending: posts().filter((p) => p.owner === owner && p.state === 'pending'),
      votes: results(),
      myVote: owner ? votes()[owner] : -1,
    }
  if (path === 'activity')
    return {
      posts: posts(),
      counts: Object.entries(read<Record<string, number>>('stats', {})).map(([event, hits]) => ({
        event,
        hits,
      })),
      votes: results(),
      plans: tally(plans().map((p) => p.status)).map(([status, n]) => ({ status, n })),
    }
  if (path === 'moderate' && body) {
    const all = posts(),
      row = all.find((p) => p.id === body.id)
    if (!row) throw Error('Submission not found')
    row.state = body.state === 'approved' ? 'approved' : 'hidden'
    row.reply = String(body.reply || '').slice(0, 400)
    save('posts', all)
    return {}
  }
  if (!owner) throw Error('Sign in first')
  if (path === 'post' && body) {
    const comment = String(body.comment || '')
      .trim()
      .slice(0, 600)
    if (!comment) throw Error('Add your message')
    const { item, kind, score } = body
    if (typeof item !== 'number' || !Number.isSafeInteger(item) || item < 0 ||
        !window.BimContent.products[item] || window.BimContent.products[item].hidden)
      throw Error('Select an available product.')
    if (typeof kind !== 'string' || !['review', 'idea', 'question', 'recipe'].includes(kind))
      throw Error('Check the submission type.')
    if (kind === 'review' && (typeof score !== 'number' || !Number.isInteger(score) || score < 1 || score > 5))
      throw Error('Choose a rating between one and five.')
    save('posts', [
      {
        id: crypto.randomUUID(),
        owner,
        kind,
        item,
        score: kind === 'review' ? Number(score) : 0,
        comment,
        media: body.media || '',
        state: 'pending',
        reply: '',
      },
      ...posts(),
    ])
    return {}
  }
  if (path === 'vote' && body) {
    save('votes', { ...votes(), [owner]: Number(body.choice) })
    return {}
  }
  if (path === 'plans') {
    let all = plans(),
      changed = false
    const mine = () => all.filter((p) => p.owner === owner)
    if (body) {
      const row = mine().find((p) => p.id === body.id)
      if (body.action === 'save') {
        const days = Number(body.days),
          due = String(body.due)
        if (
          !Number.isInteger(days) ||
          days < 1 ||
          days > 366 ||
          !/^\d{4}-\d\d-\d\d$/.test(due) ||
          !Number.isFinite(Date.parse(due)) ||
          new Date(due).toISOString().slice(0, 10) !== due
        )
          throw Error('Check schedule')
        if (body.id && !row) throw Error('Unknown subscription')
        if (
          !body.items ||
          typeof body.items !== 'object' ||
          !Object.keys(body.items).length ||
          Object.values(body.items).some((n) => !Number.isSafeInteger(n) || n < 1)
        )
          throw Error('Check items')
        const value = {
          id: row?.id || crypto.randomUUID(),
          owner,
          contents: JSON.stringify(body.items),
          days,
          due,
          status: 'active',
          ready: false,
        }
        if (row) Object.assign(row, value)
        else all.unshift(value)
      } else if (!row) throw Error('Unknown subscription')
      else if (body.action === 'cancel') all = all.filter((p) => p.id !== row.id)
      else if (body.action === 'skip' || body.action === 'collect') {
        if (row.status !== 'active') throw Error('Resume this refill first.')
        if (!row.ready) row.due = next(row)
        row.ready = false
      } else if (body.action === 'active' || body.action === 'paused') row.status = body.action
      changed = true
    }
    for (const p of mine())
      if (p.status === 'active' && p.due <= today()) {
        p.ready = true
        const periods = Math.floor((Date.parse(today()) - Date.parse(p.due)) / (p.days * 86400000)) + 1
        p.due = new Date(Date.parse(p.due) + p.days * periods * 86400000).toISOString().slice(0, 10)
        changed = true
      }
    if (changed) save('plans', all)
    return { plans: mine() }
  }
  throw Error('Unknown action')
}

export function readyCount() {
  const user = activeUser()
  if (!user) return 0
  community('plans')
  const ready = plans().filter((p) => p.owner === user.ref)
  return ready.filter((p) => p.ready && p.status === 'active').length
}
