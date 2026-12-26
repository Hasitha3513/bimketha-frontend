import { useState } from 'react'
import { EditorForm, useNotice } from '../admin/controls'
import { today } from '../../shared/storage'
import { outlets } from '../partners/network'
import { invalidLinks, issues, repair, merges, documents, fileDemo, archive } from './quality'
export function Quality() {
  const [body, set] = useState(''),
    { notice, run } = useNotice()
  const list = issues()
  return (
    <>
      <h2>Lead integrity · {list.length} issues</h2>
      {list.map((r) => (
        <EditorForm
          key={r.lead.id}
          title={r.owner + ' · ' + r.error + ' · ' + r.lead.id}
          fields={[
            ['name', 'Source name', 'text', r.lead.name, !!r.duplicate],
            ['due', 'Date', 'date', r.lead.due, !!r.duplicate],
            ['reason', 'Correction evidence'],
          ]}
          label={r.duplicate ? 'Merge into ' + r.duplicate : 'Correct source'}
          submit={(v) => repair(r.owner, r.lead.id, JSON.stringify(r.lead), v.name, v.due, v.reason)}
        />
      ))}
      {merges().map((m, i) => (
        <p key={i}>
          {m.owner} · {m.prior.id} → {m.target} · {m.reason}
        </p>
      ))}
      <h2>Unavailable destinations · {invalidLinks().length}</h2>
      {invalidLinks().map((d) => (
        <p key={d.id}>
          {d.title} · {d.site} · {d.id}{' '}
          <button onClick={() => run(() => archive(d.id, true))}>Archive invalid link</button>
        </p>
      ))}
      <h2>Sample document vault</h2>
      <p>
        Only fictional UTF-8 text up to 4 KB starting with DEMO. Never upload personal records. Use the same
        title and destination to revise.
      </p>
      <input
        type="file"
        aria-label="Sample text"
        accept=".txt"
        onChange={async (e) => {
          const f = e.target.files?.[0]
          set('')
          if (f && f.size <= 4000) set(await f.text().catch(() => ''))
        }}
      />
      <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{body}</pre>
      <EditorForm
        fields={[
          ['title', 'Sample title'],
          ['category', 'Document category'],
          ['expiry', 'Expiry', 'date'],
          [
            'site',
            'Access',
            [
              ['HQ', 'Head office only'],
              ...outlets()
                .filter((o) => o.active)
                .map((o) => [o.id, o.name] as [string, string]),
            ],
          ],
        ]}
        label="Save text version"
        submit={(v) => fileDemo(v.title, v.category, v.expiry, body, v.site)}
      />
      {notice}
      {documents().map((d) => (
        <details key={d.id} className="panel">
          <summary>
            {d.title} · {d.category} · {d.site} · {d.id} · {d.expiry < today() ? 'Expired' : d.expiry}
          </summary>
          <p>{d.body}</p>
          <button onClick={() => run(() => archive(d.id, !d.archived))}>
            {d.archived ? 'Restore' : 'Archive'}
          </button>
        </details>
      ))}
    </>
  )
}
