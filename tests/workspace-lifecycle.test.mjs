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
