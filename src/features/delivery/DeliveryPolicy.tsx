import {useState} from 'react'
import './deliveryPolicy.css'

type Zone={kind:string;name:string;code:string;enabled:boolean;location:string|null;capacity:number|null}
export type Tariff={code:string;first:string;extra:string;earliest:number;latest:number;cod:boolean;courier:string|null;slots:string[];province:string|null;district:string|null;city:string|null;postal:string|null}
type Terms={routes:Tariff[];free_from:string|null;max_kg:number;cod_limit:string;cod_fee:string;attempts:number;return_days:number;damage_hours:number;evidence:boolean;cancellations:boolean;notify:boolean;wording:Record<string,string>}
type Revision={id:string;version:number;author:string;approved_by:string|null;proposal:{terms:Terms;starts:string|null;reason:string}}
export type Panel={version:number;active:Revision|null;pending:Revision|null;history:Revision[]}
const defaults:Terms={routes:[],free_from:'10000',max_kg:30,cod_limit:'25000',cod_fee:'100',attempts:2,return_days:7,damage_hours:48,evidence:true,cancellations:true,notify:true,wording:{
  en:'Check the estimated delivery time and total before ordering. Contact us for a free return or replacement of incorrect or damaged goods.',
  si:'ඇණවුමට පෙර බෙදාහැරීමේ කාලය සහ මුළු මුදල බලන්න. වැරදි හෝ හානි වූ භාණ්ඩ නොමිලේ ආපසු යැවීමට හෝ මාරු කිරීමට අප අමතන්න.',
  ta:'ஆர்டர் செய்வதற்கு முன் விநியோக நேரத்தையும் மொத்தத் தொகையையும் சரிபார்க்கவும். தவறான அல்லது சேதமடைந்த பொருட்களை இலவசமாகத் திருப்பி அனுப்ப அல்லது மாற்ற எங்களைத் தொடர்பு கொள்ளவும்.'
}}
const examples=[
  ['Local',250,75,1,2],['Same district',300,100,1,2],['Same province',350,100,2,3],
  ['Other province',450,150,2,4],['Remote',550,200,3,5]
] as const
function RouteFields({zone,couriers,value}:{zone:Zone;couriers:Zone[];value?:Tariff}){
  const [enabled,set]=useState(!!value)
  const [example,choose]=useState('')
  const template=examples[Number(example)]
  const k=zone.code+'.'
  return <section>
    <label><input name={k+'allow'} type="checkbox" checked={enabled} onChange={e=>set(e.target.checked)}/>Include {zone.name} · {zone.code}</label>
    <small>{zone.location} · {zone.capacity} active orders</small>
    <fieldset disabled={!enabled} hidden={!enabled}>
      <label>Rate example<select value={example} onChange={e=>choose(e.target.value)}>
        <option value="">Saved or local rates</option>
        {examples.map(([name],i)=><option key={name} value={i}>{name}</option>)}
      </select></label>
      <div className="d06grid" key={example}>
        <label>First kg LKR<input required type="number" min="0" step=".01" name={k+'first'} defaultValue={example?template[1]:value?.first??250}/></label>
        <label>Extra started kg LKR<input required type="number" min="0" step=".01" name={k+'extra'} defaultValue={example?template[2]:value?.extra??75}/></label>
        <label>Earliest working day<input required type="number" min="1" max="90" name={k+'earliest'} defaultValue={example?template[3]:value?.earliest??1}/></label>
        <label>Latest working day<input required type="number" min="1" max="90" name={k+'latest'} defaultValue={example?template[4]:value?.latest??2}/></label>
      </div>
      <div className="d06grid">
        <label>Courier<select name={k+'courier'} defaultValue={value?.courier??''}><option value="">Any enabled courier</option>{couriers.map(c=><option key={c.code} value={c.code}>{c.name}</option>)}</select></label>
        <label>Time slots, comma separated<input name={k+'slots'} defaultValue={value?.slots.join(', ')} placeholder="Morning, Afternoon"/></label>
        <label><input name={k+'cod'} type="checkbox" defaultChecked={value?.cod}/>Allow COD</label>
      </div>
      <p>Optional address filters. The address must contain the zone locality and every field you enter.</p>
      <div className="d06grid">{(['province','district','city','postal'] as const).map(field=>
        <label key={field}>{field==='postal'?'Postal code':field}<input name={k+field} maxLength={80} pattern={field==='postal'?'[0-9]{5}':undefined} defaultValue={value?.[field]??''}/></label>)}</div>
    </fieldset>
  </section>
}
function Snapshot({row}:{row:Revision}){
  const t=row.proposal.terms
  return <article>
    <b>v{row.version} · {row.proposal.reason}</b>
    <p>{row.proposal.starts?new Date(row.proposal.starts).toLocaleString():'On approval'} · Author {row.author} · Reviewer {row.approved_by??'pending'}</p>
    <p>Free shipping {t.free_from===null?'off':'from LKR '+t.free_from} · {t.max_kg} kg max · COD up to LKR {t.cod_limit} + fee LKR {t.cod_fee} included in cap</p>
    <p>{t.attempts} attempts · Returns {t.return_days} days · Damage reporting {t.damage_hours} hours · Evidence {t.evidence?'required':'optional'} · Cancellations {t.cancellations?'on':'off'} · Inbox {t.notify?'on':'off'}</p>
    {!t.routes.length&&<strong>All home delivery paused</strong>}
    {t.routes.map(r=><p key={r.code}><b>{r.code}</b> · First kg {r.first} + {r.extra} per extra kg · {r.earliest}–{r.latest} working days · {r.cod?'COD':'Prepaid'} · {r.courier||'Any courier'} · {[r.province,r.district,r.city,r.postal,...r.slots].filter(Boolean).join(' · ')}</p>)}
    {Object.entries(t.wording).map(([locale,text])=><p key={locale}>{locale} · {text}</p>)}
  </article>
}
export function DeliveryPolicy({panel,options,actor,owner,busy,save}:{panel:Panel;options:Zone[];actor:string;owner:boolean;busy:boolean;save:(path:string,body:object)=>Promise<void>}){
  const [source,load]=useState<Revision|null>()
  const [reason,edit]=useState('')
  const {pending,active,history}=panel
  const start=source===undefined?pending??active:source
  const t=start?.proposal.terms??defaults
  const zones=options.filter(z=>z.kind==='zone'&&z.enabled)
  const couriers=options.filter(z=>z.kind==='courier'&&z.enabled)
  return <details className="d06" id="delivery-policy" open={location.hash==='#delivery-policy'}>
    <summary>Delivery &amp; return policy · {active?'v'+active.version:'Standard rates'}{pending?' · Awaiting review':''}</summary>
    <p>Changes apply to new quotes after independent approval. Existing orders retain their terms. Create zones and couriers in Delivery settings first.</p>
    {active&&<details><summary>Current policy</summary><Snapshot row={active}/></details>}
    <fieldset disabled={busy}>
      <label>Policy reason<input required maxLength={80} value={reason} onChange={e=>edit(e.target.value)}/></label>
      {pending&&<section><h2>Awaiting independent review</h2><Snapshot row={pending}/>
        {pending.author===actor?<p>Another Business Owner or Super Admin must approve.</p>:<button disabled={!reason.trim()} onClick={()=>save('policy',{action:'approve',revision:pending.id,reason})}>Approve delivery revision {pending.version}</button>}</section>}
      {owner&&<form key={start?.id??'defaults'} onSubmit={e=>{
        e.preventDefault()
        const f=new FormData(e.currentTarget)
        const text=(key:string)=>String(f.get(key)??'').trim()
        const routes=zones.filter(z=>f.has(z.code+'.allow')).map(z=>{
          const val=(field:string)=>text(z.code+'.'+field)
          return {code:z.code,first:val('first'),extra:val('extra'),earliest:Number(val('earliest')),latest:Number(val('latest')),cod:!!val('cod'),courier:val('courier')||null,
            slots:val('slots').split(',').map(v=>v.trim()).filter(Boolean),province:val('province')||null,district:val('district')||null,city:val('city')||null,postal:val('postal')||null}
        })
        if(!routes.length&&!window.confirm('Pause all home delivery after approval?'))return
        void save('policy',{action:'propose',version:panel.version,reason,starts:text('starts')?new Date(text('starts')).toISOString():null,
          terms:{routes,free_from:text('free')||null,max_kg:Number(text('max')),cod_limit:text('limit'),cod_fee:text('fee'),attempts:Number(text('attempts')),return_days:Number(text('days')),damage_hours:Number(text('hours')),evidence:f.has('evidence'),cancellations:f.has('cancellations'),notify:f.has('notify'),wording:{en:text('en'),si:text('si'),ta:text('ta')}}})
      }}>
        <h2>Delivery charges &amp; service</h2>
        <div className="d06grid">
          <label>Free from LKR (blank disables)<input type="number" name="free" min="0" step=".01" defaultValue={t.free_from??''}/></label>
          <label>Maximum kg<input required type="number" name="max" min="1" max="1000" defaultValue={t.max_kg}/></label>
          <label>COD total limit LKR<input required type="number" name="limit" min="0" step=".01" defaultValue={t.cod_limit}/></label>
          <label>COD fee LKR<input required type="number" name="fee" min="0" step=".01" defaultValue={t.cod_fee}/></label>
          <label>Delivery attempts<input required type="number" name="attempts" min="1" max="10" defaultValue={t.attempts}/></label>
        </div>
        <p>Only included zones accept new orders. These prices replace the basic flat rate.</p>
        {zones.map(z=><RouteFields key={z.code} zone={z} couriers={couriers} value={t.routes.find(r=>r.code===z.code)}/>)}
        <h2>Returns &amp; customer messages</h2>
        <div className="d06grid">
          <label>Return days<input name="days" required type="number" min="1" max="365" defaultValue={t.return_days}/></label>
          <label>Damage reporting hours<input name="hours" required type="number" min="1" max="8760" defaultValue={t.damage_hours}/></label>
          <label><input type="checkbox" name="evidence" defaultChecked={t.evidence}/>Require evidence reference</label>
          <label><input type="checkbox" name="cancellations" defaultChecked={t.cancellations}/>Allow cancellation before dispatch</label>
          <label><input type="checkbox" name="notify" defaultChecked={t.notify}/>Send inbox updates</label>
        </div>
        {(['en','si','ta'] as const).map(lang=><label key={lang}>Customer terms · {lang}<textarea required maxLength={500} name={lang} defaultValue={t.wording[lang]}/></label>)}
        <label>Effective from (local time, blank for approval time)<input type="datetime-local" name="starts"/></label>
        <button disabled={!reason.trim()}>{pending?'Replace delivery proposal':'Propose delivery policy'}</button>
        <button type="button" onClick={()=>load(null)}>Load defaults</button>
        <button type="button" onClick={()=>load(active)}>Load current</button>
      </form>}
      <details><summary>Approved revisions and scheduled changes</summary>{history.map(r=><section key={r.id}><Snapshot row={r}/>{owner&&<button onClick={()=>load(r)}>Load v{r.version} for review</button>}</section>)}</details>
    </fieldset>
  </details>
}
