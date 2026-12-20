import test from 'node:test'
import assert from 'node:assert/strict'
import * as amounts from './amounts.mjs'
import {readFileSync} from 'node:fs'
function checks({total,paymentAccepted}){
 assert.equal(total([{price:99,units:3},{price:2,units:2}],5000),151)
 assert.equal(total([{price:1,units:1},{price:1,units:1}],5000),1)
 assert.equal(total([{price:1,units:1}],10000),0)
 assert.throws(()=>total([{price:1.1,units:1}]),RangeError)
 assert.equal(paymentAccepted({total:100,paid:95},5),true)
 assert.equal(paymentAccepted({total:100,paid:95},6),false)
 assert.equal(paymentAccepted({total:100,paid:100},1),false)
 assert.equal(paymentAccepted({total:100},0),false)
 assert.equal(paymentAccepted({total:100},0.5),false)
}
test('integer cents, invoice-level rounding, discount, cumulative payments',()=>checks(amounts))
const src=readFileSync(new URL('amounts.mjs',import.meta.url),'utf8')
for(const [change,replacement] of [['+5000n','+0n'],['10000-discountBps','10000'],['*BigInt(units)','*1n'],['total-paid','total'],['amount>0','amount>=0'],['amount<=','amount<']]){
 test('reject mutated accounting behavior '+change,async()=>{
  const mutant=src.replace(change,replacement)
  assert.notEqual(mutant,src)
  const mod=await import('data:text/javascript;base64,'+Buffer.from(mutant).toString('base64'))
  assert.throws(()=>checks(mod),assert.AssertionError)
 })
}
