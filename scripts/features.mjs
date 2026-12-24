import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {Script} from 'node:vm'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

// Classic JS handlers share their original scope. Keep source grouped by business feature.
// Expand a fixed set of local includes at build time only. No source is evaluated in the client.
const base=fileURLToPath(new URL('../src/features/',import.meta.url))
const entries={
  shared:['catalog/catalog','seasons/season-calendar','recipes/recipe-book','explore/club-data','promotions/sales','storefront/site-model'],
  customer:['gifting/trio','home/reserve','gifting/gifting','promotions/flash','storefront/storefront','account/membership','seasons/season-art','explore/club','account/account','account/customer','storefront/app'],
  editor:['website-editor/studio']
}
export function feature(path){
  if(!/^[a-z-]+\/[a-z-]+\.js$/.test(path))throw Error('Invalid feature '+path)
  return readFileSync(resolve(base,path),'utf8').replace(/^\/\/ @feature ([\w/.-]+)$/gm,(_,name)=>feature(name))
}
export function prepare(){
  mkdirSync('public/runtime',{recursive:true})
  for(const [key,parts] of Object.entries(entries)){
    const source=parts.map(part=>feature(part+'.js')).join('\n;\n')
    new Script(source,{filename:key+'.js'})
    writeFileSync('public/runtime/'+key+'.js',source)
  }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))prepare()
