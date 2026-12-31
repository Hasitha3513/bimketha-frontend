import {Conditions,type Terms} from '../identity/LoyaltyPolicy'

export type Programme={
  active:Terms|null;scheduled:Terms[];annual:string;tier:string;expired:string;review:string|null
  notices:{expires:string;points:string}[]
}
export function LoyaltySummary({data}:{data:Programme}){
  if(!data.active&&!data.scheduled.length&&!data.review)return null
  return <section>
    {data.active&&<><h3>{data.tier} · {data.annual} points this year</h3>
      <Conditions terms={data.active}/>
      <p>Expired points · {data.expired}</p></>}
    {data.review&&<p>Points under review. Redemption is paused.</p>}
    {data.notices.map((n,i)=><p key={i}>{n.points} points expire on {new Date(n.expires).toLocaleString()}</p>)}
    {data.scheduled.map((t,i)=><details key={i}><summary>Upcoming loyalty change · {t.announcement}</summary><Conditions terms={t}/></details>)}
  </section>
}
