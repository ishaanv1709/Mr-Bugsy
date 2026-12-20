import test from 'node:test'
import assert from 'node:assert/strict'
import {launchControls} from '../src/security/launch-controls.js'
import {reviewSecurity} from '../src/security/review.js'

test('every launch control has an actionable fix and a check without claiming coverage',()=>{
 const {items,reviewFirst}=reviewSecurity({}).launchControls
 assert.equal(items.length,60)
 assert.equal(new Set(items.map(x=>x.id)).size,items.length)
 assert.deepEqual(reviewFirst,[])
 for(const item of items){
  assert.equal(item.status,'needs evidence')
  assert.ok(item.fix.length>25&&item.verify.length>25)
 }
})
test('caller status never hides a related signal or promotes a finding to confirmed',()=>{
 const {items,reviewFirst}=launchControls([{id:'permissive-rls'},{id:'permissive-rls'}],{'row-policies':'passed','age-and-consent':'failed','login-limits':'passed'})
 assert.deepEqual(items.find(x=>x.id==='row-policies').signals,['permissive-rls'])
 assert.equal(items.find(x=>x.id==='login-limits').status,'reported pass')
 assert.ok(reviewFirst.includes('age-and-consent')&&reviewFirst.includes('row-policies'))
 assert.throws(()=>launchControls([],{typo:'passed'}),/Unknown/)
})

test('a mismatch outranks a reported pass and passing samples cannot certify a control',()=>{
 const examples=[1,2,1].map(actual=>({id:'order-idempotency',expected:1,actual}))
 const {items,reviewFirst}=launchControls([],{'order-idempotency':'passed'},examples)
 assert.deepEqual(reviewFirst,['order-idempotency'])
 const item=items.find(x=>x.id==='order-idempotency')
 assert.equal(item.status,'fixture mismatch')
 assert.deepEqual(item.mismatches,[2])
 assert.equal(launchControls([],{},examples.slice(0,1)).items.find(x=>x.id===item.id).status,'needs evidence')
})

import {controls} from '../src/security/launch-controls.js'
import {metrics,headerCandidate} from '../src/security/control-report.js'
for(const [id] of controls)test('report failure, retest and regression for '+id,()=>{
 const baseline={id,trial:'local',samples:3,failures:1}
 const result=launchControls([],{},[],[baseline,{...baseline,trial:'fixed',remaining:0},{...baseline,trial:'regressed',failures:0,remaining:2}])
 const item=result.items.find(i=>i.id===id)
 assert.ok(metrics[id])
 assert.equal(item.measurement.metric,metrics[id])
 assert.deepEqual(item.mismatches,[1,3])
 assert.equal(item.corrected,1)
 assert.equal(item.cases[2].outcome,'regressed')
 assert.equal(item.cases[1].after,0)
 assert.equal(item.cases[0].samples,3)
 assert.deepEqual(result.reviewFirst,[id])
 assert.equal(result.summary.withoutExamples,59)
})
test('header proposals are additive, idempotent and preserve existing custom headers',()=>{
 const existing={'referrer-policy':'no-referrer'}
 const result=headerCandidate(existing)
 assert.deepEqual(result.manual,['Referrer-Policy'])
 assert.equal(result.candidate['referrer-policy'],'no-referrer')
 assert.equal(result.changed.length,2)
 assert.equal(result.applied,false)
 assert.ok(result.previewMatches)
 assert.equal(headerCandidate(result.candidate).changed.length,0)
 assert.deepEqual(Object.keys(existing),['referrer-policy'])
})
