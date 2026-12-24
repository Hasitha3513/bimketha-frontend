import {changeAccount} from '../account/profiles.ts'
import type {Account} from '../account/profiles.ts'

export interface Order {
  id:string;amount:number;stage:number;items:Record<string,number>;names?:Record<string,string[]>
  delivery?:{address?:string,date?:string,slot?:string}
  gift?:{recipient:{name:string,address:string,city:string},kind:number}
}
export function orders(person:Account){return (person.data.orders?.value??[]) as Order[]}
export function advance(ref:string,id:string,from:number,reject=false){
  changeAccount(ref,person=>{
    const order=orders(person).find(o=>o.id===id)
    if(!order||order.stage!==from||from<0||from>=3||reject&&from!==0)throw Error('Order already updated. Check its status.')
    order.stage=reject?4:from+1
    person.data.orders.revision++
  })
  localStorage.setItem('bimketha.browser.records',crypto.randomUUID())
}
