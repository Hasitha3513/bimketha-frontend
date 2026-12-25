import {rateFor} from './contracts.ts'
import { allocate, type Allocation } from '../inventory/lots.ts'
import { ensure, integer, perform, read, save, uid } from '../../shared/storage.ts'
import { customers, activeUser, inactive } from '../account/profiles.ts'
import { applications, approved } from '../orders/fulfillment.ts'
import { record, journal, availableUnits } from '../inventory/stock.ts'
export type Outlet = { id: string; owner: string; name: string; active: boolean; paused?: boolean; staff: string[] }
export type Transfer = {
  contract?:string
  allocations?: Allocation[]
  id: string
  owner: string
  to: string
  sku: number
  units: number
  total: number
  state: 'Requested' | 'Quoted' | 'Accepted' | 'Sent' | 'Received' | 'Declined'
}
export const outlets = () => read<Outlet[]>('outlets', [])
export const transfers = () => read<Transfer[]>('transfers', [])
export const status = () => read<Record<string, string>>('applications', {})
export function review(ref: string, index: number, decision: string) {
  const user = customers().find((x) => x.ref === ref)
  ensure(
    user &&
      applications(user)[index] &&
      status()[ref + index] !== decision &&
      (decision !== 'Approved' || !inactive(ref)) &&
      ['Approved', 'Rejected', 'Suspended', 'Pending'].includes(decision),
    'Unknown application.',
  )
  const role = applications(user)[index].role
  perform('Membership ' + decision, ref + ' · ' + role, () => {
    save('applications', { ...status(), [ref + index]: decision })
    if (role === 1) {
      const list = outlets()
      for (const row of list.filter((x) => x.owner === ref)) row.active = decision === 'Approved' && !row.paused
      if (decision === 'Approved' && !list.some((x) => x.owner === ref))
        list.push({
          owner: ref,
          id: uid('OUT'),
          name: user.name + ' · Outlet 1',
          active: true,
          staff: ['Counter'],
        })
      save('outlets', list)
    }
  })
}
export function newOutlet(owner: string, name: string) {
  name = name.trim()
  const p = customers().find((x) => x.ref === owner)
  ensure(
    p && approved(p, 1) && name.trim() && !outlets().some((x) => x.name.trim().toLowerCase() === name.toLowerCase()),
    'Check outlet name and franchise approval.',
  )
  perform('New outlet', name, () =>
    save('outlets', [...outlets(), { owner, id: uid('OUT'), name, active: true, staff: ['Counter'] }]),
  )
}
export function pauseOutlet(id: string, paused: boolean, reason: string) {
  const list = outlets()
  const outlet = list.find(o => o.id === id)
  const owner = customers().find(u => u.ref === outlet?.owner)
  ensure(outlet && owner && approved(owner, 1) && !!outlet.paused !== paused && reason.trim(),
    'Check membership, current outlet status and reason.')
  outlet.paused = paused
  outlet.active = !paused
  perform(paused ? 'Outlet paused' : 'Outlet resumed', id + ' · ' + reason.trim(), () => save('outlets', list))
}
export function newStaff(id: string, name: string) {
  name = name.trim()
  const list = outlets(),
    outlet = list.find((x) => x.id === id)
  ensure(
    outlet?.active && outlet.owner === activeUser()?.ref && name.trim() && !outlet.staff.some(x => x.trim().toLowerCase() === name.toLowerCase()),
    'Check outlet access and staff name.',
  )
  outlet.staff.push(name)
  perform('New cashier', name, () => save('outlets', list), outlet.owner)
}
function verify(to: string, owner: string) {
  const user = customers().find((x) => x.ref === owner)
  ensure(
    user &&
      approved(user, to === 'Trade' ? 2 : 1) &&
      (to === 'Trade' || outlets().some((o) => o.id === to && o.owner === owner && o.active)),
    'Approval is required for this workspace.',
  )
}
export function requestStock(to: string, sku: number, units: number) {
  const owner = activeUser()?.ref || ''
  verify(to, owner)
  ensure(
    integer(units) && window.BimContent.products[sku] && (to !== 'Trade' || units >= 10),
    'Trade minimum is 10 units. Check the selected product and quantity.',
  )
  const row: Transfer = { id: uid('TR'), owner, to, sku, units, total: 0, state: 'Requested' }
  perform('Stock request', row.id, () => save('transfers', [row, ...transfers()]), owner)
}
export function routeStock(id: string, next: Transfer['state'], amount = 0) {
  const list = transfers(),
    item = list.find((x) => x.id === id)
  ensure(item, 'Unknown request.')
  verify(item.to, item.owner)
  const from = item.state,
    member = next === 'Accepted' || next === 'Received'
  ensure(!member || item.owner === activeUser()?.ref, 'Only the requesting partner can do this.')
  const sequence = ['Requested', 'Quoted', 'Accepted', 'Sent', 'Received']
  ensure(
    sequence.includes(from) &&
      (next === 'Declined' ? sequence.indexOf(from) < 3 : sequence[sequence.indexOf(from) + 1] === next),
    'The request has already moved.',
  )
  if (next === 'Quoted') {
    const rate=rateFor(item.to==='Trade'?'Trade':'Supply',item.to==='Trade'?item.owner:item.to,item.sku)
    if(rate){
      ensure(item.units>=rate.min&&amount===item.units*rate.price,'Check the active contract rate and minimum.')
      item.contract=rate.id
    }
    ensure(integer(amount), 'Enter the quoted total.')
    item.total = amount
  }
  perform(
    'Stock · ' + next,
    id,
    () => {
      const c = window.BimContent
      if (next === 'Sent') {
        ensure(availableUnits(c)[item.sku] >= item.units, 'Insufficient released stock.')
        item.allocations = allocate(c, { [item.sku]: item.units })
        record(c.products.length, {
          allocations: item.allocations,
          note: 'Dispatch ' + id,
          units: { [item.sku]: -item.units },
        })
      }
      if (next === 'Received' && item.to !== 'Trade')
        record(c.products.length, {
          note: 'Receipt ' + id,
          allocations: item.allocations,
          units: { [item.sku]: item.units },
          outlet: item.to,
        })
      item.state = next
      save('transfers', list)
    },
    member ? item.owner : undefined,
  )
}
type FollowUp = { at:number; due:string; phase:string; note:string }
type Lead = { history?:FollowUp[]; id: string; name: string; due: string; phase: string; note: string }
export const leads = (owner: string) => read<Lead[]>('leads.' + owner, [])
export function lead(id: string, name: string, due: string, phase: string, note: string, revision?:number) {
  const user = activeUser()
  name = name.trim()
  ensure(['New','Contacted','Won','Lost'].includes(phase) && /^\d{4}-\d{2}-\d{2}$/.test(due) &&
    Number.isFinite(Date.parse(due)) && new Date(due).toISOString().slice(0,10) === due,
    'Check follow-up date and stage.')
  ensure(user && approved(user, 0) && name && due, 'Check access and contact details.')
  const list = leads(user.ref)
  const previous=list.find(x=>x.id===id)
  ensure(!id || (previous && previous.name===name), 'Unknown lead.')
  ensure(id || !list.some(x=>x.name.toLowerCase()===name.toLowerCase()),'Lead already exists.')
  const history=previous?.history || []
  ensure(revision===undefined || revision===history.length,'Refresh this lead before editing.')
  ensure(!previous || previous.phase!==phase || previous.due!==due || previous.note!==note,'No change to follow-up.')
  const prior=previous && !previous.history ? [{at:0,due:previous.due,phase:previous.phase,note:previous.note}] : history
  perform(
    'Sales follow-up',
    phase,
    () =>
      save('leads.' + user.ref, [
        { id: id || uid('LEAD'), name, due, phase, note, history:[...prior,{at:Date.now(),due,phase,note}] },
        ...list.filter((x) => x.id !== id),
      ]),
    user.ref,
  )
}

