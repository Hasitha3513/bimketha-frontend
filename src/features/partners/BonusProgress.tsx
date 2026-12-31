type SaleLine={entry:string;date_local:string;channel:string;original:string;returned:string;net:string;status:string}
export type Month={lines:SaleLine[];month:string;due:string;revision:number;threshold:string;award:string;sales:string;cleared:string;held:number;clears:string;closed:boolean;posted:string;adjustment:string;overdue:boolean;entry:string|null}

export function BonusProgress({row:m}:{row:Month}){
  const delta=Number(m.adjustment)
  const status=m.held?'On hold':delta<0?'Return adjustment':delta>0?'Ready for review':m.entry?(Number(m.posted)>0?'Posted':'Reversed'):!m.closed?'In progress':Number(m.cleared)<Number(m.sales)?'Clearing':'Below target'
  return <section>
    <h4>{m.month.slice(0,7)} · {status} · Policy v{m.revision}</h4>
    <progress aria-label="Cleared sales toward monthly target" value={Math.min(Number(m.threshold),Number(m.cleared))} max={Number(m.threshold)}/>
    <p>Cleared LKR {m.cleared} of {m.threshold} · Net sales {m.sales} · Held sales or disputes {m.held}</p>
    <p>Clears {new Date(m.clears).toLocaleDateString('en-GB',{timeZone:'Asia/Colombo'})} · Due {m.due} {m.overdue?'· Overdue review':''}</p>
    <p>Maximum bonus LKR {m.award} · Posted LKR {m.posted} · Review amount LKR {m.adjustment}</p>
    <details>
      <summary>Sales breakdown ({m.lines.length})</summary>
      {m.lines.map(l=><p key={l.entry}>{l.date_local} · {l.channel} · {l.status}<br/>Original LKR {l.original} · Returned {l.returned} · Net {l.net}<br/>Ledger {l.entry}</p>)}
    </details>
  </section>
}
