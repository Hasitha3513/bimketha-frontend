import { ensure,integer } from '../../shared/storage.ts'
import { availableUnits,journal } from '../inventory/stock.ts'
import { shiftAccess,staff } from '../admin/assignments.ts'

type Selection = Record<string, number>
export function evaluateExchange(outlet:string,id:string,returns:Selection,replacements:Selection){
  const rows=journal()
  const receipt=rows.find(m=>m.id===id && m.outlet===outlet)
  ensure(shiftAccess(outlet,'') && staff()?.role!=='Cashier','Use an outlet manager.')
  ensure(receipt?.prices && Number(receipt.sale)>0 && !rows.some(x=>x.reversed===id),'Select an unreversed itemized receipt.')
  const c=window.BimContent
  const available=availableUnits(c,outlet)
  let original=0, count=0, replacement=0
  for(const [k,n] of Object.entries(returns)){
    const price=receipt.prices[k]
    ensure(integer(n,0) && n<=-receipt.units[k] && integer(price),'Check return units against the original receipt.')
    count+=n
    original+=n*price
  }
  ensure(count && count<Object.values(receipt.units).reduce((total,n)=>total-n,0),'Select part of the original bill. Use full exchange for all units.')
  for(const [k,n] of Object.entries(replacements)){
    ensure(String(+k)===k && integer(n,0) && n<=available[+k] && integer(c.products[+k].price),'Check replacement quantities and released stock.')
    replacement+=n*c.products[+k].price
  }
  ensure(replacement>0,'Select replacement items.')
  return {original,replacement,difference:replacement-original,points:receipt.points||0,discount:receipt.discount||0}
}