type Expense = {outlet:string; ref:string; amount:number; note:string; at:number}
const expenses=()=>read<Expense[]>('outletExpenses',[])
function ownOutlet(id:string) {
  const ref=activeUser()?.ref
  ensure(ref && id!=='Trade','Select an active outlet.')
  verify(id,ref)
  return ref
}
export function outletExpense(id:string, ref:string, amount:number, note:string) {
  const owner=ownOutlet(id)
  ref=ref.trim().toUpperCase()
  ensure(integer(amount) && ref && note.trim() && !expenses().some(x=>x.outlet===id && x.ref===ref),
    'Check amount, reason and unique outlet reference.')
  perform('Outlet expense',id+' · '+ref,()=>save('outletExpenses',[
    {outlet:id,ref,amount,note:note.trim(),at:Date.now()},...expenses()
  ]),owner)
}
export const outletCosts=(id:string)=>expenses().filter(x=>x.outlet===id).reduce((n,x)=>n+x.amount,0)
export function outletStatement(id:string) {
  ownOutlet(id)
  const costs=expenses().filter(x=>x.outlet===id)
  const receipts=journal().filter(m=>m.outlet===id && m.sale)
  const sales=receipts.reduce((n,m)=>n+(m.sale||0),0)
  const expense=costs.reduce((n,x)=>n+x.amount,0)
  return {sales,expense,costs,receipts,net:sales-expense}
}
export function moveBetween(from:string,to:string,sku:number,units:number,ref:string) {
  const owner=ownOutlet(from)
  ownOutlet(to)
  const c=window.BimContent
  ref=ref.trim().toUpperCase()
  ensure(ref && from!==to && integer(sku,0) && integer(units) && availableUnits(c,from)[sku]>=units,
    'Check reference, outlets and available units.')
  perform('Inter-outlet handover',ref,()=>{
    const key='handover.'+owner
    const refs=read<string[]>(key,[])
    ensure(!refs.includes(ref),'Handover already recorded.')
    const allocations=allocate(c,{[sku]:units},from)
    for(const [outlet,delta] of [[from,-units],[to,units]] as const)
      record(c.products.length,{outlet,allocations,units:{[sku]:delta},note:'Handover '+ref+' · '+from+' → '+to})
    save(key,[ref,...refs])
  },owner)
}

