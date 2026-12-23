import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {gateTools,authorityReport} from '../src/approval.js'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {reviewProduct} from '../src/product.js'
import {operationalReview} from '../src/operational-review.js'
import {releaseReview} from '../src/release-review.js'

const product=(html,extra={})=>reviewProduct({files:[{path:'index.html',content:html}],...extra})
const check=(p,id)=>p.checks.find(c=>c.id===id)?.status
test('distinguishes missing audiences, mentions, actual routes and response failures',()=>{
  const description='Invoicing for freelancers and agencies'
  const html='<h1>Invoicing for agencies and studios</h1><a href="#">For agencies</a>'
  const p=product(html,{description})
  assert.deepEqual(p.audiencePaths.map(a=>a.audience),['freelancers','agencies','studios'])
  assert.equal(p.audiencePaths[1].homepageNamed,true)
  assert.equal(p.audiencePaths[1].status,'path not found')
  assert.equal(p.summary.unservedAudiences,3)
  assert.ok(p.firstPriority.title.includes('freelancers'))
  const linked=html+'<a href="/studios">For studios</a>'
  const q=product('',{pages:[{url:'https://demo.test/',status:200,html:linked},{url:'https://demo.test/studios',status:404,html:'Page not found'}]})
  assert.equal(q.audiencePaths[1].status,'broken path')
  assert.ok(q.firstPriority.title.includes('studios'))
  const r=product('',{files:[{path:'app/page.tsx',content:linked},{path:'app/studios/page.tsx',content:'Hello'}]})
  assert.equal(r.audiencePaths[1].destination,'source route')
  assert.equal(product('<p>Try for free</p><script>For agencies</script>').audiencePaths.length,0)
})
test('checks states independently and detects a missing action on the empty screen',()=>{
  const files=['index.html','app/loading.tsx','app/not-found.tsx','app/error.tsx','app/empty.tsx'].map(path=>({path,content:'<div>Sample</div>'}))
  const p=product('',{files})
  for(const k of ['loading','404','500'])assert.equal(check(p,'state-'+k),'signal found')
  assert.equal(check(p,'state-empty'),'needs next action')
  files[4].content='<div>No projects</div><button>Create project</button>'
  assert.equal(check(product('',{files}),'state-empty'),'signal found')
  assert.equal(check(product('Hello'),'state-500'),'not verified')
})
test('help and exits are independent and a broken route outranks a missing cue',()=>{
  const html='<a href="/help">Help</a><a href="/account">Cancel plan</a>'
  const p=product('',{pages:[{url:'https://demo.test/',status:200,html},{url:'https://demo.test/help',status:404}]})
  assert.equal(check(p,'help'),'broken destination')
  assert.equal(p.firstPriority.title,'Get help')
  assert.equal(check(p,'cancel'),'signal found')
  assert.equal(check(p,'export'),'not verified')
  assert.equal(check(p,'portability'),'not verified')
  const q=product(html+'<a href="/download">Export CSV</a>')
  assert.equal(check(q,'export'),'signal found')
  assert.equal(check(q,'portability'),'signal found')
})
for(const [id,bad,good] of [
  ['error-guidance','<p role="alert">Something went wrong.</p>','<p role="alert">Upload failed. Choose a smaller file.</p>'],
  ['billing-interval','<p>$24</p>','<p>$24 per month</p>'],
  ['trust-order','<button>Subscribe</button><p>Privacy</p>','<p>Privacy</p><button>Subscribe</button>'],
  ['next-step','<h1>Order placed</h1>','<h1>Order placed</h1><p>Check your email</p>'],
  ['limit-outcome','<p>14-day trial</p>','<p>14-day trial. Then your account becomes read-only.</p>']
])test(id+' differentiates a gap from corrected copy',()=>{
  assert.equal(check(product(bad),id),'needs review')
  assert.equal(check(product(good),id),'signal found')
  assert.equal(check(product(''),id),'not verified')
})
const stamp=(secs=0)=>new Date(Date.now()+secs*1000).toISOString()
function drill(){
  const start=stamp(-100),end=stamp(-50)
  return {version:1,build:'candidate',recordedAt:stamp(-1),observations:{
    retry:{attemptsMs:[0,100,300],maxAttempts:3,initialDelayMs:100,factor:2,maxDelayMs:500},
    alert:{event:'test',deliveredEvent:'test',raisedAt:start,receivedAt:end,targetSeconds:60},
    restore:{backup:'a',restoreSource:'a',manifest:'digest1',restoredManifest:'digest1',started:start,completed:end,targetSeconds:65,records:23,restored:23},
    rollback:{previous:'v1',failed:'candidate',active:'v1',dataMatches:true,smokePassed:true},
    staging:{environment:'staging',status:200,expectedBuild:'candidate',observedBuild:'candidate'},
    domain:{expectedHost:'sample.test',servedHost:'sample.test',protocol:'https',trustedConnection:true,validUntil:stamp(120)},
    uptime:{samples:1000,successful:998,minimumPercent:99,p95Ms:200,targetMs:300},
    cache:{previousRevision:1,committedRevision:2,displayedRevision:2,change:'owner changed',committedAt:start,refreshedAt:end},
    edits:{base:5,secondBase:5,firstSaved:true,secondResult:'conflict',retainedFirst:true,retainedSecond:false},
    incident:{rotation:'primary',assigned:'engineer1',acknowledgedBy:'engineer1',escalation:'backup'}
  }}
}
const source=data=>[{path:'bugsy-evidence.json',content:JSON.stringify(data)}]
const outcome=(d,id)=>operationalReview(source(d),[]).checks.find(c=>c.id===id).status
for(const [id,patch] of [
  ['retry',{attemptsMs:[0,100,275]}],['retry',{maxAttempts:2}],
  ['alert',{deliveredEvent:'other'}],['alert',{receivedAt:null}],
  ['restore',{restoredManifest:'digest2'}],['restore',{targetSeconds:30}],
  ['rollback',{active:'candidate'}],['rollback',{smokePassed:false}],
  ['staging',{observedBuild:'old'}],['domain',{servedHost:'other.test'}],['domain',{validUntil:stamp(-10)}],
  ['uptime',{p95Ms:800}],['uptime',{successful:600}],
  ['cache',{displayedRevision:1}],['edits',{secondResult:'saved',retainedFirst:false}],['incident',{assigned:null}]
])test(id+' reports a difference in '+Object.keys(patch)[0]+' and refuses incomplete evidence',()=>{
  const d=drill()
  assert.equal(outcome(d,id),'consistent receipt')
  Object.assign(d.observations[id],patch)
  assert.equal(outcome(d,id),'receipt mismatch')
  d.observations[id]={}
  assert.equal(outcome(d,id),'not verified')
})
test('stale, future, missing and malformed evidence never verifies anything',()=>{
  for(const f of [[],source({...drill(),recordedAt:stamp(-31*86400)}),source({...drill(),recordedAt:stamp(120)}),[{path:'bugsy-evidence.json',content:'{'}]])
    assert.ok(operationalReview(f,[]).checks.every(c=>c.status==='not verified'))
})
test('links actual named assertions separately from disabled or unrelated tests',()=>{
  const files=[{path:'tests/orders.test.ts',content:"test.skip('cancel order',()=>expect(1).toBe(2));\ntest('save draft',()=>{expect(save()).toBe(true)})\ntest('buy seats',()=>{})"}]
  const r=operationalReview(files,['save draft','cancel order','buy seats'])
  assert.deepEqual(r.regressions.map(c=>c.refs),[['tests/orders.test.ts:2'],[],[]])
})
const declarations=[{tool:'publish',actions:['create','send'],resource:'draft',scope:'workspace',maxRecords:2}]
test('trusted approvals include an isolated copy of declared authority',async()=>{
  const registry={publish:async()=>1}
  const gate=gateTools(registry,request=>{
    assert.equal(request.authority.maxRecords,2)
    assert.match(request.authority.summary,/create, send .*draft .*workspace .*2 records/)
    return request
  },{declarations})
  gate.authority[0].maxRecords=100
  assert.equal(await gate.call('publish',{}),1)
  assert.throws(()=>gateTools(registry,r=>r,{declarations:[]}))
  assert.throws(()=>gateTools(registry,r=>r,{declarations:[...declarations,...declarations]}))
  const altered=gateTools(registry,r=>{r.authority.maxRecords=100;return r},{declarations})
  await assert.rejects(altered.call('publish',{}))
  assert.equal(authorityReport([{path:'bugsy-tools.json',content:'{}'}]).status,'invalid declaration')
})
test('real stdio client gets priority, recorded failure, updated revision and retest',async()=>{
  const root=mkdtempSync(join(tmpdir(),'bugsy-recheck-'))
  const data=drill()
  data.observations.restore.restored=20
  const write=()=>writeFileSync(join(root,'bugsy-evidence.json'),JSON.stringify(data))
  write()
  writeFileSync(join(root,'index.html'),'<h1>Projects for agencies</h1>')
  writeFileSync(join(root,'bugsy-tools.json'),JSON.stringify(declarations))
  const client=new Client({name:'fixture',version:'1'})
  await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('mcp.js')]}))
  try{
    const call=async(name,workflow)=>{const r=await client.callTool({name,arguments:{source:root,source_type:'folder',workflow}});assert.ok(!r.isError,r.content[0].text.slice(0,160));return r.structuredContent}
    const p=await call('review_product_engineering')
    assert.match(p.firstPriority.title,/agencies/)
    const f=await call('review_fde')
    assert.equal(f.operations.checks.find(c=>c.id==='restore').status,'receipt mismatch')
    const before=await call('review_saas_product','release')
    assert.equal(before.results.review_fde.toolAuthority.tools[0].scope,'workspace')
    assert.match(before.results.review_product_engineering.firstPriority.title,/agencies/)
    assert.ok(before.results.decide_release.verify.includes('Check the restore drill'))
    assert.ok(!JSON.stringify(before).includes('engineer1'))
    data.observations.restore.restored=23
    write()
    const after=await call('review_saas_product','release')
    assert.notEqual(before.revision,after.revision)
    assert.equal(after.results.review_fde.operations.checks.find(c=>c.id==='restore').status,'consistent receipt')
    assert.equal(after.findings.length,0)
    assert.equal((await releaseReview({source:root})).verdict,'Verification required')
  }finally{await client.close()}
})
test('homepage evidence ignores a test page, recognizes a router link and rejects a dead fragment',()=>{
  const p=product('',{files:[
    {path:'fixtures/index.html',content:'<h1>For customers</h1>'},
    {path:'app/page.tsx',content:'<h1>Agencies & freelancers</h1><Link href="/agencies">For agencies</Link><a href="#missing">For freelancers</a>'},
    {path:'app/agencies/page.tsx',content:'<p>Hello</p>'}
  ]})
  assert.deepEqual(p.audiencePaths.map(x=>[x.audience,x.destination]),[['Agencies','source route'],['freelancers','missing destination']])
})

