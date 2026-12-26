import { useState } from 'react'
import { today } from '../../shared/storage'
import { EditorForm, choices, useNotice } from '../admin/controls'
import { calendar, campaign, uses, couponReport, versions } from '../promotions/coupons'
import { customers } from '../account/profiles'
import { deliver, render, rollout, flags, templates, template } from './templates'
import { Export } from '../admin/ui'
export function Campaigns() {
  const [id, edit] = useState(''),
    [month, set] = useState(today().slice(0, 7)),
    [preview, show] = useState<string[]>([])
  const { notice, run } = useNotice(),
    o = calendar().find((x) => x.id === id)
  const members = customers().map((u) => [u.ref, u.name + ' · ' + u.ref] as [string, string])
  const data = calendar().filter((x) => x.start.slice(0, 7) <= month && x.end.slice(0, 7) >= month)
  return (
    <>
      <h2>Coupon calendar · local orders</h2>
      <p>
        Codes compete with existing offers. Only a larger discount replaces the current best. Usage counts
        submitted orders. Sales reports use consent and exclude refunds.
      </p>
      <EditorForm
        key={id}
        fields={[
          ['code', 'Code', 'text', o?.code],
          ['audience', 'Audience', choices('All members', 'Opt-in'), o?.audience],
          [
            'target',
            'Eligible products',
            [
              ...window.BimContent.products.map((p, i) => ['p' + i, p.name[0]] as [string, string]),
              ...window.BimContent.categories.map(
                (c, i) => ['c' + i, 'Category · ' + c[0]] as [string, string],
              ),
            ],
            o ? (o.category ? 'c' : 'p') + o.sku : undefined,
          ],
          ['amount', 'Fixed saving', 'count', o?.amount],
          ['min', 'Minimum subtotal', 'zero', o?.minimum || 0],
          ['limit', 'Submission limit', 'count', o?.limit || 1],
          ['from', 'Start', 'date', o?.start || today()],
          ['to', 'End', 'date', o?.end || today()],
        ]}
        label={o ? 'Revise and activate' : 'Activate code'}
        submit={(v) => {
          campaign(
            {
              code: v.code,
              audience: v.audience,
              sku: +v.target.slice(1),
              category: v.target.startsWith('c'),
              amount: +v.amount,
              minimum: +v.min,
              limit: +v.limit,
              start: v.from,
              end: v.to,
              active: true,
            },
            id,
          )
          edit('')
        }}
      />
      <label>
        Review month
        <input type="month" value={month} onChange={(e) => set(e.target.value)} />
      </label>
      <Export
        name="coupon-summary"
        rows={[['Code', 'Eligible sales'], ...data.map((x) => [x.code, couponReport(x.code)])]}
      />
      {notice}
      {data.map((r) => (
        <section key={r.id} className="panel">
          <h3>
            {r.code} · {r.start} – {r.end}
          </h3>
          <p>
            {uses(r.code).length} / {r.limit} · eligible sales {couponReport(r.code)} ·{' '}
            {versions().filter((x) => x.code === r.code).length} versions
          </p>
          <button onClick={() => edit(id === r.id ? '' : r.id)}>
            {id === r.id ? 'Cancel edit' : 'Edit dates or terms'}
          </button>
          <button onClick={() => run(() => campaign({ ...r, active: !r.active }, r.id))}>
            {r.active ? 'Suspend' : 'Activate'}
          </button>
        </section>
      ))}
      <EditorForm
        title="Coupon availability by account"
        fields={[
          ['ref', 'Member', members],
          ['action', 'Access', choices('Disable', 'Enable')],
          ['date', 'Effective date', 'date', today()],
        ]}
        submit={(v) => rollout(v.ref, v.action === 'Enable', v.date)}
      />
      {flags().map((f) => (
        <p key={f.id}>
          {f.ref} · {f.date} · {f.on ? 'Enabled' : 'Disabled'}{' '}
          <button onClick={() => run(() => rollout(f.ref, f.on, today()))}>Restore version</button>
        </p>
      ))}
      <EditorForm
        title="Local notification · include {name}"
        fields={[
          ['title', 'Template'],
          ['en', 'English'],
          ['si', 'Sinhala'],
          ['ta', 'Tamil'],
        ]}
        submit={(v) => template(v.title, [v.en, v.si, v.ta])}
      />
      <EditorForm
        fields={[
          ['id', 'Version', templates().map((t) => [t.id, t.name + ' · ' + t.id])],
          ['ref', 'Recipient', members],
          [
            'lang',
            'Language',
            [
              [0, 'English'],
              [1, 'Sinhala'],
              [2, 'Tamil'],
            ],
          ],
        ]}
        label="Preview"
        submit={(v) => show([v.id, v.lang, v.ref, render(v.id, +v.lang, v.ref)])}
      />
      {!!preview.length && (
        <p>
          {preview[3]}{' '}
          <button
            onClick={() => run(() => deliver(preview[0], +preview[1], preview[2]), 'Added to local inbox')}
          >
            Confirm local delivery
          </button>
        </p>
      )}
    </>
  )
}
