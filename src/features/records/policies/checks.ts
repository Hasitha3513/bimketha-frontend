import { ensure, today } from '../../../shared/storage.ts'

export type Input = {
  label: string
  kind:
    | 'text'
    | 'money'
    | 'count'
    | 'zero'
    | 'date'
    | 'time'
    | 'percent'
    | 'decimal'
    | 'positive'
    | 'choice'
    | 'signed'
  options?: string[]
}
export type Outcome = { summary: string; allowed: boolean; amount?: number; unit?: string }
export type Policy = { inputs: Input[]; evaluate: (fields: string[]) => Outcome }
export const field = (label: string, kind: Input['kind'] = 'money'): Input => ({ label, kind })
export const pick = (label: string, ...options: string[]): Input => ({ label, kind: 'choice', options })
export const text = (name: string) => field(name, 'text')
export const day = (name: string) => field(name, 'date')
export const units = (name: string) => field(name, 'zero')
export const count = (name: string) => field(name, 'count')
export const percent = (name: string) => field(name, 'percent')
export const positive = (name: string) => field(name, 'positive')
export const signed = (name: string) => field(name, 'signed')
export const decision = (allowed: boolean, pass: string, hold: string): Outcome => ({
  summary: allowed ? pass : hold,
  allowed,
})
const format = new Intl.NumberFormat('en-LK', { maximumFractionDigits: 6 })
export function result(label: string, value: number, unit = '', allowed = true, reason = '', digits = 3): Outcome {
  ensure(
    Number.isFinite(value) && Math.abs(value) <= Number.MAX_SAFE_INTEGER / 100,
    'Result exceeds the supported range.',
  )
  const precision = unit === 'LKR' ? 100 : 10 ** digits
  ensure(Math.abs(value) * precision <= Number.MAX_SAFE_INTEGER, 'Result exceeds the supported precision.')
  const amount = Math.round((value + Number.EPSILON) * precision) / precision
  const summary = [label, format.format(amount) + ' ' + unit, allowed ? '' : reason]
    .filter(Boolean)
    .join(' · ')
    .trim()
  return { amount, unit, allowed, summary }
}
export function rule(inputs: Input[], evaluate: Policy['evaluate']): Policy {
  return { inputs, evaluate }
}
export function validate(input: Input, v: string) {
  const { label, kind, options } = input
  ensure(v && v.length <= 180, 'Enter ' + label + '.')
  if (kind === 'text') return
  if (kind === 'choice') {
    ensure(options?.includes(v), 'Select ' + label + '.')
    return
  }
  if (kind === 'time') {
    ensure(/^([01]\d|2[0-3]):[0-5]\d$/.test(v), 'Check ' + label + '.')
    return
  }
  if (kind === 'date') {
    const date = new Date(v + 'T00:00:00Z')
    ensure(
      /^\d{4}-\d{2}-\d{2}$/.test(v) &&
        Number.isFinite(date.valueOf()) &&
        date.toISOString().slice(0, 10) === v,
      'Check ' + label + '.',
    )
    return
  }
  const amount = Number(v)
  ensure(
    /^-?\d+(\.\d{1,3})?$/.test(v) && Math.abs(amount) <= 1e9 && (kind === 'signed' || amount >= 0),
    'Check ' + label + '.',
  )
  if (kind === 'zero' || kind === 'count')
    ensure(Number.isSafeInteger(amount), 'Use whole units for ' + label + '.')
  if (kind === 'count' || kind === 'positive') ensure(amount > 0, label + ' must be positive.')
  if (kind === 'percent') ensure(amount <= 100, label + ' cannot exceed 100%.')
  if (kind !== 'decimal') ensure(!/\.\d{3}/.test(v), 'Use at most two decimal places for ' + label + '.')
}
export function assess(policy: Policy, names: string[], values: string[]): Outcome {
  const data = policy.inputs.map((input) => {
    const v = values[names.indexOf(input.label)]?.trim()
    validate(input, v)
    return v
  })
  return policy.evaluate(data)
}
export const verify = (label: string, pass: string, hold: string, action: string) =>
  rule([pick(label, pass, hold)], ([a]) => decision(a === pass, action, hold + ' · ' + label))
export const confirm = (label: string, action: string) => verify(label, 'Confirmed', 'Pending', action)
export const different = (a: string, b: string, action: string) =>
  rule([text(a), text(b)], ([x, y]) =>
    decision(
      x.toLowerCase() !== y.toLowerCase(),
      action + ' · ' + x + ' → ' + y,
      a + ' and ' + b + ' must differ',
    ),
  )
export const period = (a: string, b: string, label: string) =>
  rule([day(a), day(b)], ([x, y]) => {
    const days = (Date.parse(y) - Date.parse(x)) / 86400000 + 1
    return days > 0 ? result(label, days, 'days') : decision(false, '', b + ' precedes ' + a)
  })
