import type {Item} from './ApiStation'
import type {OfflineWindow} from './OfflineSettings'

export type Bill={agent?:string|null;buyer?:string|null;shift:string;device:string;items:Item[];cash:string;electronic:string;client_id:string;outlet_version:number;device_version:number}
export type Ticket={bill:Bill;offline:boolean}
const encode=new TextEncoder()
const b64=(data:Uint8Array)=>btoa(String.fromCharCode(...data))
const bytes=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))

// Persist the non-exportable key separately from receipt ciphertext. Never reset
// a missing key to recover an old ticket or silently drop unreadable entries.
async function keyForDevice(create:boolean):Promise<CryptoKey>{
  const candidate=create?await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']):undefined
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('bimketha-pos-keys',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('keys')
    req.onerror=()=>reject(req.error)
    req.onsuccess=()=>{
      const db=req.result
      const tx=db.transaction('keys','readwrite')
      const store=tx.objectStore('keys')
      const read=store.get('receipts')
      read.onsuccess=()=>{if(!read.result&&candidate)store.add(candidate,'receipts')}
      tx.oncomplete=()=>{db.close();const value=read.result??candidate;if(value)resolve(value);else reject(Error('Missing device key'))}
      tx.onabort=()=>{db.close();reject(tx.error)}
    }
  })
}

export function deviceQueue(outlet:string,device:string){
  const prefix='bimketha.pos.v1.'+[outlet,device].join('.')+'.'
  const key=(user:string,bill:Bill)=>prefix+user+'.'+bill.client_id
  async function pending(user?:string):Promise<Ticket[]>{
    const start=user?prefix+user+'.':prefix
    const rows=Object.keys(localStorage).filter(k=>k.startsWith(start)).map(k=>[k,localStorage.getItem(k)!])
    const list:Ticket[]=[]
    let secret:CryptoKey|undefined
    for(const [name,raw] of rows){
      let value=JSON.parse(raw)
      if(value.iv){
        secret??=await keyForDevice(false)
        const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(value.iv),additionalData:encode.encode(name)},secret,bytes(value.data))
        value=JSON.parse(new TextDecoder().decode(plain))
      }
      if(!Array.isArray(value?.bill?.items)||value.bill.device!==device||!name.endsWith('.'+value.bill.client_id))throw Error('Invalid ticket')
      list.push(value)
    }
    return list
  }
  async function save(user:string,ticket:Ticket){
    const name=key(user,ticket.bill)
    const iv=crypto.getRandomValues(new Uint8Array(12))
    const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encode.encode(name)},await keyForDevice(true),encode.encode(JSON.stringify(ticket)))
    localStorage.setItem(name,JSON.stringify({iv:b64(iv),data:b64(new Uint8Array(data))}))
  }
  return {pending,save,key,lock:prefix}
}
const cents=(n:string)=>Math.round(Number(n)*100)
const amount=(items:Item[])=>items.reduce((v,i)=>v+cents(i.price)*i.units,0)
export function offlineBlock(state:OfflineWindow|undefined,elapsed:number,queue:Ticket[],items:Item[],packs:{slug:string;sku:string;available:number}[]){
  if(!state?.rules.enabled)return 'Offline sales disabled for this register.'
  const r=state.rules
  if(elapsed<0||Date.parse(state.server_time)+elapsed>=Date.parse(state.expires))return 'Offline authorization expired. Reconnect and renew.'
  if(queue.some(t=>!t.offline))return 'Reconcile outstanding online tickets first.'
  if(queue.length+state.used>=r.tickets)return 'Offline receipt limit reached.'
  if(amount(items)>cents(r.receipt))return 'Offline sale limit exceeded.'
  if(queue.reduce((n,t)=>n+amount(t.bill.items),cents(state.spent))+amount(items)>cents(r.total))return 'Combined offline limit exceeded.'
  const all=[...queue.flatMap(t=>t.bill.items),...items]
  for(const pack of items){
    const same=(i:{slug:string;sku:string})=>i.slug===pack.slug&&i.sku===pack.sku
    const available=packs.find(same)?.available??0
    if(all.filter(same).reduce((n,i)=>n+i.units,0)>available)return 'Insufficient verified stock after saved tickets.'
  }
}
