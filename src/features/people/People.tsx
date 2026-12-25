import { BrandSeal } from '../../shared/BrandSeal'
import { useState } from 'react'
import { apply, appoint, people, plan, schedule, attendance, pay, payroll } from './workforce'
import { EditorForm, choices, Tabs, useNotice, type Choice } from '../admin/controls'
import { Metrics, Grid, money, Export } from '../admin/ui'
import { operator, save, today } from '../../shared/storage'

export function People() {
  const team = people(),
    days = schedule(),
    pays = payroll(),
    { run, notice } = useNotice()
  const [view, select] = useState('')
  const active = team.filter((p) => p.status === 'Active')
  const names = (a: typeof team): Choice[] => a.map((p) => [p.id, p.name + ' · ' + p.department])
  const who = (id: string) => team.find((p) => p.id === id)?.name || id
  const slip = pays.find((x) => x.id === view)
  return (
    <>
      <Metrics
        values={[
          ['Employees', active.length],
          ['Shifts today', days.filter((x) => x.date === today()).length],
          ['Leave requests', days.filter((x) => x.state === 'Leave requested').length],
          ['Awaiting finance', pays.filter((x) => x.status === 'Pending').length],
        ]}
      />
      <div className="tools">
        <label>
          Demo operator{' '}
          <select value={operator()} onChange={(e) => save('operator', e.target.value)}>
            {['Manager', 'Reviewer', 'Accounts'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <a href="#finance">Finance · Journal review</a>
      </div>
      <p>
        Head office staff only. Outlet cashiers stay with their franchise. Use fictional names and rates.
      </p>
      {notice}
      <Tabs
        items={{
          Team: (
            <>
              <EditorForm
                title="Candidate"
                fields={[
                  ['name', 'Alias'],
                  ['department', 'Department'],
                  ['role', 'Role'],
                  ['rate', 'Daily rate LKR', 'count'],
                ]}
                label="Add application"
                submit={(v) => apply(v.name, v.department, v.role, +v.rate)}
              />
              <Grid head={['Member', 'Role', 'Daily rate', 'Status', 'Action']}>
                {team.map((p) => (
                  <tr key={p.id}>
                    <td>
                      {p.name}
                      <small>{p.id}</small>
                    </td>
                    <td>
                      {p.role}
                      <small>{p.department}</small>
                    </td>
                    <td>{money(p.rate)}</td>
                    <td>{p.status}</td>
                    <td>
                      {p.status === 'Applicant' ? (
                        <button onClick={() => run(() => appoint(p.id, 'Hire'))}>Hire</button>
                      ) : (
                        p.status === 'Active' && (
                          <button
                            onClick={() => {
                              if (confirm('Record exit for ' + p.name + '?'))
                                run(() => appoint(p.id, 'Exit'))
                            }}
                          >
                            Record exit
                          </button>
                        )
                      )}
                    </td>
                  </tr>
                ))}
              </Grid>
            </>
          ),
          'Shifts & leave': (
            <>
              <EditorForm
                title="Schedule a shift"
                fields={[
                  ['person', 'Employee', names(active)],
                  ['date', 'Work date', 'date', today()],
                  ['shift', 'Shift', choices('Morning', 'Afternoon', 'Night')],
                ]}
                label="Assign shift"
                submit={(v) => plan(v.person, v.date, v.shift)}
              />
              <Grid head={['Name', 'Shift', 'Attendance', 'Actions']}>
                {days.map((d) => (
                  <tr key={d.id}>
                    <td>{who(d.person)}</td>
                    <td>
                      {d.date} · {d.shift}
                    </td>
                    <td>
                      {d.state}
                      <small>{d.reviewer || d.by}</small>
                    </td>
                    <td>
                      <div className="actions">
                        {d.state === 'Scheduled' ? (
                          <>
                            <button onClick={() => run(() => attendance(d.id, 'Present'))}>Present</button>
                            <button onClick={() => run(() => attendance(d.id, 'Absent'))}>Absent</button>
                            <button onClick={() => run(() => attendance(d.id, 'Leave requested'))}>
                              Request leave
                            </button>
                          </>
                        ) : (
                          d.state === 'Leave requested' && (
                            <>
                              <button onClick={() => run(() => attendance(d.id, 'On leave'))}>
                                Approve
                              </button>
                              <button onClick={() => run(() => attendance(d.id, 'Scheduled'))}>
                                Decline
                              </button>
                            </>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </Grid>
            </>
          ),
          Payroll: (
            <>
              <p>
                Demo pay uses days present × daily rate, plus additions and less deductions. Leave and taxes
                have no automatic adjustment. Review each payment as a different operator in Finance.
              </p>
              <EditorForm
                title="Prepare payroll"
                fields={[
                  ['person', 'Employee', names(team.filter((p) => p.status !== 'Applicant'))],
                  ['month', 'Pay period', 'month', today().slice(0, 7)],
                  ['extra', 'Additions LKR', 'zero', 0],
                  ['deduct', 'Deductions LKR', 'zero', 0],
                ]}
                label="Submit to finance"
                submit={(v) => pay(v.person, v.month, +v.extra, +v.deduct)}
              />
              <Export
                name="payroll"
                rows={[
                  ['Journal', 'Employee', 'Month', 'Days', 'Net LKR', 'Review'],
                  ...pays.map((p) => [p.id, p.person, p.month, p.days, p.net, p.status]),
                ]}
              />
              <Grid head={['Period', 'Employee', 'Days', 'Net', 'Review', 'Payslip']}>
                {pays.map((x) => (
                  <tr key={x.id}>
                    <td>{x.month}</td>
                    <td>{who(x.person)}</td>
                    <td>{x.days}</td>
                    <td>{money(x.net)}</td>
                    <td>{x.status}</td>
                    <td>
                      <button disabled={x.status !== 'Approved'} onClick={() => select(x.id)}>
                        View payslip
                      </button>
                    </td>
                  </tr>
                ))}
              </Grid>
              {slip && slip.status === 'Approved' && (
                <section className="panel payslip">
                  <BrandSeal size={50} />
                  <h2>BIMKETHA · Sample payslip</h2>
                  <p>
                    {who(slip.person)} · {slip.month} · {slip.id}
                  </p>
                  <p>
                    {slip.days} days × {money(slip.rate)}
                  </p>
                  <p>
                    Additions {money(slip.extra)} · Deductions {money(slip.deduction)}
                  </p>
                  <h3>Net pay {money(slip.net)}</h3>
                  <button onClick={() => print()}>Print payslip</button>
                </section>
              )}
            </>
          ),
        }}
      />
    </>
  )
}
