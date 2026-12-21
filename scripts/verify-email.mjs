import {chromium} from 'playwright'
import {browserExecutable} from '../browser.js'
import {replayExamples} from '../src/example-replay.js'
import assert from 'node:assert/strict'
const result=await replayExamples([{path:'form.ts',content:"function validateEmail(str:string){return str.includes('@')}"}])
const data=result.rows.map(row=>[row.args[0],row.expected])
assert.equal(data.length,6)
const browser=await chromium.launch({executablePath:browserExecutable(),timeout:45000})
try{
 const page=await browser.newPage({offline:true})
 const actual=await page.evaluate(items=>items.map(([value])=>{
  const field=document.createElement('input')
  field.type='email'
  field.value=value
  return [value,field.checkValidity()]
 }),data)
 assert.deepEqual(actual,data)
 console.log(browser.version(),actual)
}finally{await browser.close()}
