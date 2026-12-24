import { customers } from '../account/profiles'
import { balance, settings, policy, payout, withdrawals, allOrders } from '../orders/fulfillment'
import { EditorForm, useNotice } from '../admin/controls'
import { Grid, money, Export } from '../admin/ui'
export function Rewards() {
  const p = settings(),
    { run, notice } = useNotice(),
    list = withdrawals()
  const rows = allOrders().filter((x) => x.order.benefits)
  return (
    <>
      <EditorForm
        key={JSON.stringify(p)}
        title="Rules for future orders"
        fields={[
          ['earn', 'LKR per point', 'count', p.perPoint],
          ['referral', 'First purchase referral points', 'zero', p.referral],
          ['minimum', 'Referral minimum LKR', 'zero', p.minimum],
          ['rate', 'Agent commission %', 'zero', p.commission],
        ]}
        submit={(v) => policy(+v.earn, +v.referral, +v.rate, +v.minimum)}
      />
      <p className="muted">
        Delivery earns points on net merchandise. One point pays one rupee. Refunds reverse earnings and
        restore redeemed points.
      </p>
      <h2>Member balances</h2>
      <Grid
        head={[
          'Member',
          'Earned',
          'Referrals',
          'Redeemed',
          'Available',
          'Pending commission',
          'Withdrawable',
        ]}
      >
        {customers().map((u) => {
          const b = balance(u.ref)
          return (
            <tr key={u.ref}>
              <td>
                {u.name}
                <small>{u.ref}</small>
              </td>
              <td>{b.loyalty}</td>
              <td>{b.referrals}</td>
              <td>{b.redeemed}</td>
              <td>{b.available}</td>
              <td>{money(b.pending)}</td>
              <td>{money(b.withdrawable)}</td>
            </tr>
          )
        })}
      </Grid>
      <div className="line">
        <h2>Order attribution</h2>
        <Export
          name="rewards"
          rows={[
            ['Order', 'Member', 'Referrer', 'Agent', 'Points', 'Commission', 'State'],
            ...rows.map(({ order: o, user: u }) => [
              o.id,
              u.ref,
              o.benefits!.sponsor,
              o.benefits!.agent,
              o.benefits!.earned,
              o.benefits!.commission,
              o.claim?.state || o.stage,
            ]),
          ]}
        />
      </div>
      <Grid head={['Order', 'Member', 'Attribution', 'Points', 'Commission', 'State']}>
        {rows.map(({ order: o, user: u }) => (
          <tr key={u.ref + o.id}>
            <td>{o.id}</td>
            <td>{u.name}</td>
            <td>{o.benefits!.sponsor || o.benefits!.agent || 'Direct'}</td>
            <td>{o.benefits!.earned}</td>
            <td>{money(o.benefits!.commission)}</td>
            <td>
              {o.claim?.state === 'Refunded' || o.stage === 4
                ? 'Reversed'
                : o.stage === 3
                  ? 'Earned'
                  : 'Pending'}
            </td>
          </tr>
        ))}
      </Grid>
      <h2>Withdrawal requests</h2>
      {notice}
      {list.map((w) => (
        <div key={w.id} className="panel line">
          {w.owner} · {money(w.amount)} · {w.status}
          {w.status === 'Pending' && (
            <div className="actions">
              <button onClick={() => run(() => payout(w.id, true))}>Record payout</button>
              <button onClick={() => run(() => payout(w.id, false))}>Decline</button>
            </div>
          )}
        </div>
      ))}
      {!list.length && <p className="empty">No agent requests yet.</p>}
    </>
  )
}
