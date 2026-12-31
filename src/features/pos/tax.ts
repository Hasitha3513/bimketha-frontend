export type Terms={version:number;mode:string;rounding:string;schedule:{scope:string;slug:string|null;rate:string;treatment:string}[]}
function round(a:number,b:number,divisor:number,even:boolean){
  const n=BigInt(a)*BigInt(b)
  const d=BigInt(divisor)
  const q=n/d
  return Number(q)+Number(2n*(n%d)>d||(2n*(n%d)===d&&(!even||q%2n===1n)))
}
// Allocate discounts in the same order as the server. The bill must match its recalculation.
export function preview(policy:Terms,items:{slug:string;sku:string;price:string;units:number}[],categories:Map<string,string>,total:number){
  if(!Number.isFinite(total)||total<0)return null
  const cents=(v:number)=>Math.round(v*100)
  const lines=items.map(x=>({...x,amount:cents(Number(x.price))*x.units})).sort((a,b)=>a.slug===b.slug?(a.sku<b.sku?-1:1):a.slug<b.slug?-1:1)
  const gross=lines.reduce((s,i)=>s+i.amount,0)
  let offset=0,allocated=0,tax=0
  for(const i of lines){
    const r=policy.schedule.find(x=>x.scope==='product'&&x.slug===i.slug)??policy.schedule.find(x=>x.scope==='category'&&x.slug===categories.get(i.slug))??policy.schedule.find(x=>x.scope==='all')
    if(!r||!gross)return null
    offset+=i.amount
    const next=round(offset,cents(total),gross,true)
    const rate=cents(Number(r.rate))
    tax+=round(next-allocated,rate,10000+(policy.mode==='inclusive'?rate:0),policy.rounding==='half_even')
    allocated=next
  }
  return {tax:tax/100,due:(cents(total)+(policy.mode==='exclusive'?tax:0))/100}
}
