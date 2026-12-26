import { test } from 'node:test'
import assert from 'node:assert/strict'
import { directory, flow, rows, transition, upsert } from '../src/features/records/directory.ts'
import { assignTask } from '../src/features/records/actions.ts'
import { read, save } from '../src/shared/storage.ts'
import { scenario } from './workspace-fixtures.mjs'

const data = new Map()
globalThis.window = new EventTarget()
globalThis.localStorage = { getItem: key => data.get(key) ?? null, setItem: (k,v) => data.set(k,v) }

test('all 310 workspaces complete individual evidence paths without automatic posting', () => {
  assert.equal(directory.length, 310)
  for (const s of directory) {
    data.clear()
    const valid = scenario(s)
    const id = upsert(s, valid, undefined, 'Accounts', '2099-04-01')
    const current = () => rows(s)[0]
    const draft = current()
    assert.equal(draft.owner, 'Accounts', s.id)
    assert.throws(() => upsert(s, valid, undefined, 'Accounts', '2099-04-01'), /identical open entry/)
    assert.equal(rows(s).length, 1)
    assignTask(s, draft)
    assert.throws(() => assignTask(s, draft))
    assert.equal(read('ruleTasks', [])[0].rule, s.id)
    transition(s, draft, 'archive')
    assert.throws(() => transition(s, draft, 'next'))
    transition(s, current(), 'restore')
    upsert(s, valid, current())
    const steps = flow(s)
    for (const step of steps.slice(1)) {
      if (current().status === 'In review') {
        assert.throws(() => transition(s, current(), 'next', s.proof))
        save('operator', 'Reviewer')
        transition(s, current(), 'reject', 'Correct evidence')
        save('operator', 'Manager')
        upsert(s, valid, current())
        transition(s, current(), 'next')
        save('operator', 'Reviewer')
      }
      if (step === steps.at(-1)) assert.throws(() => transition(s, current(), 'next'))
      transition(s, current(), 'next', 'Sample ' + s.proof)
      assert.equal(current().status, step, s.id)
    }
    const final = current()
    assert.equal(final.id, id)
    assert.equal(final.proof, 'Sample ' + s.proof)
    assert.equal(final.history.at(-1).status, steps.at(-1))
    assert.ok(final.assessment.allowed)
    assert.throws(() => transition(s, final, 'next', 'Duplicate'))
    assert.equal(final.posting, undefined)
    for (const key of ['journal','journals','purchases','accounts','batches','shifts'])
      assert.deepEqual(read(key, []), [], s.id)
  }
})

import { conflictingIds } from '../src/features/records/directory.ts'

for (const mode of ['restore', 'revise']) {
  test('recovering an entry rejects identical drafts atomically · ' + mode, () => {
    const skipped = []
    let checked = 0
    for (const s of directory) {
      data.clear()
      const steps = flow(s)
      if (mode === 'revise' && steps.length === 2) {
        skipped.push(s.id)
        continue
      }
      const input = scenario(s)
      const write = prior => upsert(s, input.map(x => ' ' + x + ' '), prior, 'Accounts')
      const id = write()
      const row = () => rows(s).find(r => r.id === id)
      assert.equal(write(row()), id)
      assignTask(s, row())
      transition(s, row(), mode === 'restore' ? 'archive' : 'next')
      const old = row()
      const other = upsert(s, input, undefined, 'Accounts')
      const snapshot = [...data]
      assert.throws(() => transition(s, old, mode), /identical open entry/, s.id)
      assert.deepEqual([...data], snapshot, s.id)
      const conflict = rows(s).find(r => r.id === other)
      transition(s, conflict, 'archive')
      if (!checked) {
        const before = [...data]
        const write = localStorage.setItem
        localStorage.setItem = () => { throw Error('Quota exceeded') }
        try {
          assert.throws(() => transition(s, old, mode), /Quota exceeded/)
          assert.deepEqual([...data], before)
        } finally { localStorage.setItem = write }
      }
      transition(s, old, mode)
      assert.equal(row().status, steps[0])
      assert.deepEqual(row().history.slice(0,-1),old.history)
      assert.equal(read('ruleTasks', []).length, 1)
      assert.throws(() => transition(s, old, mode), /Refresh/)
      assert.equal(rows(s).filter(r => r.status === steps[0]).length, 1)
      assert.equal(rows(s).length, 2)
      checked++
    }
    assert.deepEqual(skipped, mode === 'revise' ? ['UX-15-003'] : [])
    assert.equal(checked, mode === 'restore' ? 310 : 309)
  })
}

test('legacy open conflicts are reported without mutation and rejection history survives archive', () => {
  data.clear()
  const s = directory.find(x => flow(x)[1] === 'In review')
  const v = scenario(s)
  const id = upsert(s, v)
  const row = () => rows(s).find(r => r.id === id)
  transition(s, row(), 'next')
  save('operator', 'Reviewer')
  transition(s, row(), 'reject', 'Missing proof')
  transition(s, row(), 'archive')
  transition(s, row(), 'restore')
  assert.equal(row().status, 'Rejected')
  assert.equal(row().reason, 'Missing proof')
  const a = upsert(s, v, undefined, 'Manager')
  const b = upsert(s, v, undefined, 'Accounts')
  const list = rows(s)
  assert.equal(conflictingIds(list,flow(s)[0]).size, 0)
  const second = list.find(r => r.id === b)
  assert.throws(() => upsert(s,v,second,'Manager'), /identical open entry/)
  second.owner = 'Manager'
  second.values[0] += ' '
  save('register.' + s.key, list)
  const before = [...data]
  assert.deepEqual(conflictingIds(rows(s),flow(s)[0]), new Set([a,b]))
  assert.deepEqual([...data], before)
})
