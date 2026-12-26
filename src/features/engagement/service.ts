import { activeUser, customers } from '../account/profiles.ts'
import { approved, orders } from '../orders/fulfillment.ts'
import { ensure, perform, read, save, uid } from '../../shared/storage.ts'
import { plans } from '../community/community.ts'
type Ticket = {
  id: string
  owner: string
  subject: string
  message: string
  response: string
  status: string
}
type Campaign = { id: string; body: string; segment: string; recipients: string[]; at: number }
type Lesson = {
  id: string
  title: string
  content: string
  question: string
  answer: string
  published: boolean
}
type Award = { id: string; course: string; owner: string; at: number }
export const tickets = () => read<Ticket[]>('tickets', [])
export const messages = () => read<Campaign[]>('campaignMail', [])
export const consent = () => read<Record<string, boolean>>('consent', {})
export const courses = () => read<Lesson[]>('courses', [])
export const awards = () => read<Award[]>('awards', [])
const owner = () => {
  const ref = activeUser()?.ref
  ensure(ref, 'Sign in first.')
  return ref
}
type MailState = 'Read' | 'Archived' | 'Unread'
export const mailbox = (ref: string) => read<Record<string, MailState>>('inbox.' + ref, {})
export function markMessage(ref: string, id: string, state: MailState) {
  ensure(owner() === ref && messages().some(m => m.id === id && m.recipients.includes(ref)), 'Check recipient.')
  perform('Local message ' + state, id, () => save('inbox.' + ref, { ...mailbox(ref), [id]: state }), ref)
}
export function optIn(on: boolean) {
  const ref = owner()
  perform('Marketing consent', String(on), () => save('consent', { ...consent(), [ref]: on }), ref)
}
export function audience(segment: string) {
  const preferences = consent()
  return customers()
    .filter(
      (user) =>
        preferences[user.ref] &&
        (segment === 'All' ||
          (segment === 'Buyers' &&
            orders(user).some((x) => x.stage === 3 && x.claim?.state !== 'Refunded')) ||
          (segment === 'Agents' && approved(user, 0)) ||
          (segment === 'Franchise' && approved(user, 1))),
    )
    .map((u) => u.ref)
}
export function sendLocal(segment: string, body: string) {
  const recipients = audience(segment)
  ensure(recipients.length && body.trim(), 'No eligible recipients or empty message.')
  perform('Local inbox campaign', segment, () =>
    save('campaignMail', [{ id: uid('MAIL'), segment, body, recipients, at: Date.now() }, ...messages()]),
  )
  return 'Added to ' + recipients.length + ' local inboxes'
}
export function ticket(subject: string, message: string) {
  const ref = owner(),
    id = uid('TKT')
  ensure(subject && message, 'Complete the message.')
  perform(
    'Support',
    id,
    () =>
      save('tickets', [{ id, subject, message, response: '', owner: ref, status: 'Open' }, ...tickets()]),
    ref,
  )
  return id
}
export function reply(id: string, response: string) {
  const list = tickets(),
    t = list.find((x) => x.id === id)
  ensure(t && t.status !== 'Resolved' && response.trim(), 'Check ticket and response.')
  t.status = 'Resolved'
  t.response = response
  perform('Support response', id, () => save('tickets', list))
}
export function lesson(title: string, content: string, question: string, answer: string) {
  ensure(title && content && question && answer.trim(), 'All lesson fields are required.')
  perform('Create course', title, () =>
    save('courses', [
      { id: uid('LEARN'), title, content, question, answer, published: false },
      ...courses(),
    ]),
  )
}
export function toggleCourse(id: string) {
  const list = courses(),
    course = list.find((x) => x.id === id)
  ensure(course, 'Unknown course.')
  course.published = !course.published
  perform('Course visibility', id, () => save('courses', list))
}
export function attempt(course: string, text: string) {
  const ref = owner(),
    item = courses().find((x) => x.id === course && x.published)
  ensure(
    item && item.answer.trim().toLowerCase() === text.trim().toLowerCase(),
    'Review the lesson and try again.',
  )
  ensure(!awards().some((x) => x.owner === ref && x.course === course), 'Already completed.')
  perform(
    'Certificate',
    course,
    () => save('awards', [{ id: uid('CERT'), owner: ref, course, at: Date.now() }, ...awards()]),
    ref,
  )
}
export function changePlan(id: string) {
  const list = plans(),
    p = list.find((x) => x.id === id)
  ensure(p, 'Unknown plan.')
  p.status = p.status === 'active' ? 'paused' : 'active'
  perform('Refill ' + p.status, id, () => save('plans', list))
}
