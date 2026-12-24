import { ensure, integer, operator, perform, read, save, today, uid } from '../../shared/storage.ts'
import { journals, raise } from '../finance/books.ts'
type Person = {
  id: string
  name: string
  department: string
  role: string
  rate: number
  status: 'Applicant' | 'Active' | 'Exited'
}
type Day = {
  id: string
  person: string
  date: string
  shift: string
  by: string
  state: 'Scheduled' | 'Present' | 'Absent' | 'Leave requested' | 'On leave'
  reviewer?: string
}
type Pay = {
  id: string
  person: string
  month: string
  rate: number
  days: number
  extra: number
  deduction: number
  net: number
}
export const people = () => read<Person[]>('employees', [])
export const schedule = () => read<Day[]>('attendance', [])
export const payroll = () =>
  read<Pay[]>('payroll', []).map((x) => ({
    ...x,
    status: journals().find((j) => j.id === x.id)?.status || 'Unavailable',
  }))
export function apply(name: string, department: string, role: string, rate: number) {
  const id = uid('EMP')
  ensure(
    name.trim() && department.trim() && role.trim() && integer(rate),
    'Enter an alias, department, role and daily rate.',
  )
  perform('Application', id, () =>
    save('employees', [{ id, name, department, role, rate, status: 'Applicant' }, ...people()]),
  )
  return id
}
const monthOf = (date: string) => date.slice(0, 7)
const locked = (id: string, month: string) =>
  payroll().some((x) => x.person === id && x.month === month && x.status !== 'Rejected')
export function appoint(id: string, action: 'Hire' | 'Exit') {
  const list = people(),
    p = list.find((x) => x.id === id)
  ensure(p && p.status === (action === 'Hire' ? 'Applicant' : 'Active'), 'Invalid employment change.')
  if (action === 'Exit')
    ensure(
      !schedule().some((s) => s.person === id && ['Scheduled', 'Leave requested'].includes(s.state)),
      'Resolve outstanding shifts and leave first.',
    )
  p.status = action === 'Hire' ? 'Active' : 'Exited'
  perform(action, id, () => save('employees', list))
}
export function plan(person: string, date: string, shift: string) {
  const plan = schedule(),
    id = uid('DAY')
  ensure(
    people().some((x) => x.id === person && x.status === 'Active') && shift.trim(),
    'Select an active employee and shift.',
  )
  ensure(
    /^\d{4}-\d\d-\d\d$/.test(date) &&
      Number.isFinite(Date.parse(date)) &&
      new Date(date).toISOString().slice(0, 10) === date,
    'Choose a valid date.',
  )
  ensure(
    !locked(person, monthOf(date)) && !plan.some((x) => x.person === person && x.date === date),
    'Day already assigned or payroll locked.',
  )
  perform('Shift scheduled', id, () =>
    save('attendance', [{ person, date, id, shift, state: 'Scheduled', by: operator() }, ...plan]),
  )
  return id
}
export function attendance(id: string, state: Day['state']) {
  const all = schedule(),
    d = all.find((x) => x.id === id)
  ensure(d && !locked(d.person, monthOf(d.date)), 'Choose an unlocked day.')
  if (d.state === 'Leave requested') {
    ensure(
      ['Scheduled', 'On leave'].includes(state) && d.by !== operator(),
      'Another operator must review leave.',
    )
    d.reviewer = operator()
  } else {
    ensure(
      d.state === 'Scheduled' && ['Present', 'Absent', 'Leave requested'].includes(state),
      'Shift already resolved.',
    )
    ensure(
      state === 'Leave requested' || d.date <= today(),
      'Wait until the shift date to record attendance.',
    )
    d.by = operator()
  }
  d.state = state
  perform('Attendance · ' + state, id, () => save('attendance', all))
}
export function pay(person: string, month: string, extra: number, deduction: number) {
  const p = people().find((x) => x.id === person && x.status !== 'Applicant')
  const shifts = schedule().filter((x) => x.person === person && monthOf(x.date) === month)
  ensure(
    p && shifts.length && !locked(person, month) && month <= monthOf(today()),
    'Choose an unposted month with shifts.',
  )
  ensure(
    shifts.every((x) => ['Absent', 'Present', 'On leave'].includes(x.state)),
    'Resolve attendance and leave before payroll.',
  )
  const days = shifts.filter((x) => x.state === 'Present').length
  const net = days * p.rate + extra - deduction
  ensure(
    integer(extra, 0) && integer(deduction, 0) && integer(net),
    'Check additions and deductions. Net pay must be positive.',
  )
  return perform('Payroll request', person + ' ' + month, () => {
    const id = raise('Payroll · ' + person + ' · ' + month, 'Salaries', 'Bank', net)
    save('payroll', [
      { id, person, month, days, rate: p.rate, extra, deduction, net },
      ...read<Pay[]>('payroll', []),
    ])
    return id
  })
}
