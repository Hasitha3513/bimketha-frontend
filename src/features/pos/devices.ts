import {ensure,perform,read,save} from '../../shared/storage.ts'
import {staff} from '../admin/assignments.ts'
import {customers} from '../account/profiles.ts'
import {approved,settings} from '../orders/fulfillment.ts'
import {outlets} from '../partners/network.ts'

type Device={outlet:string;device:string;active:boolean;at:number}
export const devices=()=>read<Device[]>('terminalRoster',[])
export const terminalEnabled=(outlet:string,device:string)=>!devices().some(x=>x.outlet===outlet&&x.device===device&&!x.active)
export function configure(outlet:string,device:string,active:boolean){
  device=device.trim()
  const list=devices(),old=list.find(x=>x.outlet===outlet&&x.device===device)
  ensure(staff()===undefined&&device&&old?.active!==active&&(outlet==='HQ'||outlets().some(x=>x.id===outlet&&x.active)),'Check outlet, device or duplicate registration.')
  perform('Configure terminal',outlet+' · '+device,()=>save('terminalRoster',[{outlet,device,active,at:Date.now()},...list.filter(x=>x!==old)]))
}
export const attributionOn=()=>read('posAgentPreview',false)
export function toggleAttribution(){
  ensure(staff()===undefined,'Head office only.')
  perform('Change POS attribution preview',String(!attributionOn()),()=>save('posAgentPreview',!attributionOn()))
}
export function agentPreview(code:string,buyer:string,due:number){
  if(!code.trim()||!attributionOn())return
  let ref=code.trim()
  try{ref=new URL(ref).searchParams.get('ref')||''}catch{/* Plain agent code */}
  const agent=customers().find(x=>x.ref.toLowerCase()===ref.toLowerCase()&&approved(x,0)&&x.ref!==buyer)
  if(agent)return {agent:agent.ref,estimate:Math.floor(Math.max(0,due)*settings().commission/100)}
}
