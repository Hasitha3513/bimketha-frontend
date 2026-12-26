import {History} from './History'
import {useState} from 'react'
import { requests, reviewClosure } from '../account/privacy'
import { consent } from '../engagement/service'
import { inactive } from '../account/profiles'
import { EditorForm, useNotice } from '../admin/controls'
import { issueCredit, issueGiftCard, verifications, verifyID } from '../account/services'
import { customers } from '../account/profiles.ts'
import { orders } from '../orders/fulfillment.ts'
import { Empty, Grid, useSearch } from '../admin/ui'
export function Customers() {
  const [owner,select]=useState('')
  const { run, notice } = useNotice()
  const { input, matches } = useSearch('Search by name, email or phone')
  const latest = requests().filter((x, i, a) => a.findIndex((y) => y.owner === x.owner) === i)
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
            <td>{orders(u).length} <button onClick={()=>select(owner===u.ref?"":u.ref)}>History · {u.ref}</button></td>
          </tr>
        ))}
      </Grid>
      {owner&&customers().some(u=>u.ref===owner)&&<History owner={owner}/>}{notice}
      {latest
        .filter((x) => x.state === 'Requested' || x.state === 'Closed')
        .map((x) => (
          <section className="panel" key={x.owner}>
            <h2>Account closure · {x.owner}</h2>
            <p>
              Closing a demo account stops sign-in and pauses refills. Prior orders and financial records
              stay on this browser.
            </p>
            {x.state === 'Closed' ? (
              <button onClick={() => run(() => reviewClosure(x.owner, 'Reopened'))}>Reopen account</button>
            ) : (
              <div className="actions">
                <button onClick={() => run(() => reviewClosure(x.owner, 'Closed'))}>Confirm closure</button>
                <button onClick={() => run(() => reviewClosure(x.owner, 'Declined'))}>
                  Decline closure
                </button>
              </div>
            )}
          </section>
        ))}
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
          [
            'ref',
            'Member',
            customers()
              .filter((x) => !inactive(x.ref))
              .map((x) => [x.ref, x.name + ' · ' + x.ref]),
          ],
          ['amount', 'Amount LKR', 'count'],
          ['note', 'Reason'],
        ]}
        label="Issue credit"
        submit={(v) => issueCredit(v.ref, +v.amount, v.note)}
      />
      <EditorForm title="Issue demo gift card"
        fields={[
          ['ref','Card recipient', customers().filter(u => !inactive(u.ref)).map(u => [u.ref, u.name + ' · ' + u.ref])],
          ['code','Unique sample code (DEMO-…)'],
          ['amount','Card amount LKR','count'],
        ]}
        label="Issue gift card"
        submit={v => issueGiftCard(v.ref, v.code, +v.amount)}
      />
      <EditorForm title="Personal offer · demo member voucher"
        fields={[
          ['ref','Opted-in recipient', customers().filter(u => !inactive(u.ref) && consent()[u.ref]).map(u => [u.ref, u.name + ' · ' + u.ref])],
          ['code','Voucher code (DEMO-…)'],
          ['offer','Personal offer message'],
          ['amount','Voucher value LKR','count'],
        ]}
        label="Issue stored-value voucher"
        submit={v => issueGiftCard(v.ref, v.code, +v.amount, v.offer)}
      />
      {!rows.length && <Empty text="Local customers appear after their first sign-in." />}
    </>
  )
}
