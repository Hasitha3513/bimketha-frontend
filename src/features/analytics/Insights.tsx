import { useState } from 'react'
import { follow, followups, insights } from './insights'
import { EditorForm } from '../admin/controls'
import { Export } from '../admin/ui'
import { today } from '../../shared/storage'
export function Insights() {
  const [period, set] = useState([today(), today()]),
    [result, show] = useState('')
  const report = insights(period[0], period[1])
  async function check() {
    try {
      const xml = await fetch('/sitemap.xml')
      if (!xml.ok) throw Error()
      const paths = new DOMParser()
        .parseFromString(await xml.text(), 'application/xml')
        .querySelectorAll('loc')
      if (!paths.length) throw Error()
      const missing: string[] = []
      for (const node of paths) {
        const path = new URL(node.textContent || '').pathname
        const response = await fetch(new URL(path, location.origin).pathname, { redirect: 'error' })
        const doc = new DOMParser().parseFromString(await response.text(), 'text/html')
        if (
          !response.ok ||
          !doc.title ||
          !doc.querySelector('meta[name=description]')?.getAttribute('content') ||
          !doc.querySelector('link[rel=canonical]')
        )
          missing.push(path)
      }
      show(paths.length + ' local pages · missing metadata ' + missing.length + ' ' + missing.join(' '))
    } catch {
      show('Could not check local sitemap. Confirm production preview and retry.')
    }
  }
  return (
    <>
      <h2>Local activity · consent at capture</h2>
      <p>
        Aggregate event counts, not unique visitors. Requires analytics enabled and member opt-in. No external
        analytics.
      </p>
      <EditorForm
        fields={[
          ['from', 'From', 'date', period[0]],
          ['to', 'Through', 'date', period[1]],
        ]}
        submit={(v) => {
          insights(v.from, v.to)
          set([v.from, v.to])
        }}
        label="Filter events"
      />
      {Object.entries(report.counts).map(([k, v]) => (
        <p key={k}>
          {k} · {v}
        </p>
      ))}
      <Export name="local-events" rows={[['Event', 'Count'], ...Object.entries(report.counts)]} />
      <button
        onClick={() => {
          show('Checking local metadata…')
          void check()
        }}
      >
        Check sitemap metadata
      </button>
      <p role="status">{result}</p>
      <h2>Executive review · local rules</h2>
      <p>
        Net POS {report.pos} · confirmed web {report.web} · current overdue{' '}
        {report.overdue.join(', ') || 'none'}
      </p>
      <p>{report.suggestion}</p>
      <EditorForm fields={[['note', 'Follow-up action']]} submit={(v) => follow(report, v.note)} />
      {followups().map((r) => (
        <p key={r.id}>
          {r.at} · {r.report.from} – {r.report.to} · POS {r.report.pos} · web {r.report.web} ·{' '}
          {r.report.suggestion} · {r.note}
        </p>
      ))}
    </>
  )
}
