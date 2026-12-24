import { useEffect, useState } from 'react'
import { operator, save, subscribe, today } from '../../shared/storage'
import {
  actions,
  sources,
  rules,
  jobs,
  preview,
  evaluate,
  propose,
  setRule,
  resolve,
  type Rule,
} from './rules'
import { useNotice, EditorForm } from '../admin/controls'
import { Empty, Metrics } from '../admin/ui'
export function useRules() {
  const [problem, error] = useState('')
  useEffect(() => {
    let pending = false,
      live = true
    function schedule() {
      if (pending) return
      pending = true
      queueMicrotask(() => {
        try {
          if (live) {
            evaluate()
            error('')
          }
        } catch (e) {
          error(String(e))
        } finally {
          pending = false
        }
      })
    }
    schedule()
    const interval = setInterval(schedule, 60000),
      off = subscribe(schedule)
    return () => {
      live = false
      clearInterval(interval)
      off()
    }
  }, [])
  return problem
}
export function Automation() {
  const [prior, edit] = useState<Rule>(),
    [draft, change] = useState({
      name: 'Low stock',
      source: sources[0] as Rule['source'],
      comparison: 'At most' as Rule['comparison'],
      value: 10,
      owner: 'Manager',
      action: actions[0] as Rule['action'],
      start: today(),
      end: '2099-12-31',
    })
  const list = rules(),
    tasks = jobs(),
    matches = preview(draft),
    { run, notice } = useNotice()
  const options = ['Manager', 'Reviewer', 'Accounts']
  const choose = (name: keyof typeof draft, label: string, values: readonly string[]) => (
    <label>
      {label}
      <select value={draft[name]} onChange={(e) => change({ ...draft, [name]: e.target.value })}>
        {values.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  )
  const field = (name: keyof typeof draft, label: string, type = 'text') => (
    <label>
      {label}
      <input
        required
        type={type}
        min={type === 'number' ? 0 : undefined}
        value={draft[name]}
        onChange={(e) => change({ ...draft, [name]: type === 'number' ? +e.target.value : e.target.value })}
      />
    </label>
  )
  return (
    <>
      <Metrics
        values={[
          ['Active', list.filter((x) => x.state === 'Active').length],
          ['Pending review', list.filter((x) => x.state === 'Pending').length],
          ['Open tasks', tasks.filter((x) => x.status !== 'Resolved').length],
          [
            'Risk cases',
            tasks.filter((x) => x.action === 'Open risk case' && x.status !== 'Resolved').length,
          ],
        ]}
      />
      <div className="tools">
        <label>
          Demo operator
          <select value={operator()} onChange={(e) => save('operator', e.target.value)}>
            {options.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <button onClick={() => run(evaluate, 'Evaluation complete')}>Run now</button>
      </div>
      <p>
        Active rules run on local changes and once per minute while administration is open. Each version
        creates at most one task per matching reference.
      </p>
      <form
        className="panel form"
        onSubmit={(e) => {
          e.preventDefault()
          run(() => {
            propose(draft, prior)
            edit(undefined)
          }, 'Ready for another operator to review')
        }}
      >
        <h2>{prior ? 'Revise ' + prior.name : 'New automation'}</h2>
        {field('name', 'Rule name')}
        {choose('source', 'When', sources)}
        {choose('comparison', 'Condition', ['At most', 'At least', 'Equal'])}
        {field('value', 'Threshold', 'number')}
        {choose('action', 'Then', actions)}
        {choose('owner', 'Assigned to', options)}
        {field('start', 'Start', 'date')}
        {field('end', 'End', 'date')}
        <button className="primary">Submit rule</button>
        {prior && (
          <button type="button" onClick={() => edit(undefined)}>
            Save as new instead
          </button>
        )}
      </form>
      {notice}
      <details className="panel">
        <summary>Preview · {matches.length} matches in current data</summary>
        {matches.map((x) => (
          <p key={x.id}>
            {x.label} · {x.n}
          </p>
        ))}
      </details>
      <div className="split">
        <section>
          <h2>Version history</h2>
          {!list.length && <Empty text="Create a rule to start." />}
          {list.map((r) => (
            <article className="panel" key={r.id + r.version}>
              <h3>
                {r.name} · v{r.version}
              </h3>
              <span className="tag">{r.state}</span>
              <p>
                {r.source} · {r.comparison} {r.value} → {r.action} · {r.owner}
              </p>
              <p>
                {r.start} – {r.end} · {r.by} {r.checked && '→ ' + r.checked}
              </p>
              <div className="actions">
                {r.state === 'Pending' ? (
                  <>
                    <button disabled={r.by === operator()} onClick={() => run(() => setRule(r, 'Active'))}>
                      Approve
                    </button>
                    <button
                      disabled={r.by === operator()}
                      onClick={() => run(() => setRule(r, 'Rejected'))}
                    >
                      Reject
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => {
                      edit(r)
                      change(r)
                      window.scrollTo(0, 0)
                    }}
                  >
                    Use this version
                  </button>
                )}
                {['Active', 'Paused'].includes(r.state) && (
                  <button onClick={() => run(() => setRule(r, r.state === 'Active' ? 'Paused' : 'Active'))}>
                    {r.state === 'Active' ? 'Pause' : 'Resume'}
                  </button>
                )}
              </div>
            </article>
          ))}
        </section>
        <section>
          <h2>Assigned work</h2>
          {!tasks.length && <Empty />}
          {tasks.map((j) => (
            <article className="panel" key={j.key}>
              <span className="tag">{j.status}</span>
              <p>
                {j.name} · {j.action} · {j.owner}
              </p>
              <a href={j.link}>
                {j.label} · {j.n}
              </a>
              <p>{j.notes}</p>
              {j.status !== 'Resolved' && (
                <EditorForm
                  fields={[['notes', 'Update']]}
                  label={j.status === 'Open' ? 'Start task' : 'Resolve'}
                  submit={(v) => resolve(j.key, v.notes)}
                />
              )}
            </article>
          ))}
        </section>
      </div>
    </>
  )
}
