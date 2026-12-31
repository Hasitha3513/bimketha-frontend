export type Breakdown={version:number;mode:string;rate:string;net:string;tax:string;due:string;disclosure:string;jurisdiction:string;treatment:string}
export function TaxLine({part}:{part?:Breakdown}){
  return part?<span><br/>{part.jurisdiction} · {part.disclosure} · v{part.version}<br/>
    {part.mode} · {part.treatment} · Net {part.net} · Tax {part.rate}% LKR {part.tax} · Due {part.due}</span>:null
}