type Spotlight={sku:number;revision:number}
export function spotlight(){
  const user=activeUser()
  if(!user || !approved(user,0))return
  const value=read<Spotlight>('spotlight.'+user.ref,{sku:-1,revision:0})
  const product=window.BimContent.products[value.sku]
  return {...value,sku:product && !product.hidden ? value.sku : -1}
}
export function featureProduct(ref:string,sku:number,revision:number){
  const prior=spotlight(), product=window.BimContent.products[sku]
  ensure(prior && activeUser()?.ref===ref && prior.revision===revision,'Refresh this storefront.')
  ensure(sku===-1 || (integer(sku,0) && product && !product.hidden),'Choose a visible product.')
  ensure(prior.sku!==sku,'No change to storefront.')
  if(moderated()){
    ensure(!submissions().some(x=>x.owner===ref&&x.status==='Pending'),'Pending review.')
    return perform('Submit storefront',ref,()=>save('featuredSubmissions',[{id:uid('LINK'),owner:ref,sku,revision,status:'Pending',reason:''},...submissions()]))
  }
  perform('Update agent storefront',ref,()=>save('spotlight.'+ref,{sku,revision:revision+1}))
}

import {staff} from '../admin/assignments.ts'
type Submission={id:string;owner:string;sku:number;revision:number;status:string;reason:string}
export const submissions=()=>read<Submission[]>('featuredSubmissions',[])
export const moderated=()=>read('reviewFeatured',false)
export function toggleModeration(){
  ensure(staff()===undefined&&!submissions().some(x=>x.status==='Pending'),'Review pending changes first.')
  perform('Storefront review mode',String(!moderated()),()=>save('reviewFeatured',!moderated()))
}
export function moderate(id:string,accept:boolean,reason:string){
  const list=submissions(),r=list.find(x=>x.id===id)
  ensure(staff()===undefined&&r?.status==='Pending'&&reason.trim(),'Check pending proposal and evidence.')
  const current=read<Spotlight>('spotlight.'+r.owner,{sku:-1,revision:0})
  const product=window.BimContent.products[r.sku]
  if(accept)ensure(current.revision===r.revision&&customers().some(u=>u.ref===r.owner&&approved(u,0))&&(r.sku===-1||product&&!product.hidden),'Refresh member and product.')
  r.status=accept?'Published':'Rejected'
  r.reason=reason
  perform('Featured product '+r.status,id,()=>{
    if(accept)save('spotlight.'+r.owner,{sku:r.sku,revision:r.revision+1})
    save('featuredSubmissions',list)
  })
}
