import {feature} from '../scripts/features.mjs'
// Run with npm test. Synthetic dates do not change the site clock.
import {strict as assert} from 'node:assert'
import {runInNewContext} from 'node:vm'
const src=n=>feature((n.startsWith('season-')?'seasons':'explore')+'/'+n+'.js')
const parts=['season-calendar','club-data','season-art'].map(src).join(';\n')
const {cal,D,art}=runInNewContext(parts+';({cal:SeasonCalendar,D:ClubData,art:SeasonArt})')
const rows=cal.defaults()
const theme=(date,rules=rows)=>cal.resolve(rules,date)?.type||'classic'
const auto=(iso)=>theme(cal.today(Date.parse(iso)))
assert.equal(auto('2026-12-14T18:29:59.999Z'),'classic')
assert.equal(auto('2026-12-14T18:30:00Z'),'festive')
assert.equal(auto('2026-12-24T00:00:00Z'),'festive')
assert.equal(auto('2026-12-31T18:29:59.999Z'),'festive')
assert.equal(auto('2026-12-31T18:30:00Z'),'classic')
assert.equal(cal.untilMidnight(Date.parse('2026-12-14T18:29:59.999Z')),1)
assert.equal(cal.untilMidnight(Date.parse('2026-12-14T18:30:00Z')),86400000)
for(const [date,want] of Object.entries({
 '2026-05-01':'lantern','2026-05-02':'lantern','2026-11-08':'light',
 '2027-01-01':'classic','2027-02-14':'rose','2027-02-15':'classic','2027-04-13':'newyear',
 '2027-05-01':'classic','2027-05-18':'classic','2027-05-19':'lantern','2027-05-20':'lantern',
 '2027-05-21':'classic','2027-06-30':'rain','2027-10-28':'light','2027-10-29':'classic',
 '2027-11-08':'classic','2028-05-19':'classic','2028-10-28':'classic','2032-12-24':'festive'
}))assert.equal(theme(date),want,date)
const wrap={type:'midnight',start:'12-29',end:'01-03',year:'2026'}
assert.equal(theme('2026-12-31',[...rows,wrap]),'midnight')
assert.equal(theme('2027-01-03',[wrap]),'midnight')
assert.equal(theme('2027-01-04',[wrap]),'classic')
assert.equal(theme('2028-01-03',[wrap]),'classic')
assert.equal(theme('2028-01-03',[{...wrap,year:''}]),'midnight')
assert.equal(theme('2026-12-24',[{...rows[3],type:'rain'},rows[3]]),'rain')
assert.equal(theme('2026-12-24',[]),'classic')
assert.equal(cal.valid({...wrap,start:'02-30'}),false)
assert.equal(cal.valid({...wrap,start:'02-29'}),false)
assert(cal.valid({...wrap,start:'02-29',year:'2028'}))
assert(!cal.valid({...wrap,year:'',type:'light'}))
assert(!cal.valid({...wrap,type:'constructor'}))
const old=D.merge({theme:'rose',calendar:[rows[3]],previewMotion:false})
assert.equal(old.theme,'auto')
assert.equal(old.previewMotion,false)
assert.equal(theme('2027-05-19',old.calendar),'lantern')
assert.equal(D.merge({...old,calendar:[]}).calendar.length,0)
for (const row of rows)assert.equal(theme(cal.example(row,'2026-12-24')),row.type)
for(const k of Object.keys(D.themes)){
 const out=art.markup(k)
 if(k==='classic'){assert.equal(out,'');continue}
 assert.equal((out.match(/data-scene=/g)||[]).length,1)
 assert(out.includes('data-scene="'+k+'"'))
 assert.equal((out.match(/<svg /g)||[]).length,(out.match(/<\/svg>/g)||[]).length)
 assert(!/undefined|NaN|Infinity/.test(out))
 const ids=new Set(Array.from(out.matchAll(/id="([^"]+)"/g),m=>m[1]))
 for(const [,id] of out.matchAll(/url\(#([^)]+)\)/g))assert(ids.has(id))
 for(const [type,signature] of Object.entries({lantern:'bkFringe',light:'bkFlame',festive:'_glass',newyear:'bkRays',rose:'_blush'})){
  assert.equal(out.includes(signature),type===k,k)
 }
}
console.log('PASS · Colombo midnight, annual and dated ranges, overlaps, leap days, old settings, previews and isolated scene art')

// Run the storefront's own clock and DOM updates across two local midnights.
// The device clock is deliberately a day behind its server.
function shop(preview=false){
 let clock=Date.parse('2027-05-17T18:29:59Z'),layer='',next=null,quiet=false
 const hooks={},eyebrow=['Garden'],eye={},style={setProperty(){},removeProperty(){}}
 const body={dataset:{},style}
 const host={querySelectorAll:()=>layer?[{remove(){layer=''}}]:[],insertAdjacentHTML:(_,s)=>{assert.equal(layer,'');layer=s}}
 const on=(name,fn)=>hooks[name]=fn
 const context={
  SeasonCalendar:cal,SeasonArt:art,ClubData:D,
  Date:class extends Date {static now(){return clock}},
  SiteModel:{live:{serverTime:clock+86400000},base:()=>({eyebrow})},
  site:{club:{calendar:rows,seasons:true,previewMotion:true,motion:1,mobile:true},motion:true,eyebrow},
  params:new URLSearchParams('seasonDate=2027-10-28'),isPreview:preview,lang:0,paused:false,
  get:(k,d)=>k==='season'?'rose':d,Member:{active:()=>false},
  window:{addEventListener:on},navigator:{},top:{},
  document:{body,querySelector:k=>k.startsWith('.rtitle')?eye:layer,addEventListener:on},
  $:key=>key==='landing'?host:null,matchMedia:()=>({matches:quiet,addEventListener:on}),
  clearTimeout(){next=null},setTimeout(fn,ms){next={fn,ms};return next}
 }
 const club=runInNewContext(src('club')+';Club',context)
 club.decorate();club.init()
 return {
  check(type){
   assert.equal(body.dataset.season,type)
   assert.equal(eye.textContent,art.copy[type]?.[0]||'Garden')
   assert.equal(layer.includes('data-scene="'+type+'"'),!quiet&&type!=='classic')
   if(quiet||type==='classic')assert.equal(layer,'')
  },
  tick(){clock+=next.ms;next.fn()},
  motion(reduced){quiet=reduced;hooks.change()},
  sleep(ms){clock+=ms;hooks.visibilitychange()},
  delay:()=>next?.ms
 }
}
const shopper=shop()
shopper.check('classic')
assert.equal(shopper.delay(),1025)
shopper.tick()
shopper.check('lantern')
shopper.motion(true);shopper.check('lantern')
shopper.motion(false);shopper.check('lantern')
shopper.tick();shopper.check('lantern')
shopper.tick();shopper.check('classic')
shopper.sleep(11*86400000);shopper.check('rain')
const editor=shop(true)
editor.check('light')
assert.equal(editor.delay(),undefined)
console.log('PASS · real storefront timer, motion preferences, tab wake, store clock, editor-only date preview and automatic cleanup')
