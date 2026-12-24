import { read, save } from '../../shared/storage.ts'
import type {Content} from '../catalog/types.ts'

type Release={saved:number,revision:number,content:Content}
export const releases=()=>read<Release[]>('releases',[])
export const latest=()=>releases()[0] || {revision:0,saved:0,content:undefined}
export function publish(content:Content,revision:number){
  const history=releases()
  if((history[0]?.revision??0)!==revision) throw Error('Your draft is out of date. Reload and compare it with the latest version.')
  const next={saved:Date.now(),revision:revision+1,content}
  save('releases',[next,...history.slice(0,14)])
  return {revision:next.revision}
}
