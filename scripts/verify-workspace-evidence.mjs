import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { directory, flow, checkRecord } from '../src/features/records/directory.ts'
import { scenario } from '../tests/workspace-fixtures.mjs'

// Supplemental release check. Use a disposable Chromium context against a local preview.
// The policy service supplies expected UI text. Independent arithmetic lives in outcomes.test.mjs.
assert.equal(new Set(directory.map(s=>s.id)).size,310)
const port=Number(process.env.REVIEW_PORT||4310)
assert(Number.isInteger(port)&&port>=1&&port<=65535,'Invalid local preview port')
const b=await chromium.launch()
const p=await b.newPage({baseURL:'http://localhost:'+port,timezoneId:'Asia/Colombo'})
p.setDefaultTimeout(6500)
try{
  for(const s of directory){
    const steps=flow(s), values=scenario(s).map(String), expected=checkRecord(s,values).summary
    await p.goto('/admin.html#records?module='+s.id)
    const section=p.locator('.records > section')
    await section.locator('small').first().filter({hasText:s.id}).waitFor()
    const operator=p.locator('[aria-label="Demo operator"]')
    await operator.selectOption('Manager')
    await section.getByRole('button',{name:'Add entry',exact:true}).click()
    const form=section.locator('form').filter({hasText:'New entry'}).first()
    const invalid=await form.evaluate((f,values)=>{
      values.forEach((v,i)=>{const input=f.elements.namedItem(String(i)); input.value=v})
      const bad=[...f.querySelectorAll(':invalid')].map(x=>x.name)
      if(!bad.length)f.requestSubmit()
      return bad
    },values)
    assert.equal(invalid.length,0,invalid.join(','))
    const row=section.locator('tbody tr').filter({hasText:'Review evidence'}).first()
    await row.getByText('Review evidence',{exact:true}).click()
    await row.getByText('No posting from this entry').waitFor()
    for(const [i,step] of steps.entries()){
      if(!i)continue
      if(steps[i-1]==='In review')await operator.selectOption('Reviewer')
      const last=i===steps.length-1
      if(last)await row.locator('td:last-child .actions input').fill('Sample '+s.proof)
      await row.getByRole('button',{name:last?s.task:'Move to '+step,exact:true}).click()
    }
    const entry=await p.evaluate(key=>JSON.parse(localStorage.getItem('bimketha.web.1.operations'))['register.'+key][0],s.key)
    assert.equal(entry.status,steps.at(-1))
    assert.equal(entry.proof,'Sample '+s.proof)
    assert.equal(entry.assessment.summary,expected)
    assert.equal(entry.history.at(-1).status,entry.status)
    assert.equal(entry.posting,undefined)
    assert.equal(entry.assessment.allowed,true)
    console.log(s.id,'PASS',entry.status,entry.assessment.summary)
  }
}finally{await b.close()}
