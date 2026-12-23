import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {mkdtempSync,mkdirSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createServer} from 'node:http'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {fixture,cases} from '../examples/readiness-outcomes.mjs'
import {reviewProduct} from '../src/product.js'
import {reviewFde} from '../src/fde.js'
import {operationalReview,productOutcomes} from '../src/operational-review.js'
import {reliabilityTraces,productTraces} from '../src/outcome-rules.js'
import {spawnSync} from 'node:child_process'
import {releaseReview,regressionSuite} from '../src/release-review.js'
import {inspectPublicExperience} from '../src/experience.js'
import {runJourney} from '../browser.js'

const views=[
 ['cta-conflict','<button class="primary">Buy now</button><a class="primary" href="/free">Try free</a>','<button class="primary">Buy now</button><a href="/free">Try free</a>'],
 ['flow-progress','<p>Step 2</p>','<p>Step 2 of 4</p>'],
 ['plan-table','<h2>Starter</h2><h2>Pro</h2>','<h2>Starter</h2><h2>Pro</h2><table><tr><th>Starter</th><th>Pro</th></tr><tr><td>1</td><td>3</td></tr></table>'],
 ['premature-link','<a href="/editor">Editor coming soon</a>','<a href="/wait">Join waitlist</a>'],
 ['technical-copy','<div>TypeError: null is not an object</div>','<p>Upload failed. Retry the upload.</p>'],
 ['nearby-proof','<button>Subscribe</button>','<p>Trusted by 50 customers</p><button>Subscribe</button>'],
 ['skip-link','<nav>Home</nav><main>App</main>','<a href="#content">Skip to content</a><nav>Home</nav><main id="content">App</main>'],
 ['main-landmark','<nav>Docs</nav>','<nav>Docs</nav><main>Article</main>'],
 ['delete-path','<h1>Account settings</h1>','<h1>Account settings</h1><button>Delete account</button>'],
 ['confirm-action','<button>Delete project</button>','<button aria-haspopup="dialog">Delete project</button>'],
 ['undo-action','<button>Delete project</button>','<button>Delete project</button><button>Undo</button>'],
 ['long-form','<form>'+'<input>'.repeat(7)+'</form>','<form>'+'<input>'.repeat(7)+'<button>Save draft</button></form>'],
 ['field-error','<input aria-invalid="true"><p>Try again</p>','<input aria-invalid="true" aria-describedby="help"><p id="help">Try again</p>'],
 ['zone-label','<input type="datetime-local">','<p>Time zone: UTC</p><input type="datetime-local">'],
 ['bulk','<table>'+'<tr><td>x</td></tr>'.repeat(20)+'</table>','<button>Select all</button><table>'+'<tr><td>x</td></tr>'.repeat(20)+'</table>'],
 ['filter-recovery','<p>No results</p>','<p>No results</p><button>Reset filters</button>'],
 ['dead-fragment','<a href="#install">Install</a>','<a href="#install">Install</a><div id="install">Help</div>']
]
for(const [key,bad,good] of views)test('UI comparison '+key,()=>{
  const run=html=>reviewProduct({files:[{path:'index.html',content:html}]})
  assert.ok(run(bad).checks.some(x=>x.id===key))
  assert.ok(!run(good).checks.some(x=>x.id===key))
  assert.ok(run(bad).debt.every(x=>x.impact&&x.effort&&x.acceptance))
})
function evaluate(doc){
 const files=[{path:'bugsy-evidence.json',content:JSON.stringify(doc)}]
 return Object.fromEntries([...operationalReview(files).checks,...productOutcomes(files)].map(c=>[c.id,c]))
}
const bad=evaluate(fixture(true)),good=evaluate(fixture())
const absent=evaluate({...fixture(),observations:{}})
const invalid=evaluate({...fixture(),observations:Object.fromEntries(Object.keys(cases).map(k=>[k,{passed:true}]))})
for(const [key] of [...productTraces,...reliabilityTraces])test('outcome comparison '+key,()=>{
 assert.equal(bad[key].status,'receipt mismatch')
 assert.equal(good[key].status,'consistent receipt')
 assert.ok(bad[key].detail&&bad[key].acceptance)
 for(const sample of [absent,invalid]){
  assert.equal(sample[key].status,'not verified')
  assert.ok(sample[key].required.length>0)
 }
})
test('missing data, wrong build, and incomplete windows are not success',()=>{
 const d=fixture()
 d.observations.timeoutBudget.maxAttempts=null
 d.observations.version.expected='old'
 d.observations.breaker.observedUntil=90
 d.observations.deletion.elapsedHours=5
 d.observations.support.replyKind='automated'
 d.observations.schedule.zone='Not/AZone'
 const result=evaluate(d)
 for(const id of ['version','breaker','deletion','support','schedule'])assert.equal(result[id].status,'not verified')
 assert.equal(result.timeoutBudget.status,'receipt mismatch')
})
test('a real async race and a job retry produce mismatches until the worker is fixed',async()=>{
 async function collect(fixed){
   let remaining=1
   async function reserve(){
     const available=remaining
     await new Promise(resolve=>setImmediate(resolve))
     if((fixed?remaining:available)<1)return 0
     remaining=available-1
     return 1
   }
   const acceptedQuantities=(await Promise.all([reserve(),reserve()])).filter(Boolean)
   const effects=[], attempts=[]
   async function deliver(id){
     attempts.push(id)
     if(fixed&&effects.includes(id))return
     effects.push(id)
     if(attempts.length===1)throw Error('Worker lost acknowledgement')
   }
   await deliver('letter').catch(()=>deliver('letter'))
   return evaluate({...fixture(),observations:{
     capacity:{available:1,concurrentRequests:2,acceptedQuantities,remaining},
     jobReplay:{attempts,effects}
   }})
 }
 const before=await collect(false),after=await collect(true)
 for(const id of ['capacity','jobReplay']){
   assert.equal(before[id].status,'receipt mismatch')
   assert.equal(after[id].status,'consistent receipt')
 }
})
test('10,000 deterministic operation comparisons against independent oracles',()=>{
 const lookup=new Map(reliabilityTraces.map(row=>[row[0],row]))
 for(let i=0;i<2500;i++){
   const q=i+1,late=i%2===1,a='event'+i
   const entries=[
    ['capacity',{available:q*2,concurrentRequests:2,acceptedQuantities:[q,q+Number(late)],remaining:0}],
    ['refund',{capturedCents:3*q,refundsCents:[q],balanceCents:2*q+Number(late),ledgerDeltas:[3*q,-q]}],
    ['webhookReplay',{attempts:[a,'b',a],effects:late?[a,a,'b']:['b',a]}],
    ['timeoutBudget',{deadlineMs:3*q,dependencyBudgetMs:3*q,timeoutMs:q,maxAttempts:2,backoffsMs:[q+Number(late)]}]
   ]
   for(const [id,x] of entries){
    const [,schema,,,compare]=lookup.get(id)
    assert.equal(compare(schema.parse(x))===true,!late)
   }
 }
})
test('delivery evidence stays separate from execution',()=>{
 const run=content=>reviewFde({files:[{path:'src/service.ts',content}]}).operations.sourceSignals
 const missing=run('fetch("http://localhost:8000"); queue.add(job); stripe.checkout(); const throttle=true')
 for(const id of ['circuit-breaker','job-heartbeat','ledger','payment-reconciliation','rate-response'])assert.equal(missing.find(x=>x.id===id).status,'not verified')
 assert.equal(missing.find(x=>x.id==='fixed-local-dependency').status,'needs review')
 const signaled=run('queue.add(job);heartbeat();stripe.checkout();reconcile();ledger();throttle();standardHeaders:true;redis.get();singleflight();deploy();canary();BUILD_ID;ALTER TABLE lock_timeout;fetch(url);circuitBreaker();retry();maxRetries:2')
 assert.equal(signaled.length,10)
 assert.ok(signaled.every(x=>x.status==='implementation signal'))
})
test('MCP handles full mixed evidence, no evidence and corrected evidence with a new revision',async()=>{
 const source=mkdtempSync(join(tmpdir(),'bugsy-outcomes-'))
 const args={source_type:'folder',source}
 writeFileSync(join(source,'index.html'),views[0][1])
 const save=doc=>writeFileSync(join(source,'bugsy-evidence.json'),JSON.stringify(doc))
 const client=new Client({name:'readiness',version:'1'})
 await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('mcp.js')]}))
 try{
  const call=async(name,workflow)=>{const r=await client.callTool({name,arguments:{...args,workflow}});assert.ok(!r.isError,r.content[0].text.slice(0,160));return r.structuredContent}
  const open=await call('review_saas_product','release')
  assert.ok(open.results.review_fde.operations.checks.every(c=>c.status==='not verified'))
  save(fixture(true))
  const first=await call('review_saas_product','release')
  assert.equal(first.observationCount,Object.keys(cases).length)
  assert.equal(first.results.review_fde.operations.ranked.length,reliabilityTraces.length)
  assert.ok(first.results.review_fde.operations.ranked[0].impact)
  assert.equal(first.results.review_product_engineering.recorded.length,productTraces.length)
  assert.equal(first.results.review_product_engineering.firstPriority.rank,110)
  assert.ok(first.results.decide_release.verify.includes('Deliver a usable export'))
  assert.equal((await call('review_fde')).operations.ranked.length,reliabilityTraces.length)
  assert.equal((await call('review_product_engineering')).recorded.filter(x=>x.status==='receipt mismatch').length,productTraces.length)
  save(fixture())
  writeFileSync(join(source,'index.html'),views[0][2])
  const second=await call('review_saas_product','release')
  assert.notEqual(first.revision,second.revision)
  assert.equal(second.observationCount,0)
  assert.equal(second.results.review_fde.operations.ranked.length,0)
  assert.equal(second.verdict,'Verification required')
 }finally{await client.close()}
})
test('generated retest rejects missing, reduced, and newly broken observations',async()=>{
 const source=mkdtempSync(join(tmpdir(),'bugsy-regression-'))
 const save=observations=>writeFileSync(join(source,'bugsy-evidence.json'),JSON.stringify({...fixture(),observations}))
 const valid=fixture().observations
 const invalid=fixture(true).observations
 save({storage:[valid.storage,invalid.storage]})
 const suite=await regressionSuite({source_type:'folder',source})
 assert.deepEqual(suite.required,[['storage',2]])
 const rerun=()=>spawnSync(process.execPath,['--input-type=module','-'],{cwd:source,input:suite.script,encoding:'utf8',windowsHide:true,timeout:20000})
 assert.match(rerun().stderr,/mismatched evidence for storage/)
 save({})
 assert.match(rerun().stderr,/Missing, reduced/)
 save({storage:valid.storage})
 assert.match(rerun().stderr,/Missing, reduced/)
 save({storage:[valid.storage,valid.storage],refund:invalid.refund})
 assert.match(rerun().stderr,/New recorded mismatch/)
 save({storage:[valid.storage,valid.storage]})
 const final=rerun()
 assert.equal(final.status,0,final.stderr)
})
test('stable identifiers distinguish substitution from reordering',async()=>{
 const source=mkdtempSync(join(tmpdir(),'bugsy-keyed-'))
 const save=ids=>writeFileSync(join(source,'bugsy-evidence.json'),JSON.stringify({...fixture(),observations:{
  refund:ids.map(caseId=>({...fixture().observations.refund,caseId}))
 }}))
 save(['a','b'])
 const {script}=await regressionSuite({source_type:'folder',source})
 const run=()=>spawnSync(process.execPath,['--input-type=module','-'],{cwd:source,input:script,encoding:'utf8',windowsHide:true,timeout:20000})
 save(['b','a'])
 assert.equal(run().status,0)
 save(['a','c'])
 assert.match(run().stderr,/Observation inventory changed/)
 save(['a','a'])
 assert.match(run().stderr,/Missing, reduced/)
})
test('SQLite catalog and measured statement counts change after indexing and batching',async t=>{
 if(Number(process.versions.node.split('.')[0])<23)return t.skip('SQLite requires a current Node runtime')
 const {DatabaseSync}=await import('node:sqlite')
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec("create table items(code integer, city text); with recursive n(x) as (values(1) union all select x+1 from n where x<1000) insert into items select x, 'town' from n")
 for(const fixed of [false,true]){
  if(fixed)db.exec('create index by_code on items(code)')
  const indexes=db.prepare('pragma index_list(items)').all().map(i=>db.prepare('select name from pragma_index_info(?)').all(i.name).map(c=>c.name))
  const plan=db.prepare('explain query plan select city from items where code=1').get().detail
  const pageSizes=[10,50],distinctParentIds=[],childQueries=[]
  for(const n of pageSizes){
   const ids=db.prepare('select code from items limit ?').all(n).map(r=>r.code)
   distinctParentIds.push(new Set(ids).size)
   let calls=0
   const find=(sql,...args)=>{calls++;return db.prepare(sql).all(...args)}
   const rows=fixed?find('select city from items where code<=?',n):ids.flatMap(id=>find('select city from items where code=?',id))
   assert.equal(rows.length,n)
   childQueries.push(calls)
  }
  const results=evaluate({...fixture(),observations:{
   queryFanout:{pageSizes,childQueries,distinctParentIds,statementId:'city'},
   indexPlan:{...db.prepare('select count(*) as rows, count(distinct code) as distinctValues from items').get(),minimumDistinct:500,lookupFields:['code'],indexColumns:indexes,plan:plan.includes('INDEX')?'index':'scan'}
  }})
  for(const id of ['indexPlan','queryFanout'])assert.equal(results[id].status,fixed?'consistent receipt':'receipt mismatch')
 }
})
test('a dropped sample never turns an incomplete batch into a pass',()=>{
 const d=fixture()
 const item=d.observations.queries
 for(const records of [[],[item,{}],Array(201).fill(item)]){
  d.observations.queries=records
  assert.equal(evaluate(d).queries.status,'not verified')
 }
 d.observations.queries=[item,fixture(true).observations.queries,{}]
 const row=evaluate(d).queries
 assert.ok(row.evidence.endsWith('queries/1'))
 assert.deepEqual(row.counts,{supplied:3,matched:1,mismatched:1,omitted:0})
 assert.equal(row.status,'receipt mismatch')
})
test('translation gaps surface before and after',async()=>{
 const source=mkdtempSync(join(tmpdir(),'bugsy-locale-'))
 mkdirSync(join(source,'locales'))
 writeFileSync(join(source,'locales/en.json'),'{"buy":"Buy now"}')
 const target=join(source,'locales/fr.json')
 writeFileSync(target,'{}')
 assert.ok((await releaseReview({source})).findings.some(f=>f.kind==='missing translation entries'))
 writeFileSync(target,'{"buy":"Acheter"}')
 assert.equal((await releaseReview({source})).findings.length,0)
})
test('unfinished actions cannot verify a fix and memory variation cannot hide growth',()=>{
 const doc=fixture()
 doc.observations.draftResume.totalFields=doc.observations.draftResume.entered.length+1
 doc.observations.cancelRemoval.events=['request','prompt']
 doc.observations.undoRemoval.elapsedMs=6000
 doc.observations.memory.retainedMiB=[12,15,13,17,20]
 const results=evaluate(doc)
 for(const id of ['draftResume','cancelRemoval','undoRemoval'])assert.equal(results[id].status,'not verified')
 assert.equal(results.memory.status,'receipt mismatch')
})
test('browser distinguishes a distant error from an inline one',async t=>{
 let gap=350
 const server=createServer((req,res)=>{
  res.setHeader('Content-Type','text/html')
  res.end('<html lang="en"><title>Sign up</title><label>City <input aria-invalid="true" aria-errormessage="error"></label><p id="error" style="margin-top:'+gap+'px">Enter city</p></html>')
 })
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 t.after(()=>server.close())
 const url='http://127.0.0.1:'+server.address().port
 const run=async()=> (await inspectPublicExperience({url,max_pages:1},{allowHttpForTest:true,urlValidator:async s=>new URL(s)})).findings.some(x=>x.id==='distant-error')
 assert.ok(await run())
 gap=4
 assert.ok(!await run())
})
test('real browser detects an unreachable control, missing focus return and corrected modal behavior',async t=>{
 let phase=0
 const server=createServer((req,res)=>{
  res.setHeader('Content-Type','text/html')
  res.end('<html lang="en"><head><title>Sample</title></head><body><nav>Home</nav><button id="launch" '+(phase===0?'tabindex="-1"':'')+' onclick="panel.showModal()">Show help</button><button id="another">Other</button><dialog id="panel" '+(phase===1?'onclose="another.focus()"':'')+'><button id="close" onclick="panel.close()">Done</button></dialog></body></html>')
 })
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 t.after(()=>server.close())
 const url='http://127.0.0.1:'+server.address().port
 const options={allowHttpForTest:true,urlValidator:async s=>new URL(s)}
 const steps=[{type:'tab'},{type:'expect_focus',selector:'#launch'},{type:'click',selector:'#launch'},{type:'expect_focus',selector:'#close'},{type:'escape'},{type:'expect_hidden',selector:'#panel'},{type:'expect_focus',selector:'#launch'}]
 const run=()=>runJourney({url,steps,authorized:true},options)
 assert.equal((await run()).failedAt,2)
 phase=1
 assert.equal((await run()).failedAt,7)
 phase=2
 assert.equal((await run()).passed,true)
 const view=await inspectPublicExperience({url,max_pages:1},options)
 for(const key of ['skip-link','main-landmark'])assert.ok(view.findings.some(x=>x.id===key))
})
