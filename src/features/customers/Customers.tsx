import { customers } from '../account/profiles.ts'
import { orders } from '../orders/fulfillment.ts'
import { Empty, Grid, useSearch } from '../admin/ui'
export function Customers() {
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
      {!rows.length && <Empty text="Local customers appear after their first sign-in." />}
    </>
  )
}