export const expires = (date: string, label: string) =>
  rule([day(date)], ([d]) =>
    result(
      label,
      (Date.parse(d) - Date.parse(today())) / 86400000,
      'days',
      d > today(),
      'Renew before proceeding',
    ),
  )
export const hours = (a: string, b: string, label: string) =>
  rule([field(a, 'time'), field(b, 'time')], ([x, y]) => {
    const mins = (s: string) => 60 * Number(s.slice(0, 2)) + Number(s.slice(3))
    const n = mins(y) - mins(x)
    return result(label, ((n + 1440) % 1440) / 60, 'hours', n !== 0, 'Specify different times')
  })
export const formula = (inputs: Input[], compute: (...n: number[]) => Outcome) =>
  rule(inputs, (v) => compute(...v.map(Number)))
export const add = (a: string, b: string, label: string, unit = 'LKR') =>
  formula([field(a), field(b)], (x, y) => result(label, x + y, unit))
export const difference = (a: string, b: string, label: string, unit = 'LKR') =>
  formula([field(a), field(b)], (x, y) => result(label, x - y, unit))
// Statements can have no activity yet. Requests to spend still require a positive amount.
export const remainder = (a: string, b: string, label: string) =>
  formula([field(a), field(b)], (x, y) => result(label, x - y, 'LKR', y <= x, b + ' exceeds ' + a))
export const limit = (a: string, b: string, label: string, unit = 'LKR') =>
  formula([field(a), positive(b)], (x, y) => result(label, x - y, unit, y <= x, b + ' exceeds ' + a))
export const stock = (a: string, b: string, label: string) =>
  formula([units(a), count(b)], (x, y) => result(label, x - y, 'units', y <= x, b + ' exceeds ' + a))
export const equal = (a: string, b: string, label: string, unit = 'LKR') =>
  formula([field(a), field(b)], (x, y) => result(label, x - y, unit, x === y, 'Reconcile before closing'))
export const multiply = (a: string, b: string, label: string, unit = 'LKR') =>
  formula([count(a), field(b)], (x, y) => result(label, x * y, unit))
export const average = (a: string, b: string, label: string, unit = 'LKR') =>
  formula([field(a), count(b)], (x, y) => result(label, x / y, unit))
export const rate = (a: string, b: string, label: string, unit = 'LKR') =>
  formula([field(a), percent(b)], (x, y) => result(label, (x * y) / 100, unit))
export const price = (a: string, b: string, label: string) =>
  formula([positive(a), percent(b)], (x, y) => result(label, (x * (100 - y)) / 100, 'LKR'))
export const margin = (a: string, b: string, label: string) =>
  formula([positive(a), field(b)], (x, y) => result(label, (100 * (x - y)) / x, '%'))
export const progress = (a: string, b: string, label: string) =>
  formula([positive(a), field(b)], (x, y) => result(label, (y * 100) / x, '%'))
export const share = (a: string, b: string, label: string) =>
  formula([count(a), units(b)], (x, y) => result(label, (y * 100) / x, '%', y <= x, b + ' exceeds ' + a))
export const threshold = (a: string, b: string, label: string) =>
  formula([field(a), field(b)], (x, y) => result(label, x - y, '', x >= y, 'Below ' + b))
export const score = (a: string, b: string, label: string) =>
  formula([percent(a), percent(b)], (x, y) => result(label, x - y, 'points', x >= y, 'Below ' + b))
export const range = (name: string, low: string, high: string, unit: string) =>
  formula([signed(name), signed(low), signed(high)], (v, a, b) =>
    result(name, v, unit, a <= v && v <= b, 'Outside the allowed range'),
  )
export const capacity = (available: string, perUnit: string, label: string) =>
  formula([field(available), positive(perUnit)], (x, y) => result(label, Math.floor(x / y), 'units'))
export const shareValue = (a: string, b: string, label: string) =>
  formula([field(a), positive(b)], (x, y) => result(label, Math.floor(x / y), 'points'))
export const flag = (a: string, label: string) =>
  formula([units(a)], (x) => result(label, x, '', x === 0, 'Resolve outstanding items first'))
export const max = (a: string, b: string, label: string, unit = '') =>
  formula([field(a), field(b)], (x, y) => result(label, y - x, unit, x <= y, 'Exceeds ' + b))
export const match = (a: string, b: string, label: string) =>
  rule([text(a), text(b)], ([x, y]) => decision(x === y, label, a + ' does not match ' + b))
export const transfer = (a: string, b: string, qty: string) =>
  rule([text(a), text(b), count(qty), units('Free units')], ([from, to, n, available]) =>
    decision(
      from.toLowerCase() !== to.toLowerCase() && +n <= +available,
      n + ' units · ' + from + ' → ' + to,
      'Choose distinct locations and enough free units',
    ),
  )
