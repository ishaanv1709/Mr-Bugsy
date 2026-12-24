import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,writeFile,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {reviewPromises} from '../src/promise-evidence.js'
import {reviewPlanner} from '../src/review-plan.js'
import {customerRelease,websiteRelease} from '../src/customer-release.js'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
const rows=(content,more=[])=>{
 const found=[]
 reviewPromises([{path:'page.tsx',content},...more],x=>found.push(x))
 return found
}
const ui=cond=>'function Page({events}){const ready='+cond+';return <main>{ready&&<span>First sale recorded</span>}</main>}'
test('gate must reference the broad event predicate',()=>{
 assert.equal(rows(ui('events.length>0')).length,1)
 for(const cond of ['sales.length>0','events.some(e=>e.type==="sale")','events.filter(isSale).length>0','true','receipt.completed'])assert.equal(rows(ui(cond)).length,0)
})
test('follow named imports, aliases, re-exports and route parameters. Reject ambiguous and filtered routes',()=>{
 const page='import {useFeed as stream} from "./shared"; function Page(){const ready=stream();return <div>{ready?"First order received":""}</div>}'
 const files=[
  {path:'shared/index.ts',content:'export {useFeed} from "./feed"'},
  {path:'shared/feed.ts',content:'export function useFeed(){return fetch(`/stores/${store}/activity`)}'},
  {path:'router.ts',content:'import {handler} from "./service.js"; server.get("/stores/:id/activity",handler)'},
  {path:'service.ts',content:'export function handler(){const rows=db.query("SELECT 1 FROM events WHERE store_id = ? LIMIT 1");return rows.length>0}'}]
 assert.equal(rows(page,files)[0].evidence.at(-1),'service.ts:1')
 assert.equal(rows(page,files.concat({...files[2],path:'second.ts'})).length,0)
 files[3].content=files[3].content.replace(' LIMIT',' AND event_type = ? LIMIT')
 assert.equal(rows(page,files).length,0)
})
const trial='<button onClick={go}>Start your free trial</button>'
test('button action must lead to plans and not activate a trial',()=>{
 const page=body=>'function Page(){function go(){'+body+'} return '+trial+'}'
 assert.equal(rows(page('router.push("/pricing")')).length,1)
 for(const body of ['startTrial();router.push("/pricing")','router.push("/home")','subscribe()'])assert.equal(rows(page(body)).length,0)
 assert.equal(rows('function Ad(){return <h1>Start your free trial</h1>}').length,0)
})
test('parent callback advances a step to a distinct confirmation',()=>{
 const form={path:'About.tsx',content:'export function About({onReady}){return <form onSubmit={onReady}><button>Start free trial</button></form>}'}
 const parent='import {About} from "./About";function Page(){const go=()=>setStage(4);function show(){switch(stage){case 1:return <About onReady={go}/>;case 4:return <Pricing onConfirm={subscribe}/>}}}'
 assert.equal(rows(parent,[form]).length,1)
 assert.equal(rows(parent.replace('setStage(4)','setStage(2)'),[form]).length,0)
 assert.equal(rows(parent.replace('onConfirm','onScroll'),[form]).length,0)
})
test('native controls, decorative children and keyboard alternatives',()=>{
 const btn='<button><svg aria-hidden="true"/></button>'
 assert.equal(rows(btn).length,1)
 for(const prop of ['aria-label="Close"','{...attrs}','title="Close"','aria-labelledby="name"'])assert.equal(rows(btn.replace('<button>','<button '+prop+'>')).length,0)
 assert.equal(rows(btn.replace('/></button>','/>Close</button>')).length,0)
 assert.equal(rows('<div role="button" onClick={go}>Next</div>').length,1)
 assert.equal(rows('<div role="button" onClick={go} onKeyDown={key}>Next</div>').length,0)
})
const web={source:'https://example.com/',source_type:'website',workflow:'release'}
const pages=async()=>[{url:web.source,status:200,html:'<h1>Plans</h1><a href="/plans">Start free trial</a><a href="/old">Help</a>'},{url:web.source+'old',status:410,html:''}]
test('public links tied to actual recorded HTTP statuses. No local retest or retry',async()=>{
 const plan=reviewPlanner()
 const first=plan(web,await websiteRelease(web,pages))
 assert.deepEqual(first.findings.map(x=>x.kind),['trial action leads to plan selection','public link returned an error'])
 assert.equal(first.plan.calls.length,0)
 assert(first.plan.suggestions.some(x=>x.tool==='inspect_public_experience'))
 const next=plan(web,await websiteRelease(web,pages))
 assert.equal(next.plan.changes.unchanged.length,2)
 assert.equal(next.plan.suggestions.length,0)
 const render={...web,render_public:true}
 const failed=plan(render,await websiteRelease(render,pages,async()=>{throw Error()}))
 assert.equal(failed.verdict,'Incomplete')
 assert.equal(failed.routes.inspect_public_experience,'incomplete')
 assert.equal(failed.plan.calls.length,0)
 await assert.rejects(websiteRelease(web,async()=>[]))
})
test('new, unchanged with moved lines, gone, recurring, and different scope',async t=>{
 const source=await mkdtemp(join(tmpdir(),'review-flow-'))
 t.after(()=>rm(source,{recursive:true,force:true}))
 const args={source,source_type:'folder',workflow:'release'},plan=reviewPlanner()
 const run=async body=>{await writeFile(join(source,'page.tsx'),body);return customerRelease(args,plan)}
 const bad=ui('events.length>0'),good=ui('sales.length>0')
 const first=await run(bad)
 assert.equal(first.plan.calls.length,1)
 assert.equal((await run('\n\n'+bad)).plan.changes.unchanged.length,1)
 assert.equal((await run(bad)).plan.calls.length,0)
 const after=await run(good)
 assert.deepEqual(after.plan.changes.noLongerObserved,first.review_baseline.ids)
 assert.equal((await run(bad)).plan.changes.returned.length,1)
 const resumed=await customerRelease({...args,review_baseline:first.review_baseline},reviewPlanner())
 assert.equal(resumed.plan.calls.length,0)
 await assert.rejects(customerRelease({...args,description:'different',review_baseline:first.review_baseline},plan),/scope/)
 await writeFile(join(source,'page.tsx'),' '.repeat(1100000))
 await writeFile(join(source,'index.html'),'<p>Other</p>')
 const partial=await customerRelease(args,plan)
 assert.equal(partial.plan.changes.noLongerObserved.length,0)
 assert.equal(partial.plan.changes.unverified.length,1)
})
test('real stdio server routes all tools, ends repeated review, scoped retest and fix',async t=>{
 const source=await mkdtemp(join(tmpdir(),'customer-mcp-'))
 t.after(()=>rm(source,{recursive:true,force:true}))
 const input={source,workflow:'release',source_type:'folder'}
 const c=new Client({name:'plan-test',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
 await c.connect(new StdioClientTransport({command:process.execPath,args:['mcp.js']}))
 t.after(()=>c.close())
 const call=async (name,args)=>{const r=await c.callTool({name,arguments:args});assert(!r.isError,r.content[0].text.slice(0,100));return r.structuredContent}
 const run=()=>call('review_saas_product',input)
 await writeFile(join(source,'app.tsx'),ui('events.length>0'))
 const first=await run()
 assert.deepEqual(Object.keys(first.routes).sort(),(await c.listTools()).tools.map(t=>t.name).sort())
 assert.equal(first.receipts.length,4)
 const [next]=first.plan.calls
 assert.equal((await call(next.tool,next.arguments)).revision,first.revision)
 assert.equal((await run()).plan.calls.length,0)
 await writeFile(join(source,'app.tsx'),ui('orders.length>0'))
 assert.equal((await run()).plan.changes.noLongerObserved.length,1)
})
test('real MCP calls only supplied models. Duplicate reviews stop, a changed policy alone requests one call',async t=>{
 const source=await mkdtemp(join(tmpdir(),'models-mcp-'))
 t.after(()=>rm(source,{recursive:true,force:true}))
 const c=new Client({name:'model-route',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
 await c.connect(new StdioClientTransport({command:process.execPath,args:['mcp.js']}))
 t.after(()=>c.close())
 const data={recoveryPolicy:{default:{checkpoint:true,deduplicate:false,waitForReceipt:true,retry:true,rejectStale:true}},alternatives:{rules:[{id:'base',unit:10},{id:'candidate',unit:10,round:'round'}]}}
 async function next(){
  await writeFile(join(source,'bugsy-evidence.json'),JSON.stringify(data))
  const r=await c.callTool({name:'review_saas_product',arguments:{workflow:'release',source_type:'folder',source}})
  assert(!r.isError,r.content[0].text.slice(0,100))
  for(const step of r.structuredContent.plan.calls){
   assert.equal(r.structuredContent.routes[step.tool],'call next')
   const response=await c.callTool({name:step.tool,arguments:step.arguments})
   assert(!response.isError,response.content[0].text.slice(0,100))
   if(step.tool==='simulate_recovery')assert.equal(response.structuredContent.results.length,8)
   if(step.tool==='prepare_repair')assert(response.structuredContent.alternatives.question)
  }
  return r.structuredContent.plan
 }
 assert.deepEqual((await next()).calls.map(x=>x.tool),['simulate_recovery','prepare_repair'])
 assert.equal((await next()).calls.length,0)
 data.recoveryPolicy.default.deduplicate=true
 assert.deepEqual((await next()).calls.map(x=>x.tool),['simulate_recovery'])
 data.recoveryPolicy.url='https://example.com'
 data.alternatives.rules[0].unit=0
 const bad=await next()
 assert.equal(bad.calls.length,0)
 assert.equal(bad.skippedModels.length,2)
})
