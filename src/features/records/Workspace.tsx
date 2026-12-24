import { useState } from 'react'
import { operator, read, save } from '../../shared/storage'
import { Grid, Empty, Export } from '../admin/ui'
import { EditorForm, useNotice, type Field } from '../admin/controls'
import { directory, groups, labels, flow, rows, upsert, transition, route, type Screen } from './directory'
import { Insight } from './Insight'

export function Workspace() {
  const initial = new URLSearchParams(location.hash.split('?')[1]).get('module')
  const [screen, select] = useState(
    directory.find((x) => x.id === initial) || directory.find((x) => x.group === 'Head office ERP')!,
  )
  const [q, search] = useState(''),
    [group, choose] = useState(screen.group)
  const favorites = read<string[]>('favorites', []),
    selected = (x: Screen) => favorites.includes(x.id)
  const list = directory.filter(
    (s) =>
      (q ||
        s.group === group ||
        group === 'Everything' ||
        (group === 'Pinned' && favorites.includes(s.id))) &&
      (s.title + ' ' + s.id + ' ' + s.group).toLowerCase().includes(q.trim().toLowerCase()),
  )
  const visible = list.includes(screen) ? screen : list[0] || screen
  const saved = selected(visible)
  function visit(s: Screen) {
    select(s)
    history.replaceState(null, '', '#records?module=' + s.id)
  }
  return (
    <>
      <div className="tools">
        <select
          aria-label="Workspace"
          value={group}
          onChange={(e) => {
            const name = e.target.value
            search('')
            choose(name)
            const target = directory.find(
              (s) =>
                s.group === name ||
                name === 'Everything' ||
                (name === 'Pinned' && favorites.includes(s.id)),
            )
            if (target) visit(target)
          }}
        >
          {['Everything', 'Pinned', ...groups].map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
        <input
          type="search"
          aria-label="Find module"
          value={q}
          placeholder="Search all modules"
          onChange={(e) => search(e.target.value)}
        />
        <span className="tag">
          {list.length} / {directory.length}
        </span>
        <select
          aria-label="Demo operator"
          value={operator()}
          onChange={(e) => save('operator', e.target.value)}
        >
          <option>Manager</option>
          <option>Reviewer</option>
          <option>Accounts</option>
        </select>
      </div>
      <div className="records">
        <div className="moduleList">
          {list.map((s) => (
            <button key={s.id} className={s.id === visible.id ? 'current' : ''} onClick={() => visit(s)}>
              {s.title}
            </button>
          ))}
        </div>
        {list.length ? (
          <section key={visible.id}>
            <small>
              {visible.group} · {visible.id}
            </small>
            <div className="line">
              <h2>{visible.title}</h2>
              <div className="actions">
                <button
                  onClick={() =>
                    save(
                      'favorites',
                      saved ? favorites.filter((id) => id !== visible.id) : [...favorites, visible.id],
                    )
                  }
                >
                  {saved ? 'Unpin' : 'Pin'}
                </button>
                <a className="primary" href={route(visible)}>
                  Open related tools
                </a>
              </div>
            </div>
            <Insight screen={visible} />
            <Register s={visible} />
          </section>
        ) : (
          <Empty text="No matching modules." />
        )}
      </div>
    </>
  )
}
type Row = ReturnType<typeof rows>[number]
function Register({ s }: { s: Screen }) {
  const [draft, edit] = useState<Row | null | undefined>(undefined),
    [text, query] = useState(''),
    [filter, status] = useState('Active')
  const { run, notice } = useNotice(),
    names = labels(s),
    steps = flow(s),
    records = rows(s)
  const shown = records.filter(
    (r) =>
      (filter === 'Active' ? r.status !== 'Archived' : r.status === filter) &&
      r.values.join(' ').toLowerCase().includes(text.toLowerCase()),
  )
  const fields: Field[] = names.map((n, i) => [
    String(i),
    /password|secret|token|card number|bank account|^nic$|^pin$/i.test(n) ? 'Sample reference' : n,
    /date|birthday/i.test(n)
      ? 'date'
      : /^(amount|price|quantity|units|weight|points|cost|rate|grams per pack|waste)$/i.test(n)
        ? 'zero'
        : 'text',
    draft?.values[i],
    i >= 2,
  ])
  return (
    <>
      <h2>{s.title} register</h2>
      <p className="muted">
        {steps.join(' → ')} · Local records. Use the linked tools for inventory and financial transactions.
      </p>
      <div className="tools">
        <input
          type="search"
          placeholder="Search entries"
          aria-label="Search entries"
          value={text}
          onChange={(e) => query(e.target.value)}
        />
        <select aria-label="Filter by state" value={filter} onChange={(e) => status(e.target.value)}>
          {[...new Set(['Active', ...steps, 'Rejected', 'Archived'])].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <button className="primary" onClick={() => edit(null)}>
          Add entry
        </button>
        <Export
          name={s.title}
          rows={[
            [...names, 'State', 'Maker', 'Reviewer'],
            ...shown.map((r) => [...r.values, r.status, r.by, r.reviewer]),
          ]}
        />
      </div>
      {draft !== undefined && (
        <EditorForm
          key={draft?.id || 'new'}
          title={draft ? 'Edit entry' : 'New entry'}
          fields={fields}
          submit={(v) => {
            upsert(
              s,
              names.map((_, i) => v[i]),
              draft ?? undefined,
            )
            edit(undefined)
            query('')
            status('Active')
          }}
        >
          <button type="button" onClick={() => edit(undefined)}>
            Cancel
          </button>
        </EditorForm>
      )}
      {notice}
      {!shown.length ? (
        <Empty text="No matching entries." />
      ) : (
        <Grid head={[...names, 'State', 'Actions']}>
          {shown.map((r) => {
            const next = steps[steps.indexOf(r.status) + 1]
            return (
              <tr key={r.id}>
                {r.values.map((x, i) => (
                  <td key={i}>{x}</td>
                ))}
                <td>
                  {r.status}
                  <small>
                    {r.by} {r.reviewer} {r.reason}
                  </small>
                </td>
                <td>
                  <div className="actions">
                    {r.status === 'Archived' ? (
                      <button onClick={() => run(() => transition(s, r, 'restore'))}>Restore</button>
                    ) : (
                      <>
                        {[steps[0], 'Open', 'Rejected'].includes(r.status) && (
                          <button onClick={() => edit(r)}>Edit</button>
                        )}
                        {next && r.status !== 'Rejected' && (
                          <button onClick={() => run(() => transition(s, r, 'next'), next)}>
                            Move to {next}
                          </button>
                        )}
                        {r.status === 'In review' ? (
                          <button
                            onClick={() => {
                              const why = prompt('Reason for rejection')
                              if (why) run(() => transition(s, r, 'reject', why))
                            }}
                          >
                            Reject
                          </button>
                        ) : (
                          !['Posted', 'Settled'].includes(r.status) && (
                            <button onClick={() => run(() => transition(s, r, 'archive'))}>Archive</button>
                          )
                        )}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            )
          })}
        </Grid>
      )}
    </>
  )
}
