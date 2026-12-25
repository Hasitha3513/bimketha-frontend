import { diagnostics } from './health'
import { useState } from 'react'
import { exportPlan, inspectPlan, restore, rollback } from './restore'
import { pendingSales } from '../pos/register'
import { read } from '../../shared/storage'
export function Recovery() {
  const [report, set] = useState(''),
    [preview, show] = useState<Awaited<ReturnType<typeof inspectPlan>>>(),
    [text, load] = useState('')
  const [events, add] = useState<string[]>([])
  async function execute(work: () => Promise<string>) {
    try {
      set(await work())
    } catch (e) {
      set((e as Error).message)
      add((a) => [new Date().toLocaleString() + ' · ' + (e as Error).message, ...a])
    }
  }
  return (
    <>
      <h2>Local health and recovery</h2>
      <p>
        POS receipts awaiting reconciliation · {pendingSales().length}. External services are not connected.
      </p>
      <button
        onClick={() =>
          execute(async () => {
            const status = await diagnostics()
            if (status.includes('failed')) add((a) => [new Date().toLocaleString() + ' · ' + status, ...a])
            return status
          })
        }
      >
        Check this browser
      </button>
      <h3>Policy preview backup</h3>
      <p>
        Only validated commercial demonstration settings are eligible. No accounts, sessions, documents or
        business records. Restore as drafts in an empty policy workspace only. Checksum detects file damage,
        not authorship.
      </p>
      <button
        onClick={() =>
          execute(async () => {
            const url = URL.createObjectURL(new Blob([await exportPlan()], { type: 'application/json' }))
            const a = document.createElement('a')
            a.href = url
            a.download = 'Bimketha-policy-demo.json'
            a.click()
            URL.revokeObjectURL(url)
            return 'Download requested'
          })
        }
      >
        Export demo settings
      </button>
      <label>
        Inspect saved settings
        <input
          type="file"
          accept=".json"
          onChange={(e) => {
            const file = e.target.files?.[0]
            show(undefined)
            if (file)
              execute(async () => {
                if (file.size > 1000000) throw Error('File too large')
                const raw = await file.text(),
                  data = await inspectPlan(raw)
                load(raw)
                show(data)
                return 'Reviewed file structure'
              })
          }}
        />
      </label>
      {preview && (
        <section>
          <p>
            {new Date(preview.at).toLocaleString()} · {preview.plans.length} settings · {preview.conflicts}{' '}
            conflicts
          </p>
          <button
            disabled={!!preview.conflicts || preview.before !== '[]'}
            onClick={() =>
              confirm('Restore as drafts?') &&
              execute(async () => {
                await restore(text, preview.before)
                show(undefined)
                return 'Restored drafts'
              })
            }
          >
            Confirm restore
          </button>
        </section>
      )}
      {!!read('previewRollback', null) && (
        <button
          onClick={() =>
            confirm('Undo the last unmodified import?') &&
            execute(async () => {
              rollback()
              return 'Restoration undone'
            })
          }
        >
          Undo import
        </button>
      )}
      <p role="status">{report}</p>
      {!!events.length && (
        <p>Preserve original data, check browser permissions, quota and the backup file before retrying.</p>
      )}
      {events.map((e, i) => (
        <p key={i}>{e}</p>
      ))}
    </>
  )
}
