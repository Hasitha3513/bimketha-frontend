import {PayoutTerms,type PayoutRules} from '../identity/PayoutPolicy'

export type Commission={entry:string;source:string;amount:string;remaining:string;clears:string;status:string;held:boolean;review_due:string|null;reversal_review:boolean}
export type Balance={rules:PayoutRules;owner:string;verified:boolean;weekly_paid:string;reserved:string;available:string;requestable:string;earnings:Commission[];adjustment_pending:boolean;credits:string}

export function CommissionBalance({data:b}:{data:Balance}){
  return <section>
    <h2>Commission payouts</h2>
    <PayoutTerms rules={b.rules}/>
    <p>{b.verified?'Payee verified':'Payee verification needed'} · Paid this week {b.weekly_paid} · Reserved {b.reserved}</p>
    <p>Available {b.available} · Request limit now {b.requestable}</p>
    {b.adjustment_pending&&<p>Finance must review a post-payment return before the next statement or withdrawal.</p>}
    {Number(b.reserved)>0&&<p>One withdrawal is already awaiting a decision.</p>}
    {b.earnings.map(e=><article key={e.entry}><strong>LKR {e.amount} · {e.status}</strong>
      <p>Sale {e.source} · Clearing date {new Date(e.clears).toLocaleDateString()}</p></article>)}
  </section>
}
