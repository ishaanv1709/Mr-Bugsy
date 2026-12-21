import test from 'node:test'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {createServer} from 'node:http'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {gateTools,freezeServer} from '../src/approval.js'
import {disposableProof} from '../src/ownership.js'
import {roleDecision,movie,distinguish,sampleQuestion,isolationEvidence,receipt} from '../src/rehearsal.js'
import {replayJourneys} from '../src/journey-replay.js'
import {runJourney} from '../browser.js'
import {reviewFolder,renderFounder} from '../src/founder.js'
import {surfaceChanges} from '../src/impact.js'

test('ownership baseline, independent customers and unknown observations',async()=>{
 const a=await disposableProof(),b=await disposableProof()
 assert.equal(a.before.aSeesB,'YES')
 assert.equal(a.before.bSeesA,'YES')
 assert.equal(a.scoped.aSeesB,'NO')
 assert.equal(a.scoped.bSeesA,'NO')
 assert.notEqual(a.before.rows[0].marker,b.before.rows[0].marker)
 assert.equal(isolationEvidence({aOwn:true,bOwn:false,aOther:false}).aSeesB,'UNKNOWN')
 assert.equal(isolationEvidence({aOwn:true,bOwn:true,aOther:null}).aSeesB,'UNKNOWN')
})
test('eight fault replays include double submit, missing receipt and independent operation',()=>{
 const rows=movie()
 assert.equal(rows.length,8)
 for(const r of rows){
  assert.equal(r.before.ok,false)
  assert.equal(r.recovered.ok,true)
  assert.deepEqual(r.before.trials.map(t=>t.effects),[2,2,2])
  assert.deepEqual(r.recovered.trials.map(t=>t.effects),[1,1,2])
  assert.notEqual(r.before.scenes[0].message,r.recovered.scenes[0].message)
 }
 assert.equal(receipt({visible:'completed',provider:'failed',effects:2}).silent,true)
 assert.equal(receipt({visible:'pending',provider:'pending',effects:0}).status,'unresolved')
})
test('candidate disagreement across three areas and no inference for missing decisions',()=>{
 for(const k of ['Security','Reliability','Product'])assert.equal(sampleQuestion(k).best.choices.length,2)
 const cases=[{id:'view',question:'Read?'},{id:'edit',question:'Edit?'}]
 const candidates=[{name:'one',results:{view:true,edit:false}},{name:'two',results:{view:true}}]
 assert.equal(distinguish({cases,candidates}).status,'incomplete examples')
 candidates[1].results.edit=true
 assert.equal(distinguish({cases,candidates,answers:{view:true}}).best.example.id,'edit')
 assert.deepEqual(distinguish({cases,candidates,answers:{edit:false}}).remaining,['one'])
 assert.equal(distinguish({cases,candidates,answers:{view:false}}).status,'no compatible candidate')
})
test('new obligations only for affected files, removed signals do not prove fixes',()=>{
 const files=[{path:'one.js',content:'const x=1'},{path:'two.js',content:'queue.add()'}]
 const a=surfaceChanges(files)
 const b=surfaceChanges([{...files[0],content:'inviteMember()'},files[1]],a.index)
 assert.deepEqual(b.changed,['one.js'])
 assert.equal(b.added[0].checks.length,3)
 assert.equal(surfaceChanges(files,b.index).removed[0].name,'invites')
})
test('approval is scoped, expiring, fail-closed and never taken from model input',async()=>{
 let called=0
 const api={charge:args=>{called++;return args.amount}}
 const stale=[]
 const g=gateTools(api,async r=>{stale.push(r);return stale[0]})
 assert.equal(await g.call('charge',{amount:1}),1)
 await assert.rejects(g.call('charge',{amount:1}))
 await assert.rejects(g.call('unknown',{}))
 const altered=gateTools(api,r=>({...r,args:{amount:9}}))
 await assert.rejects(altered.call('charge',{amount:1}))
 await assert.rejects(gateTools(api,()=>new Promise(()=>{}),{ttl:10}).call('charge',{}))
 let invoke
 const server={registerTool:(k,c,fn)=>{invoke=fn}}
 freezeServer(server)
 server.registerTool('charge',{},api.charge)
 await assert.rejects(invoke({approve:true},{}))
 assert.equal(await invoke({amount:3},{mcpReq:{elicitInput:async()=>({action:'accept',content:{approve:true}})}}),3)
 assert.equal(called,2)
 assert.equal(JSON.stringify(g.audit()).includes('amount'),false)
})
test('product claim, eligibility evidence, empty state and receipt proof reach the report',()=>{
 const files=[{path:'app/page.tsx',content:'export default ()=> <main>Team collaboration for agencies<a href="/invite">Invite</a></main>'},{path:'app/invite/page.tsx',content:'export default ()=> <EmptyState />'}]
 const r=reviewFolder(files,{audiences:['agencies','freelancers'],receipts:[{id:'e1',provider:'pending',visible:'completed',effects:2}]})
 assert.equal(r.native.obligations[0].emptyState,files[1].path)
 assert.ok(r.evidencePlan.activation.some(a=>a.task.includes('who may')))
 assert.ok(r.evidencePlan.observations[0].duplicate)
 assert.match(renderFounder(r),/Hold for review/)
 assert.match(renderFounder(r),/pending/)
})
test('two real browser journeys return only changed outcomes and a screenshot of the stop',async t=>{
 let changed=false
 const server=createServer((req,res)=>{
  res.setHeader('content-type','text/html')
  res.end('<button onclick="document.querySelector(&quot;h1&quot;).hidden=false">Create draft</button><h1 hidden>Draft ready</h1><p>'+(changed?'Invite paused':'Invite ready')+'</p>')
 })
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 t.after(()=>new Promise(ok=>server.close(ok)))
 const local=args=>runJourney(args,{urlValidator:async v=>new URL(v),allowHttpForTest:true})
 const spec={url:'http://127.0.0.1:'+server.address().port,authorized:true,capture_screenshot:true,audience:'writer',goal:'Create draft',steps:[{type:'click',selector:'button'},{type:'expect_text',text:'Draft ready'}],also:[{audience:'team',goal:'Invite member',steps:[{type:'click',selector:'button'},{type:'expect_text',text:'Invite ready'}]}]}
 const before=await replayJourneys(spec,local)
 assert.equal(before.data.snapshot[0].outcome,'reached')
 changed=true
 const after=await replayJourneys({...spec,previous_journeys:before.data.snapshot},local)
 assert.equal(after.data.changes.length,1)
 assert.equal(after.data.changes[0].obstacle.control.name,'Create draft')
 assert.equal(after.data.changes[0].obstacle.step,2)
 assert.equal(after.images.length,1)
 changed=false
 const recovered=await replayJourneys({...spec,previous_journeys:after.data.snapshot},local)
 assert.equal(recovered.data.changes[0].status,'recovered')
})
test('MCP exposes synthetic proof images, receipt mismatch, prior snapshot and replay',async()=>{
 const client=new Client({name:'lens',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
 try{
  await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('mcp.js')]}))
  const call=(name,args)=>client.callTool({name,arguments:args})
  const proof=await call('prove_fixture_improvement',{approved_local_fixture:true,ownership:true})
  assert.equal(proof.content.filter(c=>c.type==='image').length,2,proof.content[0].text.slice(0,150))
  const args={source_type:'folder',source:resolve('examples/demo-app'),rehearse:true,receipts:[{id:'delivery',visible:'completed',provider:'failed',effects:0}]}
  const r=await call('review_saas_product',args)
  assert.equal(r.structuredContent?.founder.evidencePlan.replay.length,8,r.content[0].text.slice(0,160))
  const next=await call('review_saas_product',{...args,previous_snapshot:r.structuredContent.founder.snapshot})
  assert.deepEqual(next.structuredContent?.founder.evidencePlan.changes.changed,[])
 }finally{await client.close()}
})

test('default-deny policies both meet existing role examples before the new question',()=>{
 const q=roleDecision({roles:['editor','owner'],resources:['document'],actions:['read','archive'],policies:[{name:'A',allow:['owner/document/read']},{name:'B',allow:['owner/document/read','editor/document/archive']}],approved:[{key:'owner/document/read',allowed:true}]})
 assert.equal(q.best.example.id,'editor/document/archive')
 assert.equal(q.best.choices.length,2)
})
