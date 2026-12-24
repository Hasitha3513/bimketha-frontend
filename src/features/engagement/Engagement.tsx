import { useState } from 'react'
import { activeUser, customers } from '../account/profiles'
import { plans } from '../community/community'
import {
  tickets,
  consent,
  messages,
  awards,
  courses,
  attempt,
  ticket,
  reply,
  toggleCourse,
  lesson,
  optIn,
  sendLocal,
  audience,
  changePlan,
} from './service'
import { EditorForm, Tabs, choices, useNotice } from '../admin/controls'
import { Grid, Empty } from '../admin/ui'
export function Engagement() {
  const [segment, select] = useState('All'),
    { run, notice } = useNotice()
  const all = tickets(),
    lessons = courses()
  return (
    <Tabs
      items={{
        Support: all.length ? (
          all.map((t) => (
            <section key={t.id} className="panel">
              <div className="line">
                <h2>{t.subject}</h2>
                <span className="tag">{t.status}</span>
              </div>
              <small>
                {t.owner} · {t.id}
              </small>
              <p>{t.message}</p>
              {t.response ? (
                <p>{t.response}</p>
              ) : (
                <EditorForm
                  fields={[['note', 'Response']]}
                  submit={(v) => reply(t.id, v.note)}
                  label="Reply and resolve"
                />
              )}
            </section>
          ))
        ) : (
          <Empty text="No requests from customer accounts yet." />
        ),
        Campaigns: (
          <>
            <div className="tools">
              <label>
                Audience{' '}
                <select value={segment} onChange={(e) => select(e.target.value)}>
                  {['All', 'Buyers', 'Agents', 'Franchise'].map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
              <span className="tag">{audience(segment).length} opted in</span>
            </div>
            <EditorForm
              title="In-browser campaign"
              fields={[['body', 'Message for local inboxes']]}
              submit={(v) => sendLocal(segment, v.body)}
              label="Publish to demo inboxes"
            />
            {messages().map((m) => (
              <p key={m.id} className="panel">
                {m.body}
                <small>
                  {m.segment} · {m.recipients.length} recipients
                </small>
              </p>
            ))}
          </>
        ),
        Academy: (
          <>
            <EditorForm
              title="Create a lesson and quiz"
              fields={[
                ['title', 'Course title'],
                ['body', 'Lesson'],
                ['question', 'Question'],
                ['answer', 'Expected answer'],
              ]}
              submit={(v) => lesson(v.title, v.body, v.question, v.answer)}
            />
            {notice}
            {lessons.map((item) => (
              <section key={item.id} className="panel">
                <h2>{item.title}</h2>
                <p>{item.content}</p>
                <div className="line">
                  <span>{awards().filter((x) => x.course === item.id).length} certificates</span>
                  <button onClick={() => run(() => toggleCourse(item.id))}>
                    {item.published ? 'Unpublish' : 'Publish course'}
                  </button>
                </div>
              </section>
            ))}
          </>
        ),
        Subscriptions: (
          <>
            {notice}
            {plans().length ? (
              <Grid head={['Account', 'Contents', 'Next date', 'Schedule', 'Status']}>
                {plans().map((p) => (
                  <tr key={p.id}>
                    <td>{customers().find((u) => u.ref === p.owner)?.name}</td>
                    <td>
                      {Object.entries(JSON.parse(p.contents))
                        .map(([i, n]) => window.BimContent.products[+i]?.name[0] + ' × ' + n)
                        .join(', ')}
                    </td>
                    <td>{p.due}</td>
                    <td>{p.days} days</td>
                    <td>
                      <button onClick={() => run(() => changePlan(p.id))}>
                        {p.status === 'active' ? 'Pause' : 'Resume'}
                      </button>
                    </td>
                  </tr>
                ))}
              </Grid>
            ) : (
              <Empty text="No recurring plans yet." />
            )}
          </>
        ),
      }}
    />
  )
}
export function Inbox({ lang }: { lang: number }) {
  const u = activeUser()
  if (!u) return null
  const t = (a: string, b: string, c: string) => [a, b, c][lang]
  return (
    <section className="partnerHub">
      <label>
        <input
          type="checkbox"
          style={{ width: 18 }}
          checked={!!consent()[u.ref]}
          onChange={(e) => optIn(e.target.checked)}
        />{' '}
        {t('Receive shop updates here', 'වෙළඳසැලේ පණිවිඩ ලබාගන්න', 'கடை அறிவிப்புகளைப் பெறவும்')}
      </label>
      {messages()
        .filter((m) => m.recipients.includes(u.ref))
        .map((m) => (
          <p key={m.id} className="panel">
            {m.body}
          </p>
        ))}
      <EditorForm
        lang={lang}
        title={t('Ask for help', 'සහාය ඉල්ලන්න', 'உதவி கேட்கவும்')}
        fields={[
          [
            'subject',
            t('Topic', 'මාතෘකාව', 'தலைப்பு'),
            choices(
              t('Order', 'ඇණවුම', 'ஆர்டர்'),
              t('Privacy', 'පෞද්ගලිකත්වය', 'தனியுரிமை'),
              t('Other', 'වෙනත්', 'மற்றவை'),
            ),
          ],
          ['text', t('Message', 'පණිවිඩය', 'செய்தி')],
        ]}
        submit={(v) => ticket(v.subject, v.text)}
        label={t('Submit', 'යවන්න', 'அனுப்பு')}
      />
      {tickets()
        .filter((x) => x.owner === u.ref)
        .map((x) => (
          <div key={x.id} className="panel">
            <b>
              {x.subject} · {x.id}
            </b>
            <p>{x.message}</p>
            <p>
              {x.response ||
                t('Waiting for reply', 'පිළිතුරක් බලාපොරොත්තුවෙන්', 'பதிலுக்காகக் காத்திருக்கிறது')}
            </p>
          </div>
        ))}
      {courses()
        .filter((c) => c.published)
        .map((c) => {
          const award = awards().find((x) => x.course === c.id && x.owner === u.ref)
          return (
            <div className="panel" key={c.id}>
              <h3>{c.title}</h3>
              <p>{c.content}</p>
              {award ? (
                <p>
                  {t('Certificate', 'සහතිකය', 'சான்றிதழ்')} · {u.name} · {award.id}
                </p>
              ) : (
                <EditorForm
                  lang={lang}
                  fields={[['answer', c.question]]}
                  submit={(v) => attempt(c.id, v.answer)}
                  label={t('Check answer', 'පිළිතුර පරීක්ෂා කරන්න', 'பதிலை சரிபார்க்கவும்')}
                />
              )}
            </div>
          )
        })}
    </section>
  )
}
