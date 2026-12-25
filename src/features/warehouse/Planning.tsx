import { assignments } from '../admin/assignments'
import { EditorForm, choices, skuOptions } from '../admin/controls'
import { today } from '../../shared/storage'
import { runs, purchases } from './supply'
import { specify, specs, slots, schedule, bins, bin, occupancy, relocate } from './planning'
export function Planning() {
  return (
    <>
      <EditorForm
        title="Bulk specifications · apply to new purchases"
        fields={[
          ['sku', 'SKU', skuOptions()],
          ['name', 'Bulk name'],
          ['unit', 'Source mass unit', choices('kg', 'g')],
          ['grams', 'Pack size in grams', 'count'],
        ]}
        submit={(v) => specify(+v.sku, v.name, v.unit, +v.grams)}
      />
      {specs().map((s) => (
        <p key={s.id}>
          {s.id} · {s.name} · SKU {s.sku + 1} · {s.grams}g from {s.unit} ·{' '}
          {purchases()
            .filter((p) => p.spec === s.id)
            .map((p) => p.id)
            .join(', ')}
        </p>
      ))}
      <EditorForm
        title="Storage locations"
        fields={[
          ['zone', 'Zone'],
          ['name', 'Bin'],
          ['capacity', 'Maximum grams', 'count'],
        ]}
        submit={(v) => bin(v.zone, v.name, +v.capacity)}
      />
      {bins().map((b) => (
        <p key={b.name}>
          {b.zone} · {b.name} · {occupancy(b.name)} / {b.capacity}g including reserved
        </p>
      ))}
      <EditorForm
        fields={[
          [
            'lot',
            'Move released lot',
            purchases()
              .filter((p) => p.status === 'Available')
              .map((p) => [p.id, p.lot + ' · ' + p.bin]),
          ],
          ['name', 'Destination', choices(...bins().map((b) => b.name))],
        ]}
        label="Move lot"
        submit={(v) => relocate(v.lot, v.name)}
      />
    </>
  )
}
export function Schedule() {
  const plan = slots()
  return (
    <>
      <EditorForm
        title="Schedule or revise a reserved run"
        fields={[
          [
            'run',
            'Batch',
            runs()
              .filter((b) => b.status === 'Reserved')
              .map((b) => [b.id, b.label]),
          ],
          ['machine', 'Machine'],
          [
            'worker',
            'Staff',
            assignments()
              .filter((a) => a.role === 'Packaging' && a.active)
              .map((a) => [a.id, a.alias]),
          ],
          ['date', 'Date', 'date', today()],
          ['start', 'Start minute from midnight', 'zero'],
          ['end', 'End minute from midnight', 'count'],
        ]}
        submit={(v) => schedule(v.run, v.machine, v.worker, v.date, +v.start, +v.end)}
      />
      {plan.map((s, i) => (
        <p key={s.id}>
          {s.date} · {s.start}–{s.end} · {s.machine} · {s.worker} · {s.run} ·{' '}
          {plan.findIndex((x) => x.run === s.run) === i
            ? runs().find((r) => r.id === s.run)?.status
            : 'Superseded'}
        </p>
      ))}
    </>
  )
}
