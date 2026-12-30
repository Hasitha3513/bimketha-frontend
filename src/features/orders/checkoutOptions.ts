export type Gift = {
  kind:'giftpack'|'hamper'; quantity:number; box:string; ribbon:string; card:string
  recipient:string; message:string; surprise:boolean
}
export const designs={box:['Classic','Kraft','Midnight'],ribbon:['Pine','Berry','Gold','Ocean'],card:['Botanical','Celebration','Minimal']}
export const initialGift:Gift={kind:'giftpack',quantity:1,box:'Classic',ribbon:'Pine',card:'Botanical',recipient:'',message:'',surprise:false}
export type DeliveryTerms={version:number;grams:number;shipping:string;cod_fee:string;earliest:number;latest:number;courier:string|null;attempts:number;return_days:number;damage_hours:number;evidence:boolean;cancellations:boolean;notify:boolean;wording:string}
export type Options = {
  delivery_terms?:DeliveryTerms|null
  selected:{cod?:boolean;slot?:string|null;gift:Gift|null;collection_site:string|null;ref:string|null;assist:string|null}
  delivery_fee?:string;zone_name?:string;packaging:string;availability:number[];site_name:string|null;partner_name:string|null
}
export function selections(params:URLSearchParams,site?:string,gift?:Gift){
  return {collection_site:site||null,gift:gift||null,ref:params.get('ref')||null,assist:params.get('assist')||null}
}
export function currentQuote(quote:{expires:string;version:number},version:number,at=Date.now()){
  return quote.version===version&&Date.parse(quote.expires)>at
}
