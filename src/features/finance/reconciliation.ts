import {canReview} from '../operations/authority.ts'
import {customers} from '../account/profiles.ts'
import {allOrders,balance,withdrawals} from '../orders/fulfillment.ts'
import {outlets} from '../partners/network.ts'
import {journal} from '../inventory/stock.ts'
import {ensure,integer,operator,perform,read,save,uid} from '../../shared/storage.ts'
import {staff} from '../admin/assignments.ts'
import {trial} from './books.ts'

export function obligations() {
  const books=trial()
  const wallets=customers().map(u=>balance(u.ref))
  const paidOut=withdrawals().filter(w=>w.status==='Paid').reduce((sum,w)=>sum+w.amount,0)
  const pending=allOrders().filter(x=>x.order.stage===0 && x.order.cancellation?.status!=='Cancelled')
  const check=(name:string,available:number,reserved:number)=>{
    const posted=-(books.list.find(row=>row.name===name)?.value||0)
    return {name,available,reserved,posted,variance:posted-available-reserved}
  }
  return {
    points:wallets.reduce((n,w)=>n+w.available,0),
    loyalty:wallets.reduce((n,w)=>n+w.loyalty,0),
    referrals:wallets.reduce((n,w)=>n+w.referrals,0),
    redeemed:wallets.reduce((n,w)=>n+w.redeemed,0),
    pendingCommission:wallets.reduce((n,w)=>n+w.pending,0),
    rows:[
      check('Demo gift cards',wallets.reduce((n,w)=>n+w.cards.reduce((v,c)=>v+c.amount,0),0),
        pending.reduce((n,x)=>n+(x.order.benefits?.giftCard?.amount||0),0)),
      check('Store credit',wallets.reduce((n,w)=>n+w.credit,0),
        pending.reduce((n,x)=>n+(x.order.benefits?.credit||0),0)),
      check('Commission payable',wallets.reduce((n,w)=>n+w.withdrawable,0),
        withdrawals().filter(w=>w.status==='Pending').reduce((n,w)=>n+w.amount,0)),
    ],paidOut,
  }
}

type Statement={id:string;outlet:string;refs:string[];net:number;reversals?:number;deduction:number;note:string;
  by:string;at:number;state:'Pending'|'Approved'|'Rejected';reviewer?:string;reason?:string;reviewed?:number}
export const statements=()=>read<Statement[]>('franchiseStatements',[])
export function unsettled(outlet:string) {
  const used=new Set(statements().filter(s=>s.outlet===outlet && s.state!=='Rejected').flatMap(s=>s.refs))
  return journal().filter(x=>x.outlet===outlet && x.sale && !used.has(x.id))
}
export function propose(outlet:string,refs:string[],deduction:number,note:string) {
  const actor=staff()
  ensure(actor===undefined || actor?.role==='Finance operator','Select a finance operator.')
  ensure(outlets().some(o=>o.id===outlet && o.active),'Select an active partner outlet.')
  const list=unsettled(outlet)
  const net=list.reduce((sum,x)=>sum+x.sale!,0)
  ensure(list.length && refs.length===list.length && list.every((x,i)=>x.id===refs[i]),'Refresh unsettled receipts.')
  ensure(integer(deduction,0) && deduction<=Math.max(net,0) && note.trim(),'Check sample deduction and explanation.')
  const id=uid('ST')
  perform('Propose outlet statement',id,()=>save('franchiseStatements',[
    {id,outlet,refs,net,reversals:list.reduce((n,x)=>n+Math.max(0,-x.sale!),0),deduction,note:note.trim(),by:actor?.id||operator(),at:Date.now(),state:'Pending'},...statements()
  ]),actor?.id)
  return id
}
export function reviewStatement(id:string,approve:boolean,reason:string) {
  const actor=staff()
  ensure(actor===undefined || actor?.role==='Finance reviewer','Select a finance reviewer.')
  const by=actor?.id||operator()
  const rows=statements(),row=rows.find(x=>x.id===id)
  ensure(row?.state==='Pending' && canReview(id,row.by) && reason.trim(),'Use another reviewer and provide a reason.')
  if (approve) ensure(outlets().some(o=>o.id===row.outlet && o.active),'Outlet inactive.')
  row.state=approve?'Approved':'Rejected'
  row.reviewer=by
  row.reason=reason.trim()
  row.reviewed=Date.now()
  perform('Outlet statement '+row.state,id,()=>save('franchiseStatements',rows),by)
}
