import { sources, recheck } from './links'
import { actionFor, assignTask, jobKey, post } from './actions'
import { jobs } from '../automation/rules'
import { policies } from './policies/index'
import { conflictingIds, inputs, required, checkRecord } from './directory'
import { useState } from 'react'
import { operator, read, save, today } from '../../shared/storage'
import { Grid, Empty, Export } from '../admin/ui'
import { EditorForm, choices, useNotice, type Field } from '../admin/controls'
import { directory, groups, labels, flow, rows, upsert, transition, route, type Screen } from './directory'
import { OperationsSummary } from './OperationsSummary'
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
            <div className="panel">
              <strong>{visible.task}</strong>
              <p>Confirm before closing · {visible.proof}</p>
              <a href={route(visible)}>Open {visible.tool}</a>
            </div>
            <Insight screen={visible} />
            <OperationsSummary id={visible.id} />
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
function SourceComparison({screen, entry}: {screen:Screen; entry:Row}) {
  const [opened, setOpened] = useState(false)
  const names = labels(screen)
  const current = opened && entry.reference ? sources(screen).find(item => item.id === entry.reference) : undefined
  return <details onToggle={event=>setOpened(event.currentTarget.open)}>
    <summary>Review evidence</summary>
    {opened && <>
      <p>{screen.task} · {entry.id}</p>
      {entry.reference && <p role="status">{current?.label || 'Source no longer eligible'} · {entry.reference}</p>}
      <dl>{names.map((name,i)=>{
        const live = current?.values[name]
        const saved = entry.values[i]
        const changed = typeof live === 'number' ? !saved?.trim() || +saved !== live : live !== undefined && saved !== live
        return <div key={i}>
          <dt>{name}</dt><dd>{saved || '—'}{changed && <strong> · Current value {live}</strong>}</dd>
        </div>
      })}</dl>
      <p>{screen.proof} · {entry.proof || 'No proof recorded'}</p>
      <p>{entry.posting ? entry.posting.label+' · '+entry.posting.ref : 'No posting from this entry'}</p>
      <a href={route(screen)}>Open {screen.tool}</a>
    </>}
  </details>
}
function Register({ s }: { s: Screen }) {
  const [source, link] = useState('')
  const [draft, edit] = useState<Row | null | undefined>(undefined),
    [text, query] = useState(''),
    [filter, status] = useState('Active'),
    [sort, order] = useState('latest'),
    [page, turn] = useState(0),
    [checks, check] = useState<Record<string, string>>({}),
    [mine, own] = useState(false)
  const { run, notice } = useNotice(),
    names = labels(s),
    steps = flow(s),
    records = rows(s)
  const conflicts = conflictingIds(records, steps[0])
  const taskIds = new Set(jobs().map((t) => t.key))
  const linked = draft === undefined ? [] : sources(s)
  const snapshot = linked.find((item) => item.id === source)
  const [focus, locate] = useState(
    () => new URLSearchParams(location.hash.split('?')[1]).get('entry') || '',
  )
  const shown = records.filter(
    (r) =>
      (!focus || r.id === focus) &&
      (!mine || r.owner === operator()) &&
      (focus || (filter === 'Active' ? r.status !== 'Archived' : r.status === filter)) &&
      [r.id, r.owner, r.reference, r.posting?.ref, ...r.values].join(' ').toLowerCase().includes(text.trim().toLowerCase()),
  ).sort((a, b) => sort === 'due' ? (a.due || '9999').localeCompare(b.due || '9999')
    : sort === 'first' ? a.values[0].localeCompare(b.values[0], 'en', {numeric: true})
    : (b.at || 0) - (a.at || 0))
  const pages = Math.max(1, Math.ceil(shown.length / 20))
  const currentPage = Math.min(page, pages - 1)
  const policy = policies[s.id]
  const [preview, inspect] = useState<string>('')
  const fields: Field[] = inputs(s).map((input, i) => {
    const { label, kind, options } = input
    const name = /password|secret|token|card number|bank account|account number|^nic$|pin$|^otp$/i.test(
      label,
    )
      ? label + ' · sample reference only'
      : label
    return [
      String(i),
      kind === 'percent' ? name + ' (%)' : name,
      options ? choices(...options) : kind,
      snapshot?.values[label] ?? draft?.values[i],
      !required(s, input, i),
    ]
  })
  function evaluate(data: Record<string, string>) {
    try {
      const values = names.map((_, i) => (data[i] || '').trim())
      recheck(s, source, names, values)
      const result = checkRecord(s, values, source)
      inspect((result.allowed ? 'Ready · ' : 'On hold · ') + result.summary)
    } catch (e) {
      inspect((e as Error).message)
    }
  }
  fields.push(
    ['owner', 'Assign to', choices('Manager', 'Reviewer', 'Accounts'), draft?.owner || operator()],
    ['due', 'Due date', 'date', draft?.due, true],
  )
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
          onChange={(e) => { query(e.target.value); turn(0) }}
        />
        <select aria-label="Filter by state" value={filter} onChange={(e) => { status(e.target.value); locate(''); turn(0) }}>
          {[...new Set(['Active', ...steps, 'Rejected', 'Archived'])].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select aria-label="Sort entries" value={sort} onChange={e => { order(e.target.value); turn(0) }}>
          <option value="latest">Recently changed</option>
          <option value="due">Due date</option>
          <option value="first">First field</option>
        </select>
        <button onClick={() => print()} disabled={!shown.length}>Print page</button>
        <button aria-pressed={mine} onClick={() => { own(!mine); turn(0) }}>
          {mine ? 'Show everyone' : 'Assigned to me'}
        </button>
        <button
          className="primary"
          onClick={() => {
            inspect('')
            locate('')
            link('')
            edit(null)
          }}
        >
          Add entry
        </button>
        <Export
          name={s.title}
          rows={[
            [...names, 'Check result', 'Eligible', 'State', 'Maker', 'Reviewer', 'Owner', 'Due', s.proof],
            ...shown.map((r) => [
              ...names.map((_, i) => r.values[i] || ''),
              r.assessment?.summary,
              r.assessment?.allowed ? 'Yes' : 'No',
              r.status,
              r.by,
              r.reviewer,
              r.owner,
              r.due,
              r.proof,
            ]),
          ]}
        />
      </div>
      {focus && <button onClick={() => locate('')}>Show all entries</button>}
      {draft !== undefined && (linked.length > 0 || source) && (
        <div className="tools">
          <label>
            Use local data{' '}
            <select
              value={source}
              onChange={(e) => {
                link(e.target.value)
                inspect('')
              }}
            >
              <option value="">Manual scenario</option>
              {source && !snapshot && (
                <option disabled value={source}>
                  Unavailable · select another
                </option>
              )}
              {linked.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label} · {r.id}
                </option>
              ))}
            </select>
          </label>
          {source && s.id === 'UX-13-021' && <small>Redeemed value includes reserved balances.</small>}
          {source && <small>Linked values must still match the source when reviewed.</small>}
        </div>
      )}
      {draft !== undefined && (
        <EditorForm
          key={(draft?.id || 'new') + '/' + source}
          title={draft ? 'Edit entry' : 'New entry'}
          fields={fields}
          onValues={evaluate}
          submit={(v) => {
            upsert(
              s,
              names.map((_, i) => v[i]),
              draft ?? undefined,
              v.owner,
              v.due,
              source || undefined,
            )
            edit(undefined)
            query('')
            status('Active')
            order('latest')
            turn(0)
            own(false)
          }}
        >
          <div className="decision">
            <strong>{s.task}</strong>
            <p>Required for review · {policy.inputs.map((i) => i.label).join(' · ')}</p>
            {s.id === 'UX-14-014' && <p>Separate the answer options with |</p>}
            <output aria-live="polite">{preview || 'Enter values to preview the result.'}</output>
          </div>
          <button type="button" onClick={() => edit(undefined)}>
            Cancel
          </button>
        </EditorForm>
      )}
      {notice}
      {pages > 1 && <nav className="tools" aria-label="Entry pages">
        <button disabled={!currentPage} onClick={() => turn(currentPage - 1)}>Previous page</button>
        <span role="status">Page {currentPage + 1} of {pages} · {shown.length} entries</span>
        <button disabled={currentPage === pages - 1} onClick={() => turn(currentPage + 1)}>Next page</button>
      </nav>}
      {!shown.length ? (
        <Empty text="No matching entries." />
      ) : (
        <Grid head={[...names, 'Decision', 'State', 'Actions']}>
          {shown.slice(currentPage * 20, (currentPage + 1) * 20).map((r) => {
            const action = actionFor(s, r)
            const next = steps[steps.indexOf(r.status) + 1],
              last = next === steps.at(-1)
            return (
              <tr key={r.id}>
                {names.map((_, i) => (
                  <td key={i}>{r.values[i]}</td>
                ))}
                <td>
                  {conflicts.has(r.id) && <strong>Duplicate open entry · review before continuing</strong>}
                  {r.assessment ? (
                    <>
                      <b>{r.assessment.allowed ? 'Checked' : 'On hold'}</b>
                      <small>{r.assessment.summary}</small>
                    </>
                  ) : (
                    <small>Earlier version · review required</small>
                  )}
                </td>
                <td>
                  {r.status}
                  <small>
                    {r.owner} {r.due}{' '}
                    {r.due && r.due < today() && next && r.status !== 'Archived' && ' · Overdue'}
                  </small>
                  <small>
                    {r.id} {r.reference && ' · Source ' + r.reference}
                  </small>
                  {r.posting && (
                    <small>
                      {r.posting.label} · {r.posting.ref}
                    </small>
                  )}
                  {r.proof && (
                    <small>
                      {s.proof} · {r.proof}
                    </small>
                  )}
                  <SourceComparison screen={s} entry={r} />
                  <details>
                    <summary>History</summary>
                    {r.history?.map((entry, i) => (
                      <p key={i}>
                        {new Date(entry.at).toLocaleString()} · {entry.by} · {entry.status} · {entry.note}
                      </p>
                    ))}
                  </details>
                  <small>
                    {r.by} {r.reviewer} {r.reason}
                  </small>
                </td>
                <td>
                  {action && (
                    <details>
                      <summary>{action.label}</summary>
                      <EditorForm
                        fields={action.fields}
                        label={action.label}
                        submit={(data) => {
                          post(s, r, data)
                        }}
                      />
                    </details>
                  )}
                  <div className="actions">
                    {r.status !== 'Archived' &&
                      (taskIds.has(jobKey(s, r)) ? (
                        <a href="#automation">Assigned work</a>
                      ) : (
                        <button onClick={() => run(() => assignTask(s, r), 'Added to assigned work')}>
                          Assign follow-up
                        </button>
                      ))}
                    {steps.indexOf(r.status) > 0 && next && r.by === operator() && (
                      <button onClick={() => run(() => transition(s, r, 'revise'))}>
                        Return for correction
                      </button>
                    )}
                    {r.status === 'Archived' ? (
                      <button onClick={() => run(() => transition(s, r, 'restore'))}>Restore</button>
                    ) : (
                      <>
                        {[steps[0], 'Open', 'Rejected'].includes(r.status) && (
                          <button
                            onClick={() => {
                              inspect(
                                r.assessment
                                  ? (r.assessment.allowed ? 'Ready · ' : 'On hold · ') +
                                      r.assessment.summary
                                  : '',
                              )
                              link(r.reference || '')
                              edit(r)
                            }}
                          >
                            Edit
                          </button>
                        )}
                        {next && r.status !== 'Rejected' && (
                          <>
                            {last && (
                              <label>
                                {s.proof}
                                <input
                                  maxLength={180}
                                  value={checks[r.id] || ''}
                                  onChange={(e) => check({ ...checks, [r.id]: e.target.value })}
                                />
                              </label>
                            )}
                            <button
                              disabled={r.assessment?.allowed === false}
                              onClick={() =>
                                run(() => transition(s, r, 'next', last ? checks[r.id] || '' : ''), next)
                              }
                            >
                              {last ? s.task : 'Move to ' + next}
                            </button>
                          </>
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
