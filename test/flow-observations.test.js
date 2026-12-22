import {test} from 'node:test'
import assert from 'node:assert/strict'
import {flowRecorder} from '../src/flow-observations.js'
import {createServer} from 'node:http'
import {runJourney} from '../browser.js'
test('a partial or third-party observation cannot complete a security control',async()=>{
 const trace=flowRecorder('https://sample.example')
 for(const mime of ['text/html','application/json','text/css'])trace.add({url:'https://external.example/private',mime,status:200,headers:[]})
 trace.add({url:'https://sample.example/private?customer=masked',method:'GET',mime:'text/html',headers:[],status:200})
 const evidence=await trace.finish([])
 assert.equal(evidence.security.complete,false)
 assert.equal(evidence.security.vectors[0].status,'different')
 assert.equal(evidence.responses,1)
 assert(!JSON.stringify(evidence).includes('masked'))
})
test('one owned app journey observes a false completion signal, response policy and failed save, then verifies recovery',async t=>{
 let repaired=false
 const server=createServer((q,s)=>{
  if(repaired||q.url!=='/save')s.setHeader('X-Content-Type-Options','nosniff')
  if(q.url==='/style.css'){s.setHeader('Content-Type','text/css');return s.end('button{color:blue}')}
  if(q.url==='/receipt'){s.statusCode=404;s.setHeader('Content-Type','application/json');return s.end('{"ok":true}')}
  if(q.url==='/save'){s.setHeader('Content-Type','application/json');s.statusCode=repaired?201:503;return s.end('{}')}
  s.setHeader('Content-Type','text/html')
  s.end('<link rel="stylesheet" href="/style.css"><button>Save</button><output></output><script>document.querySelector("button").onclick=async()=>{await fetch("/receipt");const r=await fetch("/save",{method:"POST"});document.querySelector("output").textContent='+(repaired?'r.ok?"Saved":"Try again"':'"Saved"')+'}</script>')
 })
 await new Promise(done=>server.listen(0,'127.0.0.1',done))
 t.after(()=>server.close())
 const run=async()=>runJourney({url:'http://127.0.0.1:'+server.address().port,authorized:true,steps:[{type:'click',selector:'button'},{type:'expect_text',text:'Saved'}]},{allowHttpForTest:true,urlValidator:async v=>new URL(v)})
 const before=await run()
 assert(before.passed)
 assert.equal(before.flow.security.complete,true)
 assert.equal(before.flow.security.vectors.find(x=>x.input.route==='error').status,'different')
 assert.equal(before.flow.reliability.failures.find(x=>x.method==='POST').status,503)
 assert.equal(before.flow.product.possibleConflicts.length,1)
 repaired=true
 const after=await run()
 assert(after.passed&&after.flow.security.complete)
 assert(after.flow.security.vectors.every(x=>x.status==='consistent'))
 assert.equal(after.flow.reliability.failures.filter(x=>x.method==='POST').length,0)
 assert.equal(after.flow.product.possibleConflicts.length,0)
})
