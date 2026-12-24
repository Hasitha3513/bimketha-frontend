/** Browser-only data boundary. Never submit a real password, payment or address. */
export const prefix='bimketha.web.1.'
export function read<T>(key:string,fallback:T):T {
  const value=localStorage.getItem(prefix+key)
  return value===null ? fallback : JSON.parse(value)
}
export function save<T>(key:string,value:T){
  localStorage.setItem(prefix+key,JSON.stringify(value))
  window.dispatchEvent(new Event('bim-change'))
}
export function subscribe(notify:()=>void){
  window.addEventListener('storage',notify)
  window.addEventListener('bim-change',notify)
  return ()=>{ window.removeEventListener('storage',notify);window.removeEventListener('bim-change',notify) }
}
export type Product={name:string[],desc:string[],size:string,price:number,img:string,hidden?:boolean,cat:number}
export type Content={products:Product[],categories:string[][],brand:string,order:number[],club:{lots:{code:string,status:string,expiry:string}[],recipes:{on:boolean}[]},campaigns:{on:boolean}[],flashSales:unknown[]}
type Release={saved:number,revision:number,content:Content}
export const releases=()=>read<Release[]>('releases',[])
export const latest=()=>releases()[0] || {revision:0,saved:0,content:undefined}
export function publish(content:Content,revision:number){
  const history=releases()
  if((history[0]?.revision??0)!==revision) throw Error('Your draft is out of date. Reload and compare it with the latest version.')
  const next={saved:Date.now(),revision:revision+1,content}
  save('releases',[next,...history.slice(0,14)])
  return {revision:next.revision}
}

export interface Order {
  id:string;amount:number;stage:number;items:Record<string,number>;names?:Record<string,string[]>
  delivery?:{address?:string,date?:string,slot?:string}
  gift?:{recipient:{name:string,address:string,city:string},kind:number}
}
type Cell={revision:number,value:unknown}
type Profile={name:string,ref:string,email:string,phone:string,joined:number,factor:boolean,codes:string[]}
export type Account=Profile & {data:Record<string,Cell>}
type Session={scope:string,until:number,method:string}
export const customers=()=>read<Account[]>('accounts',[])
export function changeAccount(ref:string,change:(person:Account)=>void){
  const people=customers(),person=people.find(c=>c.ref===ref)
  if(!person)throw Error('Unknown profile')
  change(person);save('accounts',people)
  return person
}
export function orders(person:Account){return (person.data.orders?.value??[]) as Order[]}
export function advance(ref:string,id:string,from:number,reject=false){
  changeAccount(ref,person=>{
    const order=orders(person).find(o=>o.id===id)
    if(!order||order.stage!==from||from<0||from>=3||reject&&from!==0)throw Error('Order already updated. Check its status.')
    order.stage=reject?4:from+1
    person.data.orders.revision++
  })
  localStorage.setItem('bim08.records',crypto.randomUUID())
}
export function session(){
  const value=read<Session|null>('session',null)
  return value&&value.until>Date.now()?value:null
}
export const activeUser=()=>customers().find(c=>c.ref===session()?.scope)
export function access(){
  const data=session(),user=activeUser()
  return {known:true,until:0,...(data&&user?data:{}),displayName:user?.name??'',storeRevision:latest().revision,storeTime:Date.now()}
}
export const demoCode='246810'
export function enter(email:string,name:string,method:string,code=''){
  const address=email.trim().toLowerCase()
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)||address.length>128)throw Error('Check the demo email.')
  const people=customers()
  let user=people.find(c=>c.email===address)
  if(!user){
    user={email:address,name:(name.trim()||address.split('@')[0]).slice(0,80),joined:Date.now(),ref:'BK-'+crypto.randomUUID().slice(0,10),phone:'',factor:false,codes:[],data:{}}
    people.push(user);save('accounts',people)
  }
  if(user.factor&&code!==demoCode){
    const key=code.replaceAll('-','')
    if(!user.codes.includes(key))return false
    user.codes=user.codes.filter(k=>k!==key);save('accounts',people)
  }
  save('session',{scope:user.ref,method,until:Date.now()+43200000})
  return true
}
export function shop(path:string,body?:Record<string,unknown>,expected?:string){
  if(path==='access')return access()
  const user=activeUser()
  if(!user||expected&&expected!==user.ref)throw Object.assign(Error('Sign in again'),{status:401})
  if(path==='leave'){save('session',null);return {}}
  if(path==='profile'&&!body)return {...user,left:user.codes.length,devices:[{current:true,ref:user.ref,label:'Local browser',method:session()?.method,seen:Date.now(),until:session()?.until}]}
  if(path==='data'&&!body)return user.data
  if(path==='setup')return {manual:demoCode,uri:'BIM KETHA simulation '+demoCode}
  if(!body)throw Error('Missing form')
  if(path==='profile'){
    const name=String(body.name||'').trim()
    if(!name||name.length>80)throw Error('Enter a valid name')
    changeAccount(user.ref,c=>{c.name=name;c.phone=String(body.phone||'').slice(0,23)})
    return {}
  }
  if(path==='data'){
    const key=String(body.kind)
    if(!['bag','orders','likes','addresses','applications','myDesign','giftDraft','cookbook','dailyPrize','appliedCampaign'].includes(key))throw Error('Unknown record')
    const revision=user.data[key]?.revision??0
    if(body.revision!==revision)throw Error('Newer record exists')
    changeAccount(user.ref,c=>{c.data[key]={value:body.value,revision:revision+1}})
    return {revision:revision+1}
  }
  if(['enable','disable','codes'].includes(path)){
    if(body.code!==demoCode&&!user.codes.includes(String(body.code).replaceAll('-','')))throw Error('Check the simulation code')
    const codes=path==='disable'?[]:Array.from({length:6},()=>crypto.randomUUID().replaceAll('-','').slice(0,10))
    changeAccount(user.ref,c=>{c.factor=path!=='disable';c.codes=codes})
    return {codes}
  }
  throw Error('Unknown account action')
}
