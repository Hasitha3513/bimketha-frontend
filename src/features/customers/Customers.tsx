import { customers } from '../account/profiles.ts'
import { orders } from '../orders/fulfillment.ts'
import { read, save } from '../../shared/storage'
import {Empty,Grid,useSearch} from '../admin/ui'
export function Customers(){
  const {input,matches}=useSearch('Search by name, email or phone')
  const rows=customers().filter(u=>matches([u.ref,u.name,u.phone,u.email].join(' ')))
  return <>
    <div className="tools">{input}<a href="/admin.html?studio=features&feature=access">Sign-in settings</a></div>
    <Grid head={['Customer','Contact','Joined','2FA simulation','Orders']}>{rows.map(u=>
      <tr key={u.ref}><td>{u.name}<small>{u.ref}</small></td><td>{u.email}<small>{u.phone}</small></td><td>{new Date(u.joined).toLocaleDateString('en-GB')}</td><td>{u.factor?'On':'Off'}</td><td>{orders(u).length}</td></tr>)}</Grid>
    {!rows.length&&<Empty text="Local customers appear after their first sign-in."/>}
  </>
}
export function Applications(){
  const status=read<Record<string,string>>('applications',{})
  const rows=customers().flatMap(u=>((u.data.applications?.value||[]) as {role:number;city:number}[]).map((app,i)=>({u,app,key:u.ref+i})))
  return rows.length?<Grid head={['Customer','Role','City','Decision']}>{rows.map(({u,app,key})=>
    <tr key={key}><td>{u.name}<small>{u.email}</small></td><td>{['Marketing agent','Franchise','Wholesale'][app.role]}</td>
      <td>{['Colombo','Kandy','Galle'][app.city]}</td><td><select aria-label={'Decision for '+u.name} value={status[key]||'Pending'} onChange={e=>save('applications',{...status,[key]:e.target.value})}>
        {['Pending','Approved','Rejected'].map(v=><option key={v}>{v}</option>)}</select></td></tr>)}</Grid>:<Empty text="Applications submitted through the shop will appear here."/>
}
