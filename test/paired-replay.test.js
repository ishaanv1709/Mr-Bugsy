import test from 'node:test'
import assert from 'node:assert/strict'
import {pairedExamples,renderPair} from '../src/regression-pair.js'
import {replayExamples} from '../src/example-replay.js'

const fixture=content=>[{path:'value.ts',content},{path:'value.test.ts',content:`
import {value} from './value'
expect(value({a:undefined})).toBeUndefined()
expect(value({a:null})).toBeNull()
expect(value({a:'invalid'} as const)).toBeNaN()
expect(value({a:-0})).toBe(-0)
expect(value({a:'missing key'})).toBe(true)
`}]
const corrected=fixture("export function value(o){return !Object.hasOwn(o,'a')?0:o.a==='invalid'?NaN:o.a==='missing key'?true:o.a}")
const prior=fixture("export function value(o){return o.a===null?null:o.a==='missing key'?true:0}")
test('replay distinguishes null, undefined, negative zero and NaN in nested arguments',async()=>{
 const result=await replayExamples(corrected,{browser:false})
 assert.equal(result.summary.consistent,5,JSON.stringify(result.rows))
})
test('paired replay counts actual revision changes in either direction',async()=>{
 const pair=await pairedExamples(corrected,{parent:prior,revision:'old'})
 assert.equal(pair.counts.recovered,3,JSON.stringify(pair))
 assert.equal(pair.counts.unchanged,2)
 assert.match(renderPair(pair),/3 recovered/)
 const reverse=await pairedExamples(prior,{parent:corrected,revision:'new'})
 assert.equal(reverse.counts.regressed,3)
})
