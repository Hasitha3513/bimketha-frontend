import {canReview} from '../operations/authority'
import {obligations,propose,reviewStatement,statements,unsettled} from './reconciliation'
import {staff} from '../admin/assignments'
import {outlets} from '../partners/network'
import {EditorForm} from '../admin/controls'
import {Grid,money} from '../admin/ui'
import {operator} from '../../shared/storage'

export function Reconciliation(){
  const {rows,points,loyalty,referrals,redeemed,pendingCommission,paidOut}=obligations()
  const actor=staff()
  return <>
    <h2>Member liabilities · local simulation</h2>
    <Grid head={['Ledger','Available LKR','Reserved LKR','Posted LKR','Difference']}>
      {rows.map(x=><tr key={x.name}><td>{x.name}</td><td>{money(x.available)}</td><td>{money(x.reserved)}</td>
        <td>{money(x.posted)}</td><td>{money(x.variance)}</td></tr>)}
    </Grid>
    <p>Points · {loyalty} loyalty + {referrals} referral − {redeemed} redeemed = {points} outstanding. No monetary valuation applied.</p>
    <p>Pending commissions {money(pendingCommission)} · paid {money(paidOut)}. Investigate differences and negative balances before further review.</p>
    <h2>Franchise settlement review</h2>
    <p>Operator {actor?.id||operator()} · switch in Journal review or Demo staff access. Sample deductions only. Approval records a statement without transferring funds or posting a journal.</p>
    {!outlets().length && <p>No partner outlets yet.</p>}
    {outlets().map(o=>{
      const open=unsettled(o.id)
      return <section className="panel" key={o.id}>
        <h3>{o.name} · {o.id}</h3>
        <p>{open.length} unassigned receipts and reversals · {money(open.reduce((sum,x)=>sum+x.sale!,0))}</p>
        {open.map(x=><small key={x.id}>{x.id} · {money(x.sale!)}</small>)}
        {o.active && !!open.length && actor?.role!=='Finance reviewer' && <EditorForm key={open.map(x=>x.id).join('/')}
          fields={[['cost','Illustrative deduction','zero',0],['note','Basis for proposal']]}
          label="Propose statement" submit={v=>propose(o.id,open.map(x=>x.id),+v.cost,v.note)}/>}
        {statements().filter(x=>x.outlet===o.id).map(x=><article key={x.id}>
          <p>{x.id} · {x.state} · {x.by} · {new Date(x.at).toLocaleDateString()} · {x.note}</p>
          <p>{x.refs.join(', ')} · {money(x.net)} − {money(x.deduction)} = {money(x.net-x.deduction)}</p>
          <p>{x.reviewer} {x.reason}</p>
          {x.state==='Pending' && canReview(x.id,x.by) && actor?.role!=='Finance operator' && <EditorForm
            fields={[['decision','Review',[['Reject','Reject'],['Approve','Approve']]],['reason','Review evidence']]}
            label="Record decision" submit={v=>reviewStatement(x.id,v.decision==='Approve',v.reason)}/>}
        </article>)}
      </section>
    })}
  </>
}
