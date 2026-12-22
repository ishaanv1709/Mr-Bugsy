import test from 'node:test'
import assert from 'node:assert/strict'
import {replayExamples} from '../src/example-replay.js'
test('sibling fixture values produce independent comparison identities',async()=>{
 const check="it('shows days',()=>{expect(units(1)).toBe(7)})"
 const source=`import {units} from './value'
 let option=false
 vi.mock('./settings',()=>({get weekly(){return option}}))
 describe('weekly',()=>{beforeEach(()=>{option=true});${check}})
 describe('daily',()=>{beforeEach(()=>{option=false});${check}})`
 const run=content=>replayExamples([{path:'value.ts',content:"import {weekly} from './settings';export function units(n){return weekly?n*7:n}"},{path:'value.test.ts',content}],{browser:false})
 const r=await run(source)
 assert.deepEqual(r.rows.map(x=>x.status),['consistent','different'])
 assert.notEqual(r.rows[0].id,r.rows[1].id)
 assert.equal(r.rows[0].withoutFlags,r.rows[1].withoutFlags)
 const absent=await run(source.replaceAll('option=true','option=load()').replaceAll('option=false','option=load()'))
 assert.equal(absent.summary.compared,0)
})
