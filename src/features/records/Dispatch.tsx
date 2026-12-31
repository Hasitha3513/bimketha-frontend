import { useEffect, useState, type FormEvent } from 'react'
import { request } from '../catalog/published'

type Slot = {batch:string; worker:string; machine:string; day:string; start_minute:number; end_minute:number; version:number}
type Batch = {id:string; code:string; state:string; recalled:boolean}
type Worker = {account:string; name:string; role:string}
type Stock = {bins:{code:string}[]; purchases:{id:string; code:string; bin:string; state:string; recalled:boolean}[]}
type Desk = {slots:Slot[]; batches:Batch[]; workers:Worker[]; stock:Stock}
function minutes(raw:string) {
  const [h,m]=raw.split(':').map(Number)
  return h*60+m
}
const clock=(minute:number)=>String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0')

export default function Dispatch({base}:{base:string}){
  const [desk,setDesk]=useState<Desk>()
  const [notice,say]=useState('')
  const [refresh,reload]=useState(0)
  const [saving,setSaving]=useState(false)
  const [selectedLot,selectLot]=useState('')
  const [selectedBatch,selectBatch]=useState('')
  const lots=desk?.stock.purchases.filter(p=>p.state==='available'&&!p.recalled)??[]
  const batches=desk?.batches.filter(b=>b.state==='reserved'&&!b.recalled)??[]
  const lot=lots.find(p=>p.id===selectedLot)??lots[0]
  const batchChoice=batches.find(b=>b.id===selectedBatch)??batches[0]
  const short=(code:string)=>code.length>20?code.slice(0,8)+'…'+code.slice(-8):code
  useEffect(()=>{
    let current=true
    Promise.all([
      request<Slot[]>(base+'packaging/schedule'),request<Batch[]>(base+'packaging'),
      request<Worker[]>(base+'staff'),request<Stock>(base+'warehouse')
    ]).then(([slots,batches,workers,stock])=>{
      if(current)setDesk({slots,batches,workers:workers.filter(w=>w.role==='warehouse'),stock})
    }).catch(()=>{if(current)say('Check outlet access and refresh.')})
    return ()=>{current=false}
  },[base,refresh])

  async function save(e:FormEvent<HTMLFormElement>,schedule:boolean){
    e.preventDefault()
    if(!desk||saving)return
    const data=Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>
    const {batch,worker,day,machine,start,end,order,destination_bin,reason}=data
    const fields=schedule?{batch,worker,day,machine,start_minute:minutes(start),end_minute:minutes(end),
      version:desk.slots.find(s=>s.batch===batch)?.version??0}:
      {order,destination_bin,source_bin:desk.stock.purchases.find(p=>p.id===order)?.bin}
    setSaving(true)
    try{
      const result=await request<{state:string}>(base+(schedule?'packaging/schedule':'warehouse/relocate'),{key:crypto.randomUUID(),reason,...fields})
      say('Saved · '+result.state)
      setDesk(undefined)
      reload(n=>n+1)
    }catch{say('Check availability, timing and capacity. Refresh before retrying.')}
    finally{setSaving(false)}
  }
  return <section>
    <div className="bar"><h2>Warehouse & packing</h2>
      <button disabled={saving} onClick={()=>{say('');setDesk(undefined);reload(n=>n+1)}}>Refresh schedule</button>
    </div>
    <p aria-live="polite">{notice}</p>
    {desk&&<fieldset disabled={saving}>
      <p>Machine and worker reservations · Sri Lanka time</p>
      {desk.slots.map(s=><p key={s.batch}>{s.day} · {clock(s.start_minute)}–{clock(s.end_minute)} · {s.machine} · {desk.workers.find(w=>w.account===s.worker)?.name||s.worker} · {desk.batches.find(b=>b.id===s.batch)?.code}</p>)}
      <form onSubmit={e=>save(e,true)}>
        <label>Reserved batch<select name="batch" value={batchChoice?.id??''} onChange={e=>selectBatch(e.target.value)} required>{batches.map(b=><option key={b.id} value={b.id}>{short(b.code)}</option>)}</select><small>{batchChoice?.code}</small></label>
        <label>Worker<select name="worker" required>{desk.workers.map(w=><option key={w.account} value={w.account}>{short(w.name)} · {w.account.slice(0,8)}</option>)}</select></label>
        <label>Machine<input name="machine" required/></label>
        <label>Work date<input name="day" type="date" required/></label>
        <label>Starts<input name="start" type="time" required/></label>
        <label>Ends<input name="end" type="time" required/></label>
        <label>Schedule reason<input name="reason" required maxLength={80}/></label>
        <button>Schedule batch</button>
      </form>
      <form onSubmit={e=>save(e,false)}>
        <label>Available lot<select name="order" value={lot?.id??''} onChange={e=>selectLot(e.target.value)} required>{lots.map(p=><option key={p.id} value={p.id}>{short(p.code)} · {short(p.bin)}</option>)}</select><small>{lot&&lot.code+' · '+lot.bin}</small></label>
        <label>Destination bin<select name="destination_bin" required>{desk.stock.bins.map(b=><option key={b.code} value={b.code}>{short(b.code)}</option>)}</select></label>
        <label>Move reason<input name="reason" required maxLength={80}/></label>
        <button>Move lot</button>
      </form>
    </fieldset>}
  </section>
}
