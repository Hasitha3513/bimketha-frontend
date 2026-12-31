import type {Requirements} from '../identity/ProvenancePolicy'
import {useState,useEffect,type FormEvent} from 'react'
import {request,apiUrl,ApiError} from '../../shared/api'
import {createQR} from '../passport/qr'

type Warehouse={
  suppliers:{id:string;name:string;contact:string}[]
  bins:{code:string;capacity:number}[]
  pouches:number
  purchases:{id:string;reference:string;supplier:string;slug:string;grams:number;remaining:number;returned_g:number;cost:string|null;code:string;bin:string;state:string;expiry:string;recalled:boolean}[]
}
type Proof={version:number;approved_version?:number;origin:string;manufactured:string;supplier_record:string;category:string;origin_rights:string;certificate?:string;certificate_rights?:string;qc?:string;reviewer?:string}
type Batch={provenance?:Proof;affected:{reference:string;kind:string;units:number;state:string}[];id:string;source:string;code:string;state:string;sku:string;size_g:number;units:number;used_g:number;waste:number;rejects:number;held:boolean;recalled:boolean;expiry:string}
type Slot={batch:string;day:string;worker:string;machine:string;start_minute:number;end_minute:number;version:number}
type Ledger={
  history:{id:string;actor:string;target:string;at:string;action:string;details:Record<string,string|number>}[]
  balances:{batch:string;receipts:number;issues:number;adjustments:number;closing:number;matches:boolean}[]
}
type Inventory={
  stock:{batch:string;code:string;sku:string;expiry:string;available:number;units:number;reserved:number;blocked:boolean;version:number}[]
  allocations:{id:string;batch:string;kind:string;state:string;destination:string;outlet:string;units:number;group_id:string;counted:number;quote:string}[]
  movements:{id:string;at:string;batch:string;action:string;delta:number;reserved_delta:number;balance:number;reference:string}[]
}
type Worker={name:string;account:string;role:string}
type Choice=[string,string]
type Field=[string,string,('text'|'qty'|'money'|'zero'|'date'|Choice[])?]
const warehouse='warehouse', desk='warehouse/desk', packaging='packaging', inventory='inventory'
const qty:Field=['units','Units','qty']
const decisions:Record<string,string[]>={
  pending:['approve_count','reject_count'],quoted:['accept','cancel_transfer'],accepted:['dispatch','cancel_transfer'],
  sent:['receive_transfer'],quarantined:['return_damage'],returning:['receive_damage'],inspection:['release_damage','discard_damage'],
  reserved:['consume','cancel_reservation'],
}

async function load(outlet:string,base:string,signal:AbortSignal){
  const me=await request<{id:string;memberships:{outlet:string;role:string;access?:Record<string,string>}[]}>('auth/me',undefined,signal)
  const membership=me.memberships.find(m=>m.outlet===outlet)
  const rights=membership?.access
  const role=rights?(rights.warehouse||rights.packaging||rights.inventory):membership?.role
  const read=<T,>(path:string)=>request<T>(base+path,undefined,signal)
  const [store,batches,slots,ledger,stock,team,rules]=await Promise.all([
    !rights||rights.warehouse?read<Warehouse>(warehouse):{bins:[],suppliers:[],purchases:[],pouches:0},!rights||rights.packaging?read<Batch[]>(packaging):[],!rights||rights.packaging?read<Slot[]>(packaging+'/schedule'):[],
    !rights||rights.warehouse?read<Ledger>(desk):{history:[],balances:[]},!rights||rights.inventory?read<Inventory>(inventory):{stock:[],allocations:[],movements:[]},role==='manager'&&['manager','business_owner','super_admin'].includes(membership?.role||'')?read<Worker[]>('staff'):[],
    !rights||rights.packaging?read<Requirements|null>(packaging+'/requirements'):null
  ])
  return {rules,store,batches,slots,ledger,stock,team,role,rights,legacy:['manager','warehouse','reviewer'].includes(membership?.role||''),actor:me.id}
}

