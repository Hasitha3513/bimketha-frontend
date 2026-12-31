import {useEffect,useRef,useState} from 'react'
import {request} from '../../shared/api'

type Source={id:string;label:string;fields:Record<string,string>;version:string}

export function RestrictedLookup({path,kind,previous,onSelect}:{
  path:string;kind:string;previous?:string;onSelect:(s:Source|null|undefined)=>void
}){
  const [reference,setReference]=useState(previous||'')
  const [notice,show]=useState(previous?'Check the reference again before saving.':'')
  const sequence=useRef(0)
  useEffect(()=>()=>{sequence.current++},[])
  async function find(){
    const id=++sequence.current
    onSelect(null)
    show('Checking…')
    try{
      const [source]=await request<Source[]>(path,{reference:reference.trim()})
      if(sequence.current!==id)return
      if(source)onSelect(source)
      show(source?'Current evidence · '+source.label:'No current evidence. Check the reference and access.')
    }catch{
      if(sequence.current===id)show('Lookup unavailable. Check access and try again.')
    }
  }
  return <section className="periodReview">
    <p>Check one exact reference. A match cannot authorize contact, access or payment.</p>
    <label>{kind}<input name="referenceCheck" autoComplete="off" maxLength={64} value={reference}
      onChange={e=>{sequence.current++;setReference(e.target.value);show('');onSelect(null)}}/></label>
    <button type="button" disabled={!reference.trim()} onClick={find}>Check reference</button>
    <button type="button" onClick={()=>{sequence.current++;setReference('');show('');onSelect(undefined)}}>Use manual evidence</button>
    {notice&&<p aria-live="polite">{notice}</p>}
  </section>
}

export const registration=['Evidence ID','Issuer','Edition','Effective','Expires']
export function Registration({previous}:{previous?:Record<string,string>}){
  const [active,setActive]=useState(!!previous?.['Evidence ID'])
  return <fieldset className="periodReview">
    <legend>Evidence register</legend>
    <label><input type="checkbox" checked={active} onChange={e=>setActive(e.target.checked)}/> Register a checked copy for reuse</label>
    {active&&<>
      <p>Confirm the original with its issuer. Use a stable uppercase reference, starting at edition 1. The next approved edition replaces the previous one. Archiving an approved edition withdraws it permanently.</p>
      {registration.map(k=><label key={k}>{k}<input required name={'register-'+k} defaultValue={previous?.[k]??(k==='Edition'?'1':'')}
        type={k==='Effective'||k==='Expires'?'date':k==='Edition'?'number':'text'} min={k==='Edition'?1:undefined}
        maxLength={k==='Evidence ID'?48:80} pattern={k==='Evidence ID'?'[A-Z][A-Z0-9_\\-]{2,47}':undefined}/></label>)}
    </>}
  </fieldset>
}
