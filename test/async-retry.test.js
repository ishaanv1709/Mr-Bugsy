import {test} from 'node:test'
import assert from 'node:assert/strict'
import {replayExamples} from '../src/example-replay.js'
const run=async(content,files=[])=>{
 const result=await replayExamples([{path:'orders.ts',content},...files],{browser:false})
 return result.fixed.items.find(x=>x.id==='integration-timeouts')
}
const policy=`export async function withRetry<T>(operation:()=>Promise<T>,max=3){
 for(let n=1;;n++){
  try{return await operation()}catch(e){
   if(n>=max)throw e
   await new Promise(resolve=>setTimeout(resolve,90000))
  }
 }
}`
test('real async retries run in a virtual timer with success and exhaustion',async()=>{
 const ok=await run(policy)
 assert.equal(ok.status,'consistent',JSON.stringify(ok))
 assert.deepEqual(ok.observations.map(o=>o.observed.attempts),[1,2,3])
 assert.deepEqual(ok.observations.map(o=>o.retryTrace.returned),[true,true,false])
 const short=await run(policy.replace('max=3','max=2'))
 assert.equal(short.status,'different')
 assert.equal(short.different,1)
 assert.equal(short.observations[2].observed.attempts,2)
})
test('ambiguous targets, missing dependencies and stalled jobs cannot count as complete',async()=>{
 assert.equal((await run(policy,[{path:'copy.ts',content:policy}])).status,'ambiguous')
 assert.equal((await run(policy.replace('if(n>=max)','if(missing(n))'))).status,'incomplete')
 assert.equal((await run(policy.replace('setTimeout(resolve,90000)','void 0'))).status,'incomplete')
 assert.equal((await run(policy.replace('if(n>=max)throw e','if(n>=max)throw new Error()'))).status,'incomplete')
})
