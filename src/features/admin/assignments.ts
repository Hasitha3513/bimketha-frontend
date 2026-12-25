import { ensure, perform, read, save, uid } from '../../shared/storage.ts'
import { outlets } from '../partners/directory.ts'
import { inactive } from '../account/profiles.ts'

// Optional demo navigation presets. No production authorization is implied.
export const presets:Record<string,string[]> = {
  'Outlet manager':['pos','operations'], Cashier:['pos'], Warehouse:['warehouse','inventory'],
  Packaging:['packaging','labels'], Delivery:['delivery'], 'Finance operator':['finance','operations'],
  'Finance reviewer':['finance','operations'], Marketing:['poster'], Support:['engagement'],
}
type Assignment = { id:string; alias:string; role:string; outlet:string; active:boolean }
export const assignments = () => read<Assignment[]>('demoStaff',[])
export function assign(alias:string,role:string,outlet:string) {
  ensure(staff()===undefined,'Switch to head office before assigning roles.')
  const scoped = role==='Outlet manager' || role==='Cashier'
  alias=alias.trim()
  ensure(alias && alias.length<=60 && Object.hasOwn(presets,role),'Provide a sample alias and role.')
  ensure(!assignments().some(x=>x.alias.toLowerCase()===alias.toLowerCase()),'Alias already assigned.')
  const branch=outlets().find(o=>o.id===outlet && o.active && !inactive(o.owner))
  if(scoped && outlet!=='HQ') ensure(branch && (role!=='Cashier'||branch.staff.includes(alias)),
    'Choose an active outlet and use its registered cashier name.')
  const row={id:uid('STAFF'),alias,role,outlet:scoped?outlet:'',active:true}
  perform('Assign demo role',row.id+' · '+role,()=>save('demoStaff',[...assignments(),row]))
  return row.id
}
export function activate(id:string,active:boolean) {
  ensure(staff()===undefined,'Switch to head office before changing assignments.')
  const rows=assignments(),row=rows.find(x=>x.id===id)
  ensure(row && row.active!==active,'Check staff and current status.')
  row.active=active
  perform(active?'Activate role':'Suspend role',id,()=>save('demoStaff',rows))
}
export function staff() {
  const id=read<string>('staffPreview','')
  if(!id)return undefined
  const row=assignments().find(x=>x.id===id)
  if(!row || !row.active || !Object.hasOwn(presets,row.role))return null
  if(row.outlet && row.outlet!=='HQ' && !outlets().some(o=>o.id===row.outlet && o.active &&
    !inactive(o.owner) && (row.role!=='Cashier'||o.staff.includes(row.alias)))) return null
  return row
}
export function shiftAccess(outlet:string,cashier:string) {
  const actor=staff()
  return actor===undefined || (!!actor && actor.outlet===outlet &&
    (actor.role==='Outlet manager' || (actor.role==='Cashier' && actor.alias===cashier)))
}
export function allowed(page:string) {
  const row=staff()
  return row===undefined || (!!row && presets[row.role].includes(page))
}
