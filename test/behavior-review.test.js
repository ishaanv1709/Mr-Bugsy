import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,writeFile,mkdir,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {reviewCompletion} from '../src/action-evidence.js'

test('object labels preserve the difference between a completed write and a pending action',()=>{
 function report(message,operation='save',after=false){
  const hits=[]
  const steps=['toast.success('+JSON.stringify(message)+')','await db.'+operation+'()']
  reviewCompletion({path:'save.js',content:'async function submit(){'+(after?steps.reverse():steps).join(';')+'}'},x=>hits.push(x))
  return hits
 }
 for(const [message,op] of [['Booking saved','save'],['Your invoice was sent!','sendEmail'],['Profile saved successfully.','persist'],['Workspace created!','create'],['New file uploaded','upload'],['Weekly post published','publish']]){
  assert.equal(report(message,op).length,1,message)
  assert.equal(report(message,op,true).length,0,message)
 }
 for(const text of ['No changes saved','Booking not saved','Changes saved locally','Last saved','Nothing was saved','Could not be saved','Booking almost saved','Booking pending','If saved','Already saved','Only draft saved','Saving...'])assert.equal(report(text).length,0,text)
 assert.equal(report('Booking saved','logMetric').length,0)
})

import {applicationMap} from '../src/application-map.js'
import {functionPlans} from '../src/function-replay.js'
import {behaviorReview} from '../src/behavior-review.js'
import {messageReplay} from '../src/message-replay.js'
import {collectControls} from '../src/control-replay.js'
const file=(path,content)=>({path,content,size:content.length})
const fixtures=[
 file('views/order.html','<form action="/checkout"><input name="seats" type="number" min="1" max="0"></form>'),
 file('routes.py','@app.route("/checkout")\ndef persist():\n    order.save()'),
 file('orders.rb','class Order < ActiveRecord::Base\nend'),
 file('billing.php','<?php Route::post("/purchase", handler);'),
 file('Report.java','@GetMapping("/reports")'),
 file('queue.go','queue.add(item)'),
 file('checkout.tsx','import {total} from "./calc"; function App(){return <button>Checkout</button>}'),
 file('queue.js','export const state = "ready"'),
 file('calc.ts','export function calculatePrice(n:number){return n * 2}'),
 file('tests/demo.py','sendInvite(1)')]
