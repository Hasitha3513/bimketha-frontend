import {EditorForm,choices} from '../admin/controls'
import {staff} from '../admin/assignments'
import {canReview} from '../operations/authority'
import {statements} from './reconciliation'
import {cashRows,float,voucher,reviewVoucher,disputes,dispute,investigate,settlement,limit,limits,statement} from './adjustments'
import {aging} from './operations'
import {outlets} from '../partners/network'

export function Adjustments(){
  const a=staff(),make=a?.role!=='Finance reviewer'
  return <>
    <h2>Petty cash · approved float Rs. {float()}</h2>
    {make&&<EditorForm fields={[[ 'ref','Voucher number'],['category','Expense category or funding source'],['kind','Movement',choices('Expense','Opening / replenishment')],['amount','Amount','count'],['note','Fictional evidence reference']]} label="Submit voucher" submit={v=>voucher(v.ref,v.category,(v.kind==='Expense'?-1:1)*+v.amount,v.note)}/>}
    {cashRows().map(r=><section key={r.id} className="panel">{r.ref} · {r.category} · {r.delta} · {r.evidence} · {r.entry?.status} {r.entry?.reason}
      {r.entry?.status==='Pending'&&canReview(r.id,r.entry.by)&&<EditorForm fields={[[ 'action','Decision',choices('Reject','Approve')],['reason','Evidence']]} submit={v=>reviewVoucher(r.id,v.action==='Approve',v.reason)}/>}
    </section>)}
    <h2>Settlement disputes · local adjustments</h2>
    {statements().filter(s=>s.state==='Approved').map(s=><section className="panel" key={s.id}>
      <p>{s.id} · original {s.net-s.deduction} · revised {settlement(s.id)}</p>
      {make&&<EditorForm fields={[[ 'amount','Signed difference','signed'],['note','Discrepancy evidence']]} label="Report dispute" submit={v=>dispute(s.id,+v.amount,v.note)}/>}
      {disputes().filter(d=>d.statement===s.id).map(d=><article key={d.id}>
        <p>{d.id} · {d.by} · {d.note} · {d.amount} · {d.state}</p>
        {d.history.map(h=><p key={h}>{h}</p>)}
        {canReview(d.id,d.by)&&['Open','Investigating'].includes(d.state)&&<EditorForm key={d.state} fields={[[ 'step','Review',d.state==='Open'?choices('Investigating'):choices('Rejected','Approved')],['note','Findings']]} submit={v=>investigate(d.id,v.step,v.note)}/>}
      </article>)}
    </section>)}
    <h2>Credit exposure · advisory only</h2>
    <p>Use the outlet ID or wholesale member code for the invoice party and the transfer ID as invoice reference in <a href="#finance">Finance</a>.</p>
    {!a&&<EditorForm fields={[[ 'party','Party ID'],['limit','Limit','zero']]} label="Save advisory limit" submit={v=>limit(v.party,+v.limit)}/>}
    {[...new Set([...limits().map(x=>x.party),...aging().map(d=>d.party),...outlets().map(o=>o.id)])].map(p=>{
      const s=statement(p)
      return <section className="panel" key={p}><h3>{p} · open {s.outstanding} · pending {s.pending} · commitments {s.commitments}</h3>
        <p>Limit {s.cap??'unset'} · available {s.remaining??'—'} {(s.remaining??0)<0?' · Above advisory limit':''}</p>
        {s.docs.map(d=><p key={d.id}>{d.ref} · {d.state} · balance {d.open} of {d.amount+d.tax} · {d.late} days overdue</p>)}
      </section>
    })}
  </>
}
