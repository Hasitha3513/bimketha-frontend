import {createRoot} from 'react-dom/client'
import {bootstrap} from './shared/runtime'

const root=createRoot(document.getElementById('root')!)
async function start(){
  const url=new URL(location.href)
  for(const key of ['layout','compare'])url.searchParams.delete(key)
  if(url.pathname==='/layouts.html')url.pathname='/'
  if(url.href!==location.href)history.replaceState(null,'',url)
  document.body.className='storefront'
  await bootstrap()
  const {default:Storefront}=await import('./store/Storefront')
  root.render(<Storefront/>)
}
start().catch(error=>{console.error(error);root.render(<p role="alert">Cannot load BIM KETHA. Enable browser storage and reload.</p>)})
