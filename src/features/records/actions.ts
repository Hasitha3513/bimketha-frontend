import { ensure, operator, perform, save, today } from '../../shared/storage.ts'
import { jobs } from '../automation/rules.ts'
import { chart, raise, type AccountKey } from '../finance/books.ts'
import { allocatePayment, buyAsset, setBudget } from '../finance/operations.ts'
import { buy, inspect, receive, reserve, supplier, suppliers } from '../warehouse/supply.ts'
import { open, close, cashMovement } from '../pos/register.ts'
import { lesson, courses, reply } from '../engagement/service.ts'
import { apply } from '../people/workforce.ts'
import { estimate, prepare } from '../trade/trade.ts'
import { checkRecord, flow, labels, rows, type Row, type Screen } from './directory.ts'
import { recheck } from './links.ts'
import type { Field, Values } from '../admin/controls'

type Action = { label: string; fields: Field[]; commit: (data: Values) => string }
export const rowUrl = (s: Screen, r: Row) => '#records?module=' + s.id + '&entry=' + r.id
export const jobKey = (s: Screen, r: Row) => [s.id, r.id, r.version].join('/')
export function assignTask(s: Screen, row: Row) {
  return perform('Workspace task · ' + s.title, row.id, () => {
    const current = rows(s).find((r) => r.id === row.id)
    ensure(
      current && current.version === row.version && current.status !== 'Archived',
      'Select the current version of this entry.',
    )
    const key = jobKey(s, current),
      list = jobs()
    ensure(!list.some((j) => j.key === key), 'Already assigned for this revision.')
    const summary = current.assessment
    save('ruleTasks', [
      {
        id: current.id,
        rule: s.id,
        key,
        version: current.version || 0,
        name: s.title,
        label: summary?.summary || s.task,
        n: summary?.amount ?? 0,
        link: rowUrl(s, current),
        owner: current.owner || operator(),
        when: Date.now(),
        status: 'Open',
        action: summary?.allowed ? 'Request review' : 'Open risk case',
      },
      ...list,
    ])
  })
}
export function actionFor(s: Screen, r: Row): Action | undefined {
  if (r.posting || !r.assessment?.allowed || r.status !== flow(s).at(-1)) return
  const v = Object.fromEntries(labels(s).map((name, i) => [name, r.values[i]]))
  const action = (label: string, fields: Field[], commit: Action['commit']): Action => ({
    label,
    fields,
    commit,
  })
  const product = (): [number, string][] =>
    window.BimContent.products.flatMap((p, i) =>
      p.name[0].toLowerCase() === v.Product?.trim().toLowerCase() ? [[i, p.name[0]]] : [],
    )
  const linked = r.reference
  switch (s.id) {
    case 'UX-05-031':
    case 'UX-10-005':
      return action(
        'Prepare trade quote',
        [
          ['sku', 'Match product name', product()],
          ['valid', 'Valid through', 'date', v['Required date'] || today()],
          ['discount', 'Discount %', 'percent', '0'],
          ['fee', 'Freight', 'zero', '0'],
          [
            'consent',
            'Buyer consent',
            [
              ['Pending', 'Pending'],
              ['Confirmed', 'Confirmed'],
            ],
          ],
        ],
        (d) => {
          const offer = {
            buyer: v.Company,
            sku: Number(d.sku),
            units: +v.Quantity,
            valid: d.valid,
            discount: +d.discount,
            fee: +d.fee,
            consent: d.consent === 'Confirmed',
          }
          ensure(
            product().some(([k]) => k === offer.sku) &&
              estimate(offer) ===
                (s.id === 'UX-05-031' ? +v['Quote amount'] : +v['Quoted rate'] * offer.units),
            'Use the matching catalog product and reviewed total.',
          )
          return prepare(offer)
        },
      )
    case 'UX-06-009':
      return action('Create staff application', [['rate', 'Daily rate', 'count']], (d) =>
        apply(v.Employee, v.Outlet, v.Role, +d.rate),
      )
    case 'UX-07-003':
      return action('Open HQ shift', [['cashier', 'Cashier alias']], (d) =>
        open('HQ', v.Terminal, d.cashier, +v['Opening cash']),
      )
    case 'UX-07-021':
      if (linked)
        return action('Record drawer movement', [], () => {
          cashMovement(linked, (v.Type === 'Cash in' ? 1 : -1) * Number(v.Amount), v.Reason || r.id)
          return linked
        })
      return
    case 'UX-07-022':
      if (linked)
        return action('Close linked shift', [], () => {
          close(linked, +v['Counted cash'])
          return linked
        })
      return
    case 'UX-08-013':
      if (linked)
        return action(
          'Reserve bulk and materials',
          [
            ['child', 'New batch label'],
            ['waste', 'Waste grams', 'zero', '0'],
            ['rejects', 'Expected rejects', 'zero', '0'],
          ],
          (d) => reserve(linked, d.child, +v['Grams per pack'], +v['Planned packs'], +d.waste, +d.rejects),
        )
      return
    case 'UX-09-002':
      return action('Register supplier', [['contact', 'Contact alias']], (d) => {
        supplier(v.Supplier, d.contact)
        return suppliers()[0].id
      })
    case 'UX-09-006':
      return action(
        'Place purchase order',
        [
          ['sku', 'Match product name', product()],
          [
            'vendor',
            'Match supplier',
            suppliers()
              .filter((x) => x.name.toLowerCase() === v.Supplier.toLowerCase())
              .map((x) => [x.id, x.name]),
          ],
          ['grams', 'Grams per ordered unit', 'count'],
        ],
        (d) => {
          ensure(
            product().some(([k]) => k === +d.sku) &&
              suppliers().some(
                (x) => x.id === d.vendor && x.name.toLowerCase() === v.Supplier.toLowerCase(),
              ),
            'Match the product and supplier.',
          )
          return buy(d.vendor, +d.sku, +v.Quantity * Number(d.grams), +v.Quantity * Number(v['Unit cost']))
        },
      )
    case 'UX-09-007':
      if (linked)
        return action('Receive full order', [['bin', 'Bin']], (d) => {
          ensure(+v['Received kg'] === +v['Ordered kg'], 'The linked purchase requires a full receipt.')
          receive(linked, v['Supplier batch'], d.bin, v.Expiry)
          return linked
        })
      return
    case 'UX-09-008':
      if (linked)
        return action(
          +v['Accepted units'] === +v['Sampled units'] ? 'Release inspected lot' : 'Reject inspected lot',
          [],
          () => {
            inspect(linked, +v['Accepted units'] === +v['Sampled units'] ? 'Available' : 'Rejected')
            return linked
          },
        )
      return
    case 'UX-13-004':
      return action('Submit journal for finance approval', [], () => {
        ensure(
          +v.Amount === +v['Debit amount'] &&
            Object.hasOwn(chart, v['Debit account']) &&
            Object.hasOwn(chart, v['Credit account']),
          'Use accounts in the chart and match the entry amount.',
        )
        return raise(
          v.Reference + ' · ' + r.id,
          v['Debit account'] as AccountKey,
          v['Credit account'] as AccountKey,
          +v.Amount,
        )
      })
    case 'UX-13-005':
    case 'UX-13-006':
    case 'UX-13-008':
      if (linked)
        return action('Submit payment allocation', [], () => {
          const n = Number(v['Receipts applied'] || v['Payments applied'] || v.Allocation)
          ensure(+v.Amount === n, 'Amount must match the allocation.')
          return allocatePayment(linked, n, 'Payment')
        })
      return
    case 'UX-13-010':
      return action(
        'Submit asset purchase',
        [
          ['month', 'First period', 'month'],
          ['centre', 'Cost center'],
        ],
        (d) => {
          ensure(+v.Amount === +v.Cost, 'Amount must match cost.')
          return buyAsset({
            name: v.Reference,
            cost: +v.Cost,
            residual: +v['Residual value'],
            months: +v['Useful life months'],
            start: d.month,
            centre: d.centre,
          })
        },
      )
    case 'UX-13-012':
      return action(
        'Set cost center budget',
        [
          ['month', 'Month', 'month'],
          ['centre', 'Cost center'],
        ],
        (d) => {
          setBudget(d.centre, d.month, +v.Budget)
          return d.centre + ' · ' + d.month
        },
      )
    case 'UX-14-012':
      return action(
        'Create draft lesson',
        [
          ['question', 'Assessment question'],
          ['answer', 'Correct answer'],
        ],
        (d) => {
          lesson(v.Course, v.Lesson, d.question, d.answer)
          return courses()[0].id
        },
      )
    case 'UX-14-014':
      return action(
        'Create draft quiz',
        [
          ['title', 'Course name'],
          ['content', 'Lesson text'],
        ],
        (d) => {
          lesson(d.title, d.content + ' · ' + v['Answer options'], v.Question, v['Correct answer'])
          return courses()[0].id
        },
      )
    case 'UX-15-002':
      if (linked)
        return action('Resolve linked ticket', [], () => {
          reply(linked, v.Response)
          return linked
        })
      return
  }
}
// Re-read the source and post within the same storage transaction as the receipt.
export function post(s: Screen, row: Row, data: Values) {
  return perform('Workspace action · ' + s.title, row.id, () => {
    const list = rows(s),
      current = list.find((x) => x.id === row.id)
    ensure(
      current && current.version === row.version && !current.posting,
      'Already applied or stale. Refresh the entry.',
    )
    const next = actionFor(s, current)
    ensure(next, 'Finish the review before posting.')
    recheck(s, current.reference, labels(s), current.values)
    const assessment = checkRecord(s, current.values, current.reference)
    ensure(assessment.allowed, assessment.summary)
    for (const [id, label, kind] of next.fields) {
      ensure(data[id]?.trim(), 'Enter ' + label + '.')
      if (Array.isArray(kind))
        ensure(
          kind.some(([key]) => String(key) === data[id]),
          'Invalid ' + label + '.',
        )
    }
    const ref = next.commit(data)
    const at = Date.now(),
      by = operator()
    current.posting = { ref, label: next.label, at, by }
    current.version = (current.version || 0) + 1
    current.history = [
      ...(current.history || []),
      { at, by, status: current.status, note: next.label + ' · ' + ref },
    ]
    save('register.' + s.key, list)
    return ref
  })
}
