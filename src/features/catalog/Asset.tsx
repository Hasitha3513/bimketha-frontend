import {useState} from 'react'
import {apiUrl,request} from '../../shared/api'

export function imagePath(path:string,outlet:string,preview=false){
  const id=path.match(/^\/media\/upload-([0-9a-f]{32})\.webp$/)?.[1]
  if(!id)return /^\/media\/[\w/-]+\.(webp|avif|jpe?g|png)$/.test(path)?path:''
  const base=encodeURIComponent(outlet)
  return apiUrl(preview?'outlets/'+base+'/catalog/assets/'+id:'assets/'+base+'/'+id).href
}

export function Upload({outlet,reason,onSave,working}:{working?:(v:boolean)=>void;outlet:string;reason:string;onSave:(path:string)=>void}){
  const [state,set]=useState('')
  return <label>Upload image · PNG, JPEG or WebP (1 MB)
    <input type="file" accept="image/jpeg,image/webp,image/png" disabled={!reason.trim()||state==='Uploading…'}
      onChange={async e=>{
        const input=e.currentTarget,file=input.files?.[0]
        if(!file)return
        input.value=''
        if(file.size>1050000){set('Image too large');return}
        working?.(true);set('Uploading…')
        try{
          const image=await new Promise<string>((resolve,reject)=>{
            const reader=new FileReader()
            reader.onload=()=>resolve(String(reader.result).split(',')[1])
            reader.onerror=reject
            reader.readAsDataURL(file)
          })
          const result=await request<{path:string}>('outlets/'+encodeURIComponent(outlet)+'/catalog/assets',{image,reason})
          onSave(result.path);set('Uploaded · '+result.path)
        }catch{set('Cannot upload this image. Check format and access.')}finally{working?.(false)}
      }}/><small aria-live="polite">{state}</small>
  </label>
}
