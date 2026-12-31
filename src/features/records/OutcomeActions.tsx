type Item={id:string;kind:string;state:string;version:number;maker:string;details:Record<string,string>}
type Props={item:Item;me:string;manager:boolean;reason:string;send:(body:object)=>void}

export function OutcomeActions({item,me,manager,reason,send}:Props){
  const disabled=!reason.trim()
  const act=(action:string,extra:object={})=>send({action,item:item.id,version:item.version,...extra})
  if(item.kind==='quote'){
    const own=manager&&item.maker===me
    if(own&&item.state==='draft')return <form onSubmit={e=>{
      e.preventDefault()
      act('address_quote',{buyer:new FormData(e.currentTarget).get('buyer')})
    }}>
      <label>Buyer account UUID<input name="buyer" required maxLength={36}/></label>
      <button disabled={disabled}>Submit recipient for review</button>
    </form>
    if(item.state==='addressed'&&me!==item.maker&&me!==item.details.buyer)return <>
      <button disabled={disabled} onClick={()=>act('approve_quote')}>Approve recipient</button>
      <button disabled={disabled} onClick={()=>act('reject_quote')}>Reject recipient</button>
    </>
    if(own&&item.state==='cleared')return <button disabled={disabled} onClick={()=>act('issue_quote')}>Issue quotation</button>
  }
  if(manager&&item.kind==='asset'&&item.state==='posted')return <form onSubmit={e=>{
    e.preventDefault()
    act('depreciate',{month:new FormData(e.currentTarget).get('month')})
  }}>
    <label>Depreciation month<input name="month" type="month" min={item.details.month} required/></label>
    <button disabled={disabled}>Prepare depreciation</button>
  </form>
  if(manager&&item.kind==='depreciation'&&item.state==='posted')return <button disabled={disabled} onClick={()=>act('offset_charge')}>Request depreciation offset</button>
  return null
}
