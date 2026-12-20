import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {packedPolicy} from '../src/packed-policy.js'
import {nextPolicy} from '../src/policy-session.js'
import {run} from '../examples/policy/approved.mjs'
const schema=JSON.parse(readFileSync(new URL('../examples/policy/schema.json',import.meta.url)))
const rules=JSON.parse(readFileSync(new URL('../examples/policy/rules.json',import.meta.url)))
test('interactive MCP recovery reaches the same rules as automatic recovery',()=>{
 const observations=[]
 let result
 for(let i=0;i<50;i++){
   result=nextPolicy({schema,rules,observations})
   if(!result.next)break
   observations.push([result.next,run(result.next)])
 }
 assert.equal(result.status,'sampled')
 assert.equal(result.remainingMisses,0)
 assert.equal(result.changes.length,3)
 assert.deepEqual(result.candidate[0].when,{plan:['pro'],annual:[true],seats:[50,5000]})
 assert.deepEqual(result.candidate[1].when.seats,[100,1000])
 assert.deepEqual(result.candidate,packedPolicy({schema,rules,oracle:run}).candidate)
 assert.equal(rules[1].when.seats[1],999)
})
test('budget exhaustion leaves unresolved labels pending',()=>{
 let calls=0
 const r=packedPolicy({schema,rules,budget:1,oracle:x=>{calls++;return run(x)}})
 assert.equal(calls,1)
 assert.ok(r.pending.length)
 assert.throws(()=>nextPolicy({schema,rules,observations:[[{},[]],[{},['volume']]]}),/Conflicting/)
})
test('overlapping integer boxes recover both boundaries under a shared query budget',()=>{
 const schema={n:{min:-500,max:500},mode:['on','off']}
 const rules=['early','late'].map(label=>({label,when:{n:[-7,40],mode:['off']}}))
 const oracle=({n,mode})=>mode==='on'?['early','late'].filter((_,i)=>n>=-8+i&&n<=39+i):[]
 const result=packedPolicy({rules,schema,oracle,budget:40})
 assert.deepEqual(result.pending,[])
 assert.deepEqual(result.candidate.map(r=>r.when.n),[[-8,39],[-7,40]])
 assert.equal(result.remainingMisses,0)
})
