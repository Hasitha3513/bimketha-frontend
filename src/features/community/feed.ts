import {
  items,
  openBox,
  L,
  wait,
  api,
  s,
  c,
  action,
  list,
  opts,
  entry,
  art,
  metric,
  msg,
} from '../explore/club'
import { Member } from '../account/membership'
import { $, icon, tr, N, esc, toast, dlg } from '../storefront/start'
import { isPreview, artSrc } from '../storefront/sections'
import { site } from '../storefront/core'
async function community(i = items()[0], kind = 'review') {
  if (Member.block('community', () => community(i, kind))) return
  if (kind === 'recipe' && Member.block('post', () => community(i, kind))) return
  openBox(L('community'), '<div class="ccStack" id="ccFeed">' + wait() + '</div>', true)
  const el = $('ccFeed')
  try {
    const data = isPreview ? { votes: [], posts: [], pending: [], myVote: -1 } : await api('feed')
    if (!el.isConnected) return
    const kinds: Record<string, string> = {
      review: s('Review', 'ඇගයීම', 'மதிப்புரை'),
      question: s('Question', 'ප්‍රශ්නය', 'கேள்வி'),
      recipe: s('Recipe', 'වට්ටෝරුව', 'சமையல் குறிப்பு'),
      idea: s('Idea', 'අදහස', 'யோசனை'),
    }
    el.innerHTML = `<div class="ccPaper"><h3>${s('What should we make next?', 'ඊළඟට මොනවද ඕනේ?', 'அடுத்து என்ன வேண்டும்?')}</h3><div class="ccRow">${c.poll.map((v, n) => action((data.myVote === n ? icon('check') : '') + tr(v) + ' · ' + (data.votes.find((x) => x.choice === n)?.n || 0), 'vote(' + n + ',' + i + ')', data.myVote === n ? 'primary' : 'ccBtn')).join('')}</div></div>
   <div class="ccTwo">${
     !Member.active()
       ? `<div class="mJoin ccPaper">
   <h3>${s('Share your experience', 'ඔබේ අත්දැකීම ලියන්න', 'உங்கள் அனுபவத்தைப் பகிருங்கள்')}</h3>
   <p>${s('Sign in to ask a question, post a review or share a recipe.', 'ප්‍රශ්නයක් අහන්න, අදහස් පළ කරන්න හෝ වට්ටෝරුවක් බෙදාගන්න පිවිසෙන්න.', 'கேள்வி கேட்க, மதிப்பிட அல்லது சமையல் குறிப்பைப் பகிர உள்நுழையவும்.')}</p>
   ${action(icon('user') + Member.sign(), 'join(' + i + ')', 'primary')}</div>`
       : `<form class="ccStack" data-shop-submit="post"><select aria-label="${N()[1]}" name="item" data-shop-change="post-product">${list(i)}</select>
    <select aria-label="${L('community')}" name="kind" data-shop-change="post-kind">${opts(Object.entries(kinds), kind)}</select>
    <select aria-label="${kinds.review}" name="score" ${kind !== 'review' ? 'hidden' : ''}>${opts(
      [5, 4, 3, 2, 1].map((n) => [n, '★'.repeat(n)]),
      5,
    )}</select>
    <textarea aria-label="${L('community')}" name="message" rows="4" maxlength="600" required placeholder="${s('Share your thoughts…', 'ඔබේ අදහස ලියන්න…', 'உங்கள் கருத்து…')}"></textarea>
    ${c.media ? `<label>${s('Photo · optional', 'ඡායාරූපය · අත්‍යවශ්‍ය නැත', 'படம் · விருப்பம்')}<input type="file" name="photo" accept="image/jpeg,image/png,image/webp"></label>` : ''}
    <small>${s('No personal details. Approved posts appear here.', 'පෞද්ගලික දත්ත එපා. අනුමත වූ පසු මෙහි පළ වේ.', 'தனிப்பட்ட தகவல் வேண்டாம். ஒப்புதலுக்குப் பின் தெரியும்.')}</small>
    <button class="primary">${s('Submit for review', 'අනුමැතියට යවන්න', 'பரிசீலனைக்கு அனுப்பு')}</button></form>`
   }
    <div class="ccStack">${entry(i, false)}${c.share ? action(art('share') + s('Share product', 'බෙදාගන්න', 'பகிர்'), "share('product'," + i + ')') : ''}
    ${data.pending
      .filter((x) => x.item === i)
      .map(
        (x) =>
          '<small>' +
          s('Awaiting review', 'අනුමැතිය බලාපොරොත්තුවෙන්', 'பரிசீலனையில்') +
          ' · ' +
          esc(x.comment) +
          '</small>',
      )
      .join('')}
    ${
      data.posts
        .filter((p) => p.item === i || ['recipe', 'idea'].includes(p.kind))
        .map(
          (p) =>
            `<div class="ccPaper"><b>${kinds[p.kind]} ${'★'.repeat(p.score)}</b><p>${esc(p.comment)}</p>${p.media ? '<img class="ccMedia" alt="" src="' + artSrc(p.media) + '">' : ''}${p.reply ? '<p><b>' + esc(site.brand) + '</b> · ' + esc(p.reply) + '</p>' : ''}</div>`,
        )
        .join('') ||
      '<p>' + s('Be the first to share.', 'පළමු අදහස එක් කරන්න.', 'முதல் கருத்தைப் பதிவிடுங்கள்.') + '</p>'
    }</div></div>`
  } catch (error) {
    const e = error as Error & { status?: number; reason?: string }
    el.textContent = e.message
  }
}
function join(i: number) {
  if (!Member.block('post', () => community(i))) community(i)
}
async function vote(choice: number, i: number) {
  if (Member.block('post', () => vote(choice, i))) return
  try {
    await api('vote', { choice })
    metric('vote')
    community(i)
  } catch (error) {
    const e = error as Error & { status?: number; reason?: string }
    toast(e.message)
  }
}
async function post(form: HTMLFormElement) {
  if (Member.block('post', () => community())) return
  if (isPreview) return toast(msg())
  // The collection's item() method shadows the select named "item".
  const product = form.elements.namedItem('item')
  if (!(product instanceof HTMLSelectElement) || !product.value || !items().includes(Number(product.value)))
    return toast(s('Select an available product.', 'ලබාගත හැකි භාණ්ඩයක් තෝරන්න.', 'கிடைக்கும் பொருளைத் தேர்ந்தெடுக்கவும்.'))
  const f = form.elements as HTMLFormControlsCollection &
      Record<'photo' | 'message' | 'kind' | 'score', HTMLInputElement>,
    btn = form.querySelector<HTMLButtonElement>('button')!,
    i = Number(product.value),
    kind = f.kind.value
  if (btn.disabled) return
  btn.disabled = true
  try {
    const photo = f.photo?.files?.[0]
    let media = ''
    if (photo) {
      if (photo.size > 3145728) throw Error('3 MB max.')
      media = (await window.BimLocal.upload(photo)).url
    }
    await api('post', {
      kind,
      item: i,
      score: kind === 'review' ? +f.score.value : 0,
      comment: f.message.value,
      media,
    })
    metric('review')
    if (form.isConnected && dlg.open) community(i, kind)
  } catch (error) {
    const e = error as Error & { status?: number; reason?: string }
    btn.disabled = false
    toast(e.message)
  }
}

export { community, join, vote, post }
