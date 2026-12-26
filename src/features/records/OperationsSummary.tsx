import { Metrics, Grid, money } from '../admin/ui'
import { allOrders, paid } from '../orders/fulfillment'
import { journal } from '../inventory/stock'
import { outlets, outletCosts, transfers } from '../partners/network'
import { shifts } from '../pos/register'
import { purchases, runs } from '../warehouse/supply'
import { stops } from '../trade/trade'
import { messages, mailbox, courses, awards } from '../engagement/service'
import { today } from '../../shared/storage'

// Read the business ledgers. The separate review form always retains the operator's snapshot.
export function OperationsSummary({id}:{id:string}){
  switch(id){
    case 'UX-05-037':
    case 'UX-12-027': {
      const orders=allOrders().map(x=>x.order).filter(o=>paid(o) && o.benefits?.agent)
      const eligible=orders.reduce((n,o)=>n+(o.benefits?.eligible??o.amount),0)
      const commission=(cleared:boolean)=>orders.filter(o=>(o.stage===3)===cleared)
        .reduce((n,o)=>n+(o.benefits?.commission||0),0)
      return <Metrics values={[
        ['Attributed orders',orders.length],['Eligible sales',money(eligible)],
        ['Pending commission',money(commission(false))],['Cleared before payouts',money(commission(true))],
      ]}/>
    }
    case 'UX-06-001':
    case 'UX-06-045':
    case 'UX-07-032':
    case 'UX-12-035': {
      const list=outlets()
      const tills=shifts()
      const sales=journal().filter(row=>row.sale)
      return <>
        <p>All local periods · Signed receipts include reversals. Net after expenses excludes stock costs and fees.</p>
        <Grid head={['Location','Open shifts','Sales','Reversals','Net sales','Expenses','After expenses']}>
          {[{id:'HQ',name:'Head office',active:true},...list].map(o=>{
            const rows=sales.filter(x=>x.outlet===o.id)
            const net=rows.reduce((n,x)=>n+(x.sale||0),0)
            const costs=outletCosts(o.id)
            return <tr key={o.id}>
              <td>{o.name}{!o.active && ' · paused'}</td>
              <td>{tills.filter(t=>t.outlet===o.id && !t.end).length}</td>
              <td>{rows.filter(x=>Number(x.sale)>0).length}</td>
              <td>{rows.filter(x=>Number(x.sale)<0).length}</td>
              <td>{money(net)}</td><td>{money(costs)}</td><td>{money(net-costs)}</td>
            </tr>
          })}
        </Grid>
      </>
    }
    case 'UX-08-001':
    case 'UX-08-033': {
      const list=runs()
      const released=list.filter(x=>x.status==='Released')
      return <Metrics values={[
        ['Awaiting quality review',list.filter(x=>x.status==='Quality review').length],
        ['Released packs',released.reduce((a,x)=>a+x.count,0)],
        ['Rejected packs in released runs',released.reduce((a,x)=>a+x.rejects,0)],
        ['Loss incl. rejects (g)',released.reduce((a,x)=>a+x.waste+x.rejects*x.size,0)],
      ]}/>
    }
    case 'UX-09-001':
    case 'UX-12-040': {
      const list=purchases()
      const day=today()
      return <Metrics values={[
        ['Open orders',list.filter(x=>x.status==='Ordered').length],
        ['Awaiting inspection',list.filter(x=>x.status==='Inspection').length],
        ['Eligible bulk (g)',list.filter(x=>x.status==='Available' && x.expiry>=day).reduce((a,x)=>a+x.left,0)],
        ['Expired bulk (g)',list.filter(x=>x.status==='Available' && x.expiry<day).reduce((a,x)=>a+x.left,0)],
      ]}/>
    }
    case 'UX-10-001':
    case 'UX-10-013': {
      const list=transfers().filter(x=>x.to==='Trade')
      const delivered=list.filter(x=>x.state==='Received')
      return <Metrics values={[
        ['Trade requests awaiting quote',list.filter(x=>x.state==='Requested').length],
        ['Trade in transit',list.filter(x=>x.state==='Sent').length],
        ['Received units',delivered.reduce((n,x)=>n+x.units,0)],
        ['Received quote value',money(delivered.reduce((n,x)=>n+x.total,0))],
      ]}/>
    }
    case 'UX-11-001': {
      const route=stops()
      const awaiting=allOrders().filter(({order:o})=>o.stage===1 && !o.shipping && !['Pending','Cancelled'].includes(o.cancellation?.status||'') &&
        !route.some(stop=>stop.order===o.id))
      return <Metrics values={[
        ['Awaiting route',awaiting.length],['Planned',route.filter(x=>x.status==='Planned').length],
        ['Dispatched',route.filter(x=>x.status==='Dispatched').length],['Failed',route.filter(x=>x.status==='Failed').length],
      ]}/>
    }
    case 'UX-14-001': {
      const list=messages()
      const states=list.flatMap(m=>m.recipients.map(ref=>mailbox(ref)[m.id]||'Unread'))
      return <Metrics values={[
        ['Local campaigns',list.length],['Inbox deliveries',states.length],
        ['Marked read',states.filter(x=>x==='Read').length],['Archived',states.filter(x=>x==='Archived').length],
      ]}/>
    }
    case 'UX-14-016':
    case 'UX-12-046': {
      const list=courses(), issued=awards()
      return <Metrics values={[
        ['Local courses',list.length],['Published courses',list.filter(x=>x.published).length],
        ['Certificates issued',issued.length],['Distinct learners',new Set(issued.map(x=>x.owner)).size],
      ]}/>
    }
    default:return null
  }
}
