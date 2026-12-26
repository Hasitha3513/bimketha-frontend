import { payouts } from '../finance/disbursement'
import { cashRows } from '../finance/adjustments'
import { useState } from 'react'
import { agentRequest, requests, reviewAgent, leaders, suggestions, dismiss } from './agent'
import { today } from '../../shared/storage'
import { EditorForm, skuOptions, choices, useNotice } from '../admin/controls'
export function AgentDesk({ owner, lang = 0 }: { owner?: string; lang?: number }) {
  const [period, set] = useState([today(), today()])
  const { notice, run } = useNotice()
  const t = (en: string, si: string, ta: string) => [en, si, ta][lang]
  return (
    <details className="panel">
      <summary>
        {t('Agent requests and ranking', 'නියෝජිත ඉල්ලීම් සහ ශ්‍රේණිය', 'முகவர் கோரிக்கைகள் மற்றும் தரம்')}
      </summary>
      {notice}
      {owner && (
        <>
          <EditorForm
            lang={lang}
            fields={[
              [
                'kind',
                t('Request', 'ඉල්ලීම', 'கோரிக்கை'),
                [
                  ['Assist', t('Assisted bag', 'ඇණවුම් සහාය', 'உதவி')],
                  ['Sample', t('Sample', 'සාම්පල', 'மாதிரி')],
                  ['Expense', t('Expense', 'වියදම', 'செலவு')],
                ],
              ],
              [
                'buyer',
                t('Consenting buyer ID for assistance', 'සහායට එකඟ වූ ගැනුම්කරුගේ අංකය', 'ஒப்புக்கொண்ட வாங்குபவர் எண்'),
                'text',
                '',
                true,
              ],
              ['sku', t('Product', 'නිෂ්පාදනය', 'பொருள்'), skuOptions()],
              ['qty', t('Quantity or expense LKR', 'ප්‍රමාණය හෝ වියදම', 'அளவு அல்லது செலவு'), 'count'],
              [
                'note',
                t(
                  'Consent or category and proof reference',
                  'කැමැත්ත හෝ වර්ගය සහ සාක්ෂිය',
                  'ஒப்புதல் அல்லது வகை மற்றும் சான்று',
                ),
              ],
            ]}
            submit={(v) => agentRequest(v.kind, +v.sku, +v.qty, v.note, v.buyer)}
          />
          {suggestions().map((l) => (
            <p key={l.id}>
              {t('Local follow-up suggestion', 'ආදර්ශ පසු විපරම', 'உள்ளூர் பரிந்துரை')} · {l.name} · {l.due}{' '}
              <button onClick={() => run(() => dismiss(l.id))}>{t('Dismiss', 'ඉවත් කරන්න', 'நீக்கு')}</button>
            </p>
          ))}
        </>
      )}
      {requests()
        .filter((r) => !owner || r.agent === owner)
        .map((r) => (
          <article key={r.id}>
            <p>
              {r.id} · {r.agent} · {r.kind} · SKU {r.sku + 1} × {r.qty} · {r.note} · {r.state} {r.proof}{' '}
              {r.movement} {r.order}
            </p>
            {r.kind === 'Expense' &&
              cashRows()
                .filter((x) => x.ref === r.id)
                .map((x) => (
                  <p key={x.id}>
                    {x.id} · {x.entry?.status} ·{' '}
                    {payouts().some((p) => p.voucher === x.id)
                      ? t('Reimbursed', 'ගෙවා ඇත', 'செலுத்தப்பட்டது')
                      : '—'}
                  </p>
                ))}
            {!owner &&
              ['Pending', 'Approved', 'Issued'].includes(r.state) &&
              (r.state === 'Pending' || r.kind === 'Sample') && (
                <EditorForm
                  key={r.state}
                  fields={[
                    [
                      'step',
                      'Decision',
                      r.state === 'Pending'
                        ? choices('Rejected', 'Approved')
                        : choices(r.state === 'Approved' ? 'Issued' : 'Returned'),
                    ],
                    ['proof', 'Review evidence'],
                  ]}
                  submit={(v) => reviewAgent(r.id, v.step, v.proof)}
                />
              )}
          </article>
        ))}
      <EditorForm
        lang={lang}
        fields={[
          ['from', t('From', 'සිට', 'தொடக்கம்'), 'date', period[0]],
          ['to', t('Through', 'දක්වා', 'முடிவு'), 'date', period[1]],
        ]}
        submit={(v) => {
          leaders(v.from, v.to)
          set([v.from, v.to])
        }}
      />
      {leaders(period[0], period[1])
        .filter((l) => !owner || l.agent === owner)
        .map((l) => (
          <p key={l.agent}>
            #{l.rank} · {l.agent} · Rs. {l.sales}
          </p>
        ))}
    </details>
  )
}
