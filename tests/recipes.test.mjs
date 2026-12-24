import {feature} from '../scripts/features.mjs'
// Isolated CMS and customer book tests. No writes to the active site or preview database.
import {strict as assert} from 'node:assert'
import {runInNewContext} from 'node:vm'
const read=n=>feature(({'recipe-book':'recipes','season-calendar':'seasons','club-data':'explore'})[n]+'/'+n+'.js')
const {R,C}=runInNewContext(['recipe-book','season-calendar','club-data'].map(read).join(';\n')+';({R:RecipeBook,C:ClubData})',{structuredClone})
const content={club:structuredClone(C.defaults()),products:Array.from({length:12},(_,i)=>({price:500,name:['Product '+i,'','']})),campaigns:[],sections:[]}
const library=content.club.recipes
assert.equal(R.problem(library),'')
assert.equal(R.parts(library[0].pantry[0]).length,5)
assert.equal(R.parts(library[0].method[0]).length,3)
const saved=structuredClone(library)
const r=structuredClone(R.create())
library.push(r)
assert(R.problem(library))
r.name[1]='තේ පානය'
r.pantry[1]='වතුර\n තේ | කුරුඳු\n\n'
r.method[1]='වතුර රත් කරන්න.\nතේ එක් කරන්න.'
r.items=[0,2]
assert.equal(R.problem(library),'')
assert.equal(R.parts(r.pantry[1]).length,3)
assert.equal(R.text(r,'name',2),r.name[1])
r.name[2]='தேநீர்'
assert.equal(R.text(r,'name',2),r.name[2])
r.on=false
assert(R.preview(content,3).club.recipes[3].on)
assert.equal(r.on,false)
r.on=true
assert.deepEqual(library.slice(0,3),saved)
