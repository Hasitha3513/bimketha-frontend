import { staff } from '../admin/assignments.ts'
import { perform, read, save, uid, ensure, today } from '../../shared/storage.ts'
import { customers, inactive } from '../account/profiles.ts'
import { messages, consent } from './service.ts'
import { validDate } from '../operations/authority.ts'

type Flag = { ref: string; on: boolean; date: string; id: string }
export const flags = () => read<Flag[]>('couponFlags', [])
export const enabled = (ref: string) => flags().find((f) => f.ref === ref && f.date <= today())?.on ?? true
export function rollout(ref: string, on: boolean, date: string) {
  ensure(
    staff() === undefined && customers().some((u) => u.ref === ref) && validDate(date) && date >= today(),
    'Check member and start date.',
  )
  perform('Member coupon access', ref, () =>
    save('couponFlags', [{ ref, on, date, id: uid('FLAG') }, ...flags()]),
  )
}
type Template = { id: string; name: string; lines: string[] }
export const templates = () => read<Template[]>('messageTemplates', [])
export function template(name: string, lines: string[]) {
  ensure(
    staff() === undefined &&
      name.trim() &&
      lines.length === 3 &&
      lines.every((s) => s.trim() && s.includes('{name}') && !/[{}]/.test(s.replaceAll('{name}', ''))),
    'Each language must contain {name} and no other placeholders.',
  )
  const id = uid('MSG')
  perform('Template revision', id, () => save('messageTemplates', [{ id, name, lines }, ...templates()]))
  return id
}
export function render(id: string, lang: number, ref: string) {
  const user = customers().find((u) => u.ref === ref && !inactive(ref))
  const line = templates().find((t) => t.id === id)?.lines[lang]
  ensure(line && user && staff() === undefined, 'Choose a version, language and active recipient.')
  return line.replaceAll('{name}', () => user.name)
}
export function deliver(id: string, lang: number, ref: string) {
  const body = render(id, lang, ref),
    segment = id + '-' + lang
  ensure(
    consent()[ref] && !messages().some((m) => m.segment === segment && m.recipients.includes(ref)),
    'Check consent and duplicate delivery.',
  )
  perform('Local inbox only', id, () =>
    save('campaignMail', [
      { id: uid('MAIL'), body, segment, recipients: [ref], at: Date.now() },
      ...messages(),
    ]),
  )
}
