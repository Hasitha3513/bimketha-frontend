// Run from an isolated tools directory with Lighthouse, chrome-launcher and puppeteer-core.
import {launch} from 'chrome-launcher'
import puppeteer from 'puppeteer-core'
import lighthouse from 'lighthouse'
import desktop from 'lighthouse/core/config/desktop-config.js'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [dir,dist,origin='http://localhost:4310',subset='01234567',runs='3',devices='mobile,desktop']=process.argv.slice(2)
const paths=['/','/category/tea/','/guide/tea/','/?guide=tea&photos=1','/product/ceylon-black-tea/','/category/cinnamon/','/si/','/ta/']
const selectors=['#shopHeading','#filters .active','.bgReader','.bgSamplePhoto','#productView .primary','#filters .active','#shopHeading','#shopHeading']
fs.mkdirSync(dir,{recursive:true})
const hash=data=>createHash('sha256').update(data).digest('hex')
for(const device of devices.split(','))for(const index of subset)for(let n=0;n<Number(runs);n++){
  const path=paths[index],url=origin+path
  const file=dir+'/'+device+index+'-'+n+'.json'
  if(fs.existsSync(file))continue
  const build=hash(fs.readFileSync(dist+path.split('?')[0]+'index.html'))
  assert.equal(hash(Buffer.from(await (await fetch(url)).arrayBuffer())),build)
  const chrome=await launch({chromePath:process.env.CHROME_PATH,chromeFlags:['--headless','--disable-dev-shm-usage','--no-sandbox','--disable-background-networking']})
  try{
    const browser=await puppeteer.connect({browserURL:'http://127.0.0.1:'+chrome.port,defaultViewport:null})
    const page=await browser.newPage()
    const {lhr:r,artifacts}=await lighthouse(url,{port:chrome.port,onlyCategories:['performance','accessibility','seo','best-practices'],logLevel:'error'},device==='desktop'?desktop:undefined,page)
    if(r.runtimeError)throw Error(r.runtimeError.message)
    const view=await page.evaluate(sel=>{
      const node=document.querySelector(sel)
      return {url:location.pathname+location.search,lang:document.documentElement.lang,theme:document.documentElement.dataset.shop,
        locale:navigator.language,zone:Intl.DateTimeFormat().resolvedOptions().timeZone,visible:!!node?.getClientRects().length,
        text:node?.textContent?.trim().slice(0,60),dialog:document.querySelector('#panel[open]')?.className,
        photos:document.querySelectorAll('.bgSamplePhoto img').length,
        items:document.querySelectorAll('#products .product').length}
    },selectors[index])
    const trace=artifacts.Trace?.traceEvents ?? artifacts.traces?.defaultPass?.traceEvents
    if (!trace) throw Error('Trace unavailable '+Object.keys(artifacts))
    const events=trace.filter(e=>/largestContentfulPaint::Candidate|LayoutShift/.test(e.name)).map(e=>e.args.data)
    const tasks=trace.filter(e=>e.name==='UpdateLayoutTree'||e.name==='Layout').reduce((v,e)=>v+(e.dur||0),0)/1000
    r.probe={view,build,path,device,n,events,tasks}
    console.log(device,path,n,view.lang,view.theme,view.visible,view.text,r.categories.performance.score,r.audits['largest-contentful-paint'].numericValue)
    assert.equal(view.lang,['en','en','en','en','en','en','si','ta'][index])
    assert.equal(view.theme,'day')
    assert(view.visible && view.items>0)
    if(index==='3')assert(view.photos===2 && view.url==='/guide/tea/?photos=1')
    else assert.equal(view.url,path)
    if(index==='1'||index==='5')assert.equal(view.text,index==='1'?'Tea':'Cinnamon')
    if(index==='2'||index==='3'||index==='4')assert(view.dialog)
    fs.writeFileSync(file,JSON.stringify(r))
    await browser.disconnect()
  }finally{await chrome.kill()}
}
