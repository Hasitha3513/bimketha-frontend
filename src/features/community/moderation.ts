import type { Post } from './community'
import { $id, E, title, hint, draft, btn } from '../website-editor/studio'
import { SiteModel } from '../storefront/core'
function manage(): Promise<{
  posts: Post[]
  counts: { event: string; hits: number }[]
  plans: { status: string; n: number }[]
  votes: { choice: number; n: number }[]
}>
function manage(path: 'moderate', body: Record<string, unknown>): Promise<unknown>
async function manage(path = 'activity', body?: Record<string, unknown>): Promise<unknown> {
  return window.BimLocal.community(path, body)
}
let feed: Post[] = []
async function activity() {
  const el = $id('fData')
  if (!el) return
  el.textContent = 'Loading…'
  try {
    const { posts, counts, plans, votes } = await manage()
    if (!el.isConnected) return
    feed = posts
    const line = (l: string, v: unknown) => `<div class="fLine"><span>${E(l)}</span><b>${E(v)}</b></div>`
    const n = (l: string) => counts.find((x) => x.event === l)?.hits || 0
    const trial = ['A', 'B']
      .map((k) => line('Label ' + k + ' · clicks / views', n('click' + k) + ' / ' + n('hero' + k)))
      .join('')
    const labels = {
      visit: 'Shop opens',
      bag: 'Add actions',
      assistant: 'Assistant requests',
      gift: 'Demo gifts',
      checkout: 'Demo checkouts',
      spin: 'Daily plays',
      subscribe: 'Refill saves',
      claim: 'Claims',
      offer: 'Popup views',
      passport: 'Passports',
      scan: 'Batch lookups',
      recipe: 'Recipe views',
      review: 'Post submissions',
      vote: 'Votes cast',
      share: 'Share actions',
    }
    el.innerHTML =
      title('Moderation') +
      hint('Approvals and replies take effect immediately. Use sample data only.') +
      (posts
        .map(
          (p, i) =>
            `<article class="fCal"><b>${E(p.kind)} · ${E(p.state)}</b><p>${E(draft.products[p.item]?.name[0] || '')} ${'★'.repeat(p.score)}</p><p>${E(p.comment)}</p>${p.media ? '<img width="120" alt="" src="' + E(SiteModel.photo(p.media)) + '">' : ''}<textarea id="reply${i}" aria-label="Reply" placeholder="Reply" maxlength="400">${E(p.reply)}</textarea><div class="cCommands">${btn('Approve & save', 'approve:' + i)}${btn('Hide', 'hidePost:' + i)}</div></article>`,
        )
        .join('') || hint('No submissions yet.')) +
      title('Active subscriptions') +
      (plans.map((p) => line(p.status, p.n)).join('') || hint('No subscriptions yet.')) +
      title('Poll results') +
      draft.club.poll.map((v, i) => line(v[0], votes.find((x) => x.choice === i)?.n || 0)).join('') +
      title('Cumulative activity') +
      hint('Live storefront counts only. Preview activity is excluded.') +
      Object.entries(labels)
        .map(([k, l]) =>
          line(
            l,
            counts.filter((x) => x.event.split('.')[0] === k).reduce((a, b) => a + b.hits, 0),
          ),
        )
        .join('') +
      title('A/B performance') +
      trial +
      title('Promotion activity') +
      draft.campaigns
        .map((p) => line(p.label[0] + ' · claims / views', n('claim.' + p.id) + ' / ' + n('offer.' + p.id)))
        .join('') +
      title('Batch lookups') +
      draft.products.map((p, i) => line(p.name[0], n('scan.' + i))).join('')
  } catch (e) {
    el.textContent = (e as Error).message
  }
}

export { activity, manage, feed }
