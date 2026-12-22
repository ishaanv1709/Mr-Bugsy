import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {pathToFileURL} from 'node:url'
import {Client,StreamableHTTPClientTransport} from '@modelcontextprotocol/client'
let url=process.argv[2],server
if(!url.startsWith('https://')){
 const endpoint=(await import(pathToFileURL(url))).default
 server=createServer(async(req,res)=>{
 let body='';for await(const chunk of req)body+=chunk
 req.body=JSON.parse(body||'{}')
 res.status=code=>{res.statusCode=code;return res}
 await endpoint(req,res)
 })
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 url='http://127.0.0.1:'+server.address().port+'/api/mcp'
}
const client=new Client({name:'bugsy-connector-proof',version:'1.0'},{versionNegotiation:{mode:'auto'}})
try{
 await client.connect(new StreamableHTTPClientTransport(new URL(url)))
 console.log(client.getServerVersion(),(await client.listTools()).tools.map(t=>t.name))
 async function call(name,args){const r=await client.callTool({name,arguments:args});assert(!r.isError,r.content[0].text.slice(0,160));return r.structuredContent}
 const data=await call('replay_ticket_demo',{attempts:2})
 assert.equal(data.before.charge,'$160 charged');assert.equal(data.after.charge,'$80 charged')
 assert.equal(data.after.sharedEmailVisible,false);assert.equal(data.before.sharedEmailVisible,true)
 assert.equal(data.after.firstAction,'View tickets')
 assert(data.browserEvidence.after.rows.every(x=>x.passed))
 assert.equal((await call('simulate_recovery',{checkpoint:true,retry:true,deduplicate:true,waitForReceipt:true,rejectStale:true})).results.length,8)
 assert((await call('review_product_copy',{copy:'<h1>Book shows</h1>',audiences:['fans']})).report.summary)
 const course=await call('replay_course_demo',{});assert.equal(course.before.accessAfterRecovery,false);assert.equal(course.after.accessAfterRecovery,true);assert.equal(course.after.newsletter,false);
 const before={fulfillment:'failed',activation:'passed'},after={fulfillment:'passed',activation:'failed'}
 const report=await call('review_saas_product',{outcomes:before})
 assert.equal(report.first.id,'fulfillment')
 const diff=await call('compare_audit_reports',{before,after})
 assert.equal(diff.transitions[0].change,'regressed')
 assert.equal(diff.transitions[1].change,'reported fixed')
 const partial={activation:'passed'}
 const lost=await call('decide_release',{outcomes:partial,previous:before})
 assert.deepEqual(lost.unverifiedPriorFailures,['fulfillment'])
 assert.equal(lost.verdict,'Hold release')
 assert.equal((await call('review_fde',{visible:'completed',provider:'pending',effects:2})).duplicate,true)
 const policy={checkpoint:true,deduplicate:false,retry:true,waitForReceipt:false,rejectStale:false}
 const movie=await call('rehearse_recovery',{policy})
 assert.equal(movie.scenarios.length,8)
 assert(movie.scenarios.every(x=>x.before.ok===false&&x.recovered.ok))
 const q=await call('prepare_repair',{rules:['floor','round'].map(round=>({round,price:1,unit:10})),min:30,max:40,examples:[{input:30,expected:3},{input:40,expected:4}]})
 assert.equal(q.question.input,35)
 for(const outcomes of [{},{activation:'source text'},{...before,source:'example'}])assert.equal((await client.callTool({name:'review_saas_product',arguments:{outcomes}})).isError,true)
 const funnel=await call('review_product_engineering',{counts:[100,90,50,45,40],baseline:[100,80,70,60,50]})
 assert.equal(funnel.current.largestLoss.to,'setup')
 assert(funnel.activationDelta<0)
 const row={arrival:'passed',signup:'passed',setup:'passed',activation:'passed',return:'passed'}
 const journey=await call('review_audience_journey',{before:[row],current:[{...row,activation:'failed',return:'unknown'}]})
 assert.deepEqual(journey.audiences[0].regressions,['activation'])
 assert.deepEqual(journey.audiences[0].lostEvidence,['return'])
 const examples=[{input:30,expected:3},{input:35,expected:4}]
 for(const round of ['floor','round']){
  const check=await call('review_business_rules',{examples,rule:{price:1,unit:10,round}})
  assert.equal(check.failures,round==='floor'?1:0)
 }
 const generated=await call('generate_regression_tests',{examples})
 assert.equal(generated.cases,2)
 assert(generated.source.includes('calculate(35),4'))
 assert.equal((await client.callTool({name:'generate_regression_tests',arguments:{examples:[...examples,{input:35,expected:3}]}})).isError,true)
 assert.equal((await client.callTool({name:'review_product_engineering',arguments:{counts:[0,1,1,1,1]}})).isError,true)
 console.log('All 14 hosted tools passed')
}finally{await client.close();server?.close()}
