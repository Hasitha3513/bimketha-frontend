import assert from 'node:assert/strict'
import {test} from 'node:test'
import {JSDOM} from 'jsdom'
import React, {act} from 'react'
import {createRoot} from 'react-dom/client'
import {readFileSync} from 'node:fs'
import {transpileModule,JsxEmit,ModuleKind,ScriptTarget} from 'typescript'

test('Owner selections are editable drafts and preserve the payout switch', async () => {
  const dom = new JSDOM('<main></main>')
  Object.assign(globalThis, {window:dom.window,document:dom.window.document,location:dom.window.location,FormData:dom.window.FormData,IS_REACT_ACT_ENVIRONMENT:true})
  for (const [name,field,value] of [['Payout','maximum','25000'],['Settlement','franchise','weekly']]) {
    const code = readFileSync('src/features/identity/'+name+'Policy.tsx','utf8').replace("import './refundPolicy.css'",'')
    const component = {}
    const {outputText} = transpileModule(code,{compilerOptions:{jsx:JsxEmit.React,module:ModuleKind.CommonJS,target:ScriptTarget.ES2022}})
    Function('exports','require','React',outputText)(component,()=>React,React)
    const root = createRoot(document.querySelector('main'))
    const saved = []
    const panel = {pending:null,history:[],version:0,defaults:{enabled:false,maximum:'50000',franchise:'monthly'}}
    const render = owner => act(()=>root.render(React.createElement(component[name+'Policy'],{panel,owner,save:async body=>saved.push(body)})))
    await render(false)
    assert.equal(document.querySelector('form'),null)
    await render(true)
    await act(()=>document.querySelector('button').click())
    assert.equal(saved.length,0)
    const form = document.querySelector('form')
    assert.equal(form.elements[field].value,value)
    if(name==='Payout') assert.equal(form.elements.enabled.checked,false)
    else assert.equal(form.elements.escalate.value,'9999.99')
    form.elements[field].value = name==='Payout'?'30000':'daily'
    await act(()=>form.requestSubmit())
    assert.equal(saved[0].action,'propose')
    assert.equal(saved[0].rules[field],form.elements[field].value)
    await act(()=>root.unmount())
  }
  dom.window.close()
})
