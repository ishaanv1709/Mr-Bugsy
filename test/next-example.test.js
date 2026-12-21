import test from 'node:test'
import assert from 'node:assert/strict'
import {nextExample,amount} from '../src/next-example.js'
test('separates competing thresholds, rounding and caps then narrows on a reviewed answer',()=>{
 for(const pair of [[{free:4},{free:5}],[{round:'floor',unit:10},{round:'round',unit:10}],[{cap:40},{cap:41}],[{price:2},{price:3}]]){
  const rules=pair.map((r,i)=>({...r,id:String(i)}))
  const r=nextExample({rules,examples:[{input:0,expected:0}]})
  assert.equal(r.status,'ask owner')
  const input=r.question.input
  assert.deepEqual(nextExample({rules,examples:[{input,expected:amount(rules[0],input)}]}).remaining,['0'])
 }
})
test('no question invented on conflict or equivalence',()=>{
 const rules=[{id:'a'},{id:'b'}]
 assert.equal(nextExample({rules}).question,null)
 assert.equal(nextExample({rules,examples:[{input:1,expected:3}]}).status,'inconsistent')
 assert.throws(()=>nextExample({rules,max:10001}))
})
