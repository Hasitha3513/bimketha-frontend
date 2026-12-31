import {useState} from 'react'

const sizes=['Auto','58 mm','80 mm','A4','Letter'] as const
type Paper=typeof sizes[number]
const key='bimketha.pos.paper.v1'
function chosen():Paper{
  try{
    const paper=localStorage.getItem(key)
    return sizes.find(s=>s===paper)??'Auto'
  }catch{return 'Auto'}
}

export function PaperChoice(){
  const [paper,setPaper]=useState(chosen)
  const [saved,setSaved]=useState(true)
  return <details className="receipt-settings">
    <summary>Receipt paper · {paper}</summary>
    <label>Printer paper<select value={paper} onChange={e=>{
      const next=sizes.find(v=>v===e.target.value)??'Auto'
      setPaper(next)
      try{localStorage.setItem(key,next);setSaved(true)}catch{setSaved(false)}
    }}>{sizes.map(s=><option key={s}>{s}</option>)}</select></label>
    {!saved&&<p role="alert">Storage unavailable. This selection applies until reload.</p>}
    <p>Match the paper in the print dialog. Use 100% scale and turn off headers and footers. Check the paper copy before handing it over.</p>
  </details>
}

// The profile applies to the browser on this terminal. Keep unrelated tabs independent.
export function printTicket(copy:HTMLElement){
  const select=document.querySelector<HTMLSelectElement>('.receipt-settings select')
  const paper=sizes.find(s=>s===select?.value)??chosen()
  const root=document.body
  const path:HTMLElement[]=[]
  root.dataset.paper=paper
  copy.dataset.print='selected'
  for(let node=copy.parentElement;node;node=node.parentElement){
    node.classList.add('ticket-path')
    path.push(node)
  }
  try{
    window.print()
  }finally{
    for(const node of path)node.classList.remove('ticket-path')
    delete copy.dataset.print
    delete root.dataset.paper
  }
}
