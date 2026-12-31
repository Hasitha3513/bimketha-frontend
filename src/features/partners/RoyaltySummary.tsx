type Line={source:string;entry:string;original:string|null;amount:string;revision:number;agreement_version:number;rate:string;threshold:string|null;upper_rate:string|null;fee:string}
export type Statement={month:string;due:string;amount:string;turnover:string;lines:Line[]}
export type Ledger={receipts:{id:string;posted:string;kind:string;amount:string}[];balance:string;overdue:string;statements:Statement[]}

export function Monthly({row}:{row:Statement}){
  return <details>
    <summary>{row.month.slice(0,7)} · Royalty LKR {row.amount} · Due {row.due}</summary>
    <p>Net turnover LKR {row.turnover}</p>
    {row.lines.map(l=><p key={l.entry}>{l.original?'Return':'Sale'} {l.source} · LKR {l.amount} · Agreement v{l.agreement_version} · Policy v{l.revision} · {l.rate}% {l.threshold&&'then '+l.upper_rate+'% above '+l.threshold} · Royalty LKR {l.fee}</p>)}
  </details>
}
export function RoyaltySummary({data}:{data:Ledger}){
  return <section>
    <h3>Monthly royalties</h3>
    <p>{Number(data.balance)<0?'Credit carried forward':'Outstanding'} · LKR {Math.abs(Number(data.balance)).toFixed(2)} · Overdue LKR {data.overdue}</p>
    {data.statements.map(s=><Monthly row={s} key={s.month}/>)}
    {data.receipts.map(r=><p key={r.id}>{r.posted} · {r.kind} · LKR {r.amount} · {r.id}</p>)}
  </section>
}
