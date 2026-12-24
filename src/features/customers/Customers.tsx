import { EditorForm, useNotice } from '../admin/controls'
import { issueCredit, verifications, verifyID } from '../account/services'
import { customers } from '../account/profiles.ts'
import { orders } from '../orders/fulfillment.ts'
import { Empty, Grid, useSearch } from '../admin/ui'
export function Customers() {
  const { run, notice } = useNotice()
  const { input, matches } = useSearch('Search by name, email or phone')
  const rows = customers().filter((u) => matches([u.ref, u.name, u.phone, u.email].join(' ')))
  return (
    <>
      <div className="tools">
        {input}
        <a href="/admin.html?studio=features&feature=access">Sign-in settings</a>
      </div>
      <Grid head={['Customer', 'Contact', 'Joined', '2FA simulation', 'Orders']}>
        {rows.map((u) => (
          <tr key={u.ref}>
            <td>
              {u.name}
              <small>{u.ref}</small>
            </td>
            <td>
              {u.email}
              <small>{u.phone}</small>
            </td>
            <td>{new Date(u.joined).toLocaleDateString('en-GB')}</td>
            <td>{u.factor ? 'On' : 'Off'}</td>
            <td>{orders(u).length}</td>
          </tr>
        ))}
      </Grid>
      {notice}
      {verifications().map((x) => (
        <section className="panel line" key={x.owner}>
          <b>
            {x.owner} · {x.alias}
          </b>
          {x.status}
          {x.status === 'Pending' && (
            <div className="actions">
              <button onClick={() => run(() => verifyID(x.owner, true))}>Verify sample ID</button>
              <button onClick={() => run(() => verifyID(x.owner, false))}>Decline ID</button>
            </div>
          )}
        </section>
      ))}
      <EditorForm
        title="Issue demo gift credit"
        fields={[
          ['ref', 'Member', customers().map((x) => [x.ref, x.name + ' · ' + x.ref])],
          ['amount', 'Amount LKR', 'count'],
          ['note', 'Reason'],
        ]}
        label="Issue credit"
        submit={(v) => issueCredit(v.ref, +v.amount, v.note)}
      />
      {!rows.length && <Empty text="Local customers appear after their first sign-in." />}
    </>
  )
}