test('bind only unambiguous cross-file imports and literal endpoints, distinguish proposed cases',()=>{
 const m=applicationMap(fixtures)
 assert.equal(m.linkCount,2)
 assert.equal(m.links[0].nearby,'routes.py:3')
 assert.equal(m.journeys.length,1)
 assert.equal(m.journeys[0].status,'proposed only')
 assert.equal(Object.keys(m.languages).length,8)
 assert.equal(applicationMap([...fixtures,file('second.py','@app.route("/checkout")')]).linkCount,1)
})
test('template replay never forwards executable markup, saved defaults or private form values',()=>{
 const c=collectControls([file('page.html','<input name="name" value="alice" oninput="send()"><input type="hidden"><input type="password"><input :type="value">')])
 assert.equal(c.rows.length,1)
 assert.doesNotMatch(JSON.stringify(c),/send|alice|password/)
})
test('typed native plans omit external dependence and do not execute on discovery',()=>{
 const plan=functionPlans([file('total.ts','export function toCents(n: number) {\n return Math.round(n*100)\n}'),file('x.py','def format_amount(n):\n    return n+1\n'),file('total.go','func formatSize(n int) int {\n return n\n}'),file('fmt.php','function formatBytes(int $n){\n return $n;\n}'),file('side.py','def format_name(value):\n    return open(value)\n')])
 assert.deepEqual(plan.counts,{js:1,go:1,py:1,php:1})
 assert.equal(plan.chosen.find(x=>x.lang==='js').inputs.some(([x])=>x===1.005),true)
})
test('translation comparison handles alternate catalog layouts, named variables and reordered positional fields',()=>{
 const rows=[]
 const result=messageReplay([file('lang/main.json','{"a":"Thanks {{name}}"}'),file('lang/main-fr.json','{"a":"Merci"}'),file('translations/en_US.json','{"b":"%s = %d"}'),file('translations/es.json','{"b":"%[2]d / %[1]s"}')],x=>rows.push(x))
 assert.equal(result.comparisons,3)
 assert.equal(result.divergent,1)
 assert.equal(rows.length,1)
})
test('unknown and failed checks never pass silently',async()=>{
 const state=await behaviorReview(fixtures,'rev',{revision:'rev',approved:true},()=>{},async()=>[])
 assert.equal(state.controls.status,'incomplete')
 await assert.rejects(behaviorReview(fixtures,'rev',{revision:'stale',approved:true},()=>{}),/changed/)
 await assert.rejects(behaviorReview(fixtures,'rev',{revision:'rev'},()=>{}),/approval/)
 assert((await behaviorReview([file('bugsy.behavior.json','{}')],'rev',null,()=>{})).memory.error)
})
test('all prompt texts are available from the registered MCP server with 26 tool bindings',async()=>{
 const client=new Client({name:'prompt-check',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
 try{
  await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('mcp.js')]}))
  const library=JSON.parse(await readFile('src/prompt-library.json','utf8'))
  const prompts=(await client.listPrompts()).prompts
  const available=(await client.listTools()).tools.map(t=>t.name).sort()
  assert.deepEqual(Object.keys(library.shortRequests).sort(),available)
  assert.equal(Object.keys(library.fullRequests).length,3)
  for(const [name,value] of [...Object.entries(library.fullRequests).map(([k,v])=>['full_'+k,v]),...Object.entries(library.shortRequests).map(([k,v])=>['ask_'+k,v.message])]){
   assert(prompts.some(p=>p.name===name))
   const p=await client.getPrompt({name,arguments:{}})
   assert.equal(p.messages[0].content.text,value)
   assert(!value.includes('\u2014'))
  }
 }finally{await client.close()}
})
test('latest nested project, explicit run, approved save, retest, disappeared case and wrong revision',async t=>{
 const base=await mkdtemp(join(tmpdir(),'bugsy-v1-'))
 t.after(()=>rm(base,{recursive:true,force:true}))
 const root=join(base,'Booking')
 for(const name of ['Other','Booking']){
  const dir=join(base,name)
  await mkdir(dir)
  await writeFile(join(dir,'package.json'),'{}')
  await writeFile(join(dir,'index.html'),'<input id="guests" type="number" min="1" max="6">')
 }
 const client=new Client({name:'project-check',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
 const args={source:base,source_type:'folder',workflow:'release',active_file:join(root,'index.html')}
 const call=(x,tool='review_saas_product')=>client.callTool({name:tool,arguments:{...args,...x}})
 const review=async x=>{const r=await call(x);assert(!r.isError,r.content[0].text.slice(0,180));return r.structuredContent}
 try{
  await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('mcp.js')]}))
  const first=await review({})
  assert.equal(first.project.project,'Booking')
  assert.equal(first.behavior.controls.ran,0)
  assert.equal(first.coverage.analyzed,2)
  const request=first.behavior.approval.merge
  const executed=await review(request)
  assert.equal(executed.behavior.controls.ran,1,JSON.stringify(executed.receipts))
  const {guards,functions}=executed.behavior.memory.candidate
  const guard=guards.find(x=>x.label==='zero')
  assert.equal(guard.valid,false)
  const proposed=await review({behavior_run:{...request.behavior_run,expectations:[{...guard,valid:true}]}})
  assert(proposed.findings.some(x=>x.kind==='proposed form expectation differs'&&x.certainty==='needs behavior check'))
  const save={save_expectations:{revision:first.revision,guards:[guard],functions},save_locally:true,label:'Approved'}
  const saved=await call(save,'record_release')
  assert(!saved.isError,saved.content[0].text.slice(0,130))
  assert.equal(saved.structuredContent.saved,1)
  assert((await call(save,'record_release')).isError)
  assert((await call(request)).isError)
  async function edit(html){
   await writeFile(join(root,'index.html'),html)
   const rev=await review({})
   return review({behavior_run:{revision:rev.revision,approved:true}})
  }
  const fail=await edit('<input id="guests" type="number" min="0" max="6">')
  assert.equal(fail.behavior.memory.changed,1)
  const fixed=await edit('<input id="guests" type="number" min="1" max="6">')
  assert.equal(fixed.behavior.memory.matched,1)
  assert.equal(fixed.behavior.memory.changed,0)
  const missing=await edit('<h1>New site</h1>')
  assert.equal(missing.verdict,'Incomplete')
  assert.equal(missing.behavior.memory.unverified,1)
 }finally{await client.close()}
})