function labelImage(code:string){
  const qr=createQR()
  qr.addData(apiUrl('passport/'+code).href)
  qr.make()
  return qr.createDataURL(3)
}

export function SupplyDesk({outlet}:{outlet:string}){
  const base='outlets/'+encodeURIComponent(outlet)+'/'
  const [data,set]=useState<Awaited<ReturnType<typeof load>>>()
  const [revision,update]=useState(0)
  const [busy,wait]=useState(true)
  const [message,say]=useState('Ready')
  const [reason,explain]=useState('')
  const [printId,print]=useState('')
  useEffect(()=>{
    const controller=new AbortController()
    load(outlet,base,controller.signal).then(result=>{
      if(!controller.signal.aborted){set(result);wait(false)}
    }).catch(e=>{if(!controller.signal.aborted){set(undefined);say(e.message);wait(false)}})
    return ()=>controller.abort()
  },[base,outlet,revision])
  function reload(){wait(true);update(n=>n+1)}
  function form(title:string,path:string,action:string,fields:Field[]=[],fixed:object={}){
    const area=path.split('/')[0]
    const gates:Record<string,string>={supplier:'place_purchase_orders',offer:'place_purchase_orders',order:'place_purchase_orders',award:'approve_goods',receive:'receive_goods',approve_receipt:'approve_goods',reject_receipt:'approve_goods',count:'adjust_counts',approve_count:'approve_counts',reject_count:'approve_counts',transfer:'transfer_stock',dispatch:'transfer_stock',accept:'transfer_stock',receive_transfer:'transfer_stock',cancel_transfer:'transfer_stock',discard_damage:'write_off',pack:'pack_goods',release:'release_batch',reject:'release_batch'}
    if(data?.rights&&(!data.rights[area]||data.rights[area]==='view'||(!data.legacy&&gates[action]&&!data.rights[gates[action]])))return null
    async function submit(e:FormEvent<HTMLFormElement>){
      e.preventDefault()
      if(busy||!reason.trim())return
      const values=new FormData(e.currentTarget)
      const body=Object.fromEntries(fields.map(([k,,type])=>[k,type==='qty'||type==='zero'?Number(values.get(k)):values.get(k)]))
      const evidence:Record<string,unknown>={}
      if(action==='pack'&&data?.rules){
        for(const key of ['category','manufactured','origin','origin_rights','supplier_record','certificate','certificate_rights']){
          if(body[key])evidence[key]=body[key]
          delete body[key]
        }
      }
      wait(true)
      try{
        const result=await request<{state:string;id:string}>(base+path,{...body,...(action==='pack'&&data?.rules?{evidence}:{}),...fixed,key:crypto.randomUUID(),reason,...(action?{action}:{})})
        say(title+' · '+result.state)
        print(action==='label'?result.id:'')
        explain('')
        reload()
      }catch(err){say(err instanceof ApiError?err.message:'Refresh to check the saved result.');wait(false)}
    }
    return <form key={title} aria-label={title} onSubmit={submit}>
      {fields.map(([name,label,type])=><label key={name}>{label}
        {Array.isArray(type)?<select required name={name}>{type.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>:
          <input required name={name} type={type==='date'?'date':!type||type==='text'?'text':'number'} min={type==='zero'?0:type==='money'?0.01:1} step={type==='money'?0.01:1} defaultValue={type==='zero'?0:undefined}/>}
      </label>)}
      <button disabled={busy||!reason.trim()}>{title}</button>
    </form>
  }
  const header=<><h1>Supply desk</h1><p>Sandbox · {outlet} · {data?.role}</p>
    <button disabled={busy} onClick={reload}>Refresh supply</button>
    <p role="status">{busy?'Updating…':message}</p>
    <label>Action reason<input maxLength={80} value={reason} onChange={e=>explain(e.target.value)} placeholder="Required for each change"/></label></>
  if(!data)return header
  const {store,batches,slots,ledger,stock,team,role,actor}=data
  const operator=role==='manager'||role==='warehouse'
  const reviewer=role==='manager'||role==='reviewer'
  const rules=data.rules
  const evidence:Field[]=rules?[
    ['category','Run category',rules.samples?[['retail','Retail'],['sample','Sample · no sale']]:[['retail','Retail']]],
    ['manufactured','Manufacturing date','date'],['origin','Public origin'],['supplier_record','Verified supplier record reference'],
    ['origin_rights','Origin evidence and rights reference']
  ]:[['code','Finished lot']]
  if(rules?.certificate)evidence.push(['certificate','Certificate reference'],['certificate_rights','Certificate rights reference'])
  const bins:Choice[]=store.bins.map(b=>[b.code,b.code])
  const workers:Choice[]=team.filter(w=>['warehouse','storekeeper','packing_officer'].includes(w.role)).map(w=>[w.account,w.name+' · '+w.account.slice(0,8)])
  const supplier=(id:string)=>store.suppliers.find(s=>s.id===id)?.name
  const offers=ledger.history.filter(e=>e.action==='offer').sort((a,b)=>String(a.details.request).localeCompare(String(b.details.request))||Number(a.details.cost)-Number(b.details.cost))
  const label=ledger.history.find(e=>e.id===printId&&stock.stock.some(s=>s.batch===e.target&&!s.blocked))
  const image=label?labelImage(String(label.details.code)):""
  return <section className="supplyDesk">{header}
    {rules&&<p>Batch references are assigned automatically. Minimum shelf life {rules.minimum_days} days. {rules.release?'Independent QC required.':'New releases paused.'} Record evidence references only. Never enter private information in the public origin.</p>}
    <nav>{['Receiving','Packaging','Inventory','History'].map(n=><a href={'#'+n} key={n}>{n}</a>)}</nav>
    <h2 id="Receiving">Receiving</h2>
    <p>{store.bins.map(b=>b.code+' · '+b.capacity+' g').join(' / ')||'No bins'}</p>
    {store.suppliers.map(s=><p key={s.id}>{s.name} · {s.contact}</p>)}
    {operator&&<>
      {form('Register supplier',warehouse,'supplier',[['name','Supplier name'],['contact','Contact']])}
      {form('Create bin',warehouse,'bin',[['code','Bin code'],['capacity','Capacity (g)','qty']])}
      {store.suppliers.length>0&&form('Add quotation',desk,'offer',[
        ['supplier','Supplier',store.suppliers.map(s=>[s.id,s.name])],['request','Request code'],['reference','Quotation reference'],
        ['slug','Product slug'],['grams','Weight (g)','qty'],['cost','Total LKR','money'],['valid_until','Valid until','date']
      ])}
    </>}
    <h3>Quotations by request and cost</h3>
    {offers.map(o=>{
      const d=o.details
      const award=ledger.history.find(x=>x.action==='award'&&x.details.request===d.request)
      return <article key={o.id}>{d.request} · {supplier(o.target)} · {d.reference} · {d.slug} · {d.grams} g{d.cost!=null&&' · LKR '+d.cost} · valid to {d.valid_until}
        {award?<p>{award.details.offer===o.id?'Selected · '+award.details.reference:'Closed'}</p>:
          reviewer&&o.actor!==actor&&form('Issue PO',desk,'award',[['reference','PO number']],{offer:o.id})}
      </article>
    })}
    <h3>Purchase orders and goods received</h3>
    {store.purchases.map(p=>{
      const order={order:p.id}
      return <article key={p.id}><strong>{p.reference} · {supplier(p.supplier)} · {p.slug} · {p.state}</strong>
        <p>{p.code} {p.bin} {p.expiry} {p.recalled&&'Recalled'}{p.cost!=null&&' · LKR '+p.cost}</p>
        <p>Ordered {p.grams} g · Available input {p.remaining} g · Returned {p.returned_g} g</p>
        {operator&&p.state==='ordered'&&form('Receive lot',warehouse,'receive',[['code','Supplier lot'],['bin','Receiving bin',bins],['expiry','Expiry','date']],order)}
        {reviewer&&p.state==='inspection'&&<>{form('Accept receipt',warehouse,'approve_receipt',[],order)}{form('Reject receipt',warehouse,'reject_receipt',[],order)}</>}
        {operator&&['rejected','available'].includes(p.state)&&form('Return to supplier',desk,'return_bulk',[['grams','Return grams','qty']],order)}
        {p.state==='available'&&!p.recalled&&<>
          {reviewer&&form('Recall source',warehouse,'recall_source',[],order)}
          {operator&&<>
            {form('Move lot','warehouse/relocate','',[['destination_bin','Move to',bins.filter(([code])=>code!==p.bin)]],{...order,source_bin:p.bin})}
            {form('Reserve pack run',packaging,'pack',[...evidence,['sku','Pack SKU'],qty,['rejects','Rejected packs','zero'],['waste','Waste (g)','zero']],order)}
          </>}
        </>}
      </article>
    })}
    <h2 id="Packaging">Packaging</h2>
    <p>Free pouches · {store.pouches} · Each good or rejected pack consumes one pouch and the published pack weight.</p>
    {operator&&form('Receive materials',warehouse,'materials',[['pouches','Pouches','qty']])}
    {batches.map(b=>{
      const batch={batch:b.id}
      const source=store.purchases.find(p=>p.id===b.source)
      const slot=slots.find(s=>s.batch===b.id)
      const labour=ledger.history.find(x=>x.target===b.id&&x.action==='labour')
      const run=(action:string)=>form(action.replaceAll('_',' '),packaging,action,b.provenance&&['release','reject'].includes(action)?[['inspection',action==='release'?'QC pass and supplier verification reference':'Failed inspection reference']]:[],batch)
      return <article key={b.id}><strong>{source?.code} → {b.code} · {b.sku} · {b.state}</strong>
        <p>Expiry {b.expiry} {b.held&&' · Held'} {b.recalled&&' · Recalled'}</p>
        {b.provenance&&<div>
          <p>{b.provenance.category} · {b.provenance.origin} · Manufactured {b.provenance.manufactured} · Policy v{b.provenance.version}</p>
          <p>Supplier verification · {b.provenance.supplier_record} · Origin rights · {b.provenance.origin_rights}</p>
          {b.provenance.certificate&&<p>Certificate {b.provenance.certificate} · Rights {b.provenance.certificate_rights}</p>}
          {b.provenance.qc&&<p>Inspection {b.provenance.qc} · Reviewer {b.provenance.reviewer} · v{b.provenance.approved_version}</p>}
        </div>}
        {b.affected?.length>0&&<details><summary>Trace orders, receipts and transfers ({b.affected.length})</summary>
          {b.affected.map((a,i)=><p key={i}>{a.kind} · {a.reference} · {a.units} units · {a.state}</p>)}
        </details>}
        {rules&&!b.provenance&&['reserved','review'].includes(b.state)&&<p>Missing provenance. Cancel or reject and prepare a documented run.</p>}
        <p>BOM · {b.size_g} g × {b.units+b.rejects} pouches + {b.waste} g waste = {b.used_g} g</p>
        <p>Good {b.units} · Rejected {b.rejects} · Yield {(100*b.size_g*b.units/b.used_g).toFixed(2)}%</p>
        {slot&&<p>{slot.machine} · {slot.worker} · {slot.day} · {slot.end_minute-slot.start_minute} min</p>}
        {labour&&<p>Labour · {labour.details.minutes} min{labour.details.cost!=null&&' · LKR '+labour.details.cost}</p>}
        {b.state==='reserved'&&operator&&<>
          {!b.recalled&&<>
            {role==='manager'&&!labour&&form('Schedule worker','packaging/schedule','',[['worker','Worker',workers],['machine','Machine'],['day','Work day','date'],['start_minute','Start minute','zero'],['end_minute','End minute','qty']],{...batch,version:slot?.version??0})}
            {slot&&!labour&&form('Record labour',desk,'labour',[['minutes','Worked minutes','qty'],['hourly','LKR per hour','money']],{...batch,version:slot.version})}
            {form('Submit for QC',packaging,'review',[],batch)}
          </>}
          {!labour&&run('cancel_pack')}
        </>}
        {reviewer&&(b.state==='review'||(b.recalled&&b.state==='reserved'&&labour))&&<>{!b.recalled&&(!rules||rules.release&&b.provenance?.category==='retail')&&run('release')}{run('reject')}</>}
        {b.state==='released'&&<>
          <a href={apiUrl('passport/'+b.code).href}>Public passport</a>
          {!b.recalled&&<>
            {reviewer&&run('recall')}
            {b.held?reviewer&&run('lift_hold'):operator&&<>
              {run('hold')}
              {form('Prepare labels',desk,'label',[['layout','Label size',[['standard','Standard'],['compact','Compact']]],['copies','Copies','qty']],batch)}
            </>}
          </>}
        </>}
      </article>
    })}
    {label&&<div className="printSheet"><button onClick={()=>{window.print();print("")}}>Print labels</button>
      {Array.from({length:Number(label.details.copies)},(_,i)=><div key={i} className={String(label.details.layout)}>
        <img alt="Lot QR" src={image}/><span>{label.details.code} · {label.details.sku} · {label.details.size_g} g · EXP {label.details.expiry}</span>
      </div>)}
    </div>}
    <h2 id="Inventory">Inventory</h2>
    {operator&&form('Reserve stock',inventory,'reserve',[['slug','Product slug'],['sku','Pack SKU'],qty])}
    {stock.stock.map(s=>{
      const line=ledger.balances.find(x=>x.batch===s.batch)
      const batch={batch:s.batch}
      return <article key={s.batch}><strong>{s.code} · {s.sku} · {s.expiry} · {s.blocked?'Blocked':'Available '+s.available}</strong>
        <p>On hand {s.units} · Reserved {s.reserved}</p>
        {line&&<p>Opening 0 + receipts {line.receipts} − issues {line.issues} + adjustments {line.adjustments} = {line.closing} · {line.matches?'Balanced':'Check variance'}</p>}
        {operator&&<>
          {form('Cycle count',inventory,'count',[['counted','Counted units','zero']],{...batch,version:s.version})}
          {form('Quarantine damage',inventory,'damage',[qty],batch)}
          {!s.blocked&&form('Quote transfer',inventory,'transfer',[['destination','Destination outlet'],qty,['quote','Transfer LKR','money']],batch)}
        </>}
      </article>
    })}
    {stock.allocations.filter(a=>decisions[a.state]&&['reservation','transfer','damage','count'].includes(a.kind)).map(a=><article key={a.id}>
      {stock.stock.find(x=>x.batch===a.batch)?.code||a.batch} · {a.kind} · {a.state} · {a.units} units · {a.outlet} {a.destination&&'→ '+a.destination} {a.quote&&'LKR '+a.quote} {a.kind==='count'&&'Counted '+a.counted}
      {decisions[a.state].map(action=>{
        const dest=['accept','receive_transfer','receive_damage','release_damage','discard_damage'].includes(action)
        const review=['approve_count','reject_count','release_damage','discard_damage'].includes(action)
        if((dest?a.destination:a.outlet)!==outlet||!(review?reviewer:operator))return null
        return form(action.replaceAll('_',' '),inventory,action,[],a.kind==='reservation'?{group:a.group_id}:{allocation:a.id})
      })}
    </article>)}
    <h2 id="History">History</h2>
    {ledger.history.slice().reverse().map(e=><p key={e.id}>{e.at} · {e.action} · {Object.entries(e.details).map(([k,v])=>k+' '+v).join(' · ')}</p>)}
    {stock.movements.map(m=><p key={m.id}>{m.at} · {stock.stock.find(s=>s.batch===m.batch)?.code} · {m.action} · Δ {m.delta} · Reserved Δ {m.reserved_delta} · Balance {m.balance} · {m.reference}</p>)}
  </section>
}