test('incomparable observations stay unresolved and cannot claim the current build',()=>{
  const d=drill()
  d.observations.rollback.failed='previous-candidate'
  d.observations.cache.refreshedAt=stamp(-300)
  d.observations.edits.secondBase=4
  d.observations.uptime.successful=1100
  d.observations.alert.receivedAt=stamp(400)
  for(const k of ['rollback','cache','edits','uptime','alert'])assert.equal(outcome(d,k),'not verified')
})
test('extracts explicitly listed buyer groups without plural or English role assumptions',()=>{
  const p=product('<h2>Who we serve</h2><ul><li>Operations</li><li>Studio owner</li></ul>',{description:'Personas:\n- Support lead\n- Finance director'})
  assert.deepEqual(p.audiencePaths.map(a=>a.audience),['Support lead','Finance director','Operations','Studio owner'])
})
test('checks allowances separately for each pricing tier',()=>{
  const base='<h3>Starter</h3><p>$9 per month</p><p>1 project</p><h3>Business</h3><p>$40 per month</p>'
  const row=product(base).checks.find(c=>c.id==='plan-comparison')
  assert.equal(row.status,'needs review')
  assert.match(row.detail,/Business.*allowance/)
  assert.equal(check(product(base+'<p>10 projects</p>'),'plan-comparison'),'signal found')
})
