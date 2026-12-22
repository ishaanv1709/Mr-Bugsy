import {test} from 'node:test'
import assert from 'node:assert/strict'
import {replayExamples} from '../src/example-replay.js'
const run=(content,test)=>replayExamples([{path:'shop.ts',content},{path:'shop.test.ts',content:"import {open,product} from './shop';"+test}],{browser:false})
test('distinct clock inputs survive deduplication and catch an incorrect closing hour',async()=>{
 const source="export function open(){return new Date().getUTCHours()<17}"
 const tests=`describe('hours',()=>{
 const at=(h:number)=>{const d=new Date('2025-01-01T00:00:00Z');d.setUTCHours(h);vi.setSystemTime(d)}
 it('morning',()=>{at(7);expect(open()).toBe(true)})
 it('last hour',()=>{at(16);expect(open()).toBe(true)})
 it('evening',()=>{at(17);expect(open()).toBe(false)})})`
 const ok=await run(source,tests)
 assert.equal(ok.summary.consistent,3,JSON.stringify(ok.rows))
 const bad=await run(source.replace('<17','<16'),tests)
 assert.equal(bad.summary.different,1)
 assert.equal(bad.rows[1].status,'different')
 assert.equal(bad.rows[1].clockUTC,'Wednesday 16:00:00 UTC')
})
test('literal objects, projected fields, lengths and negative containment are checked',async()=>{
 const result=await run('export function product(o){return {title:o.name,items:[1,2]}}',`it('order',()=>{const options={name:'tools'} as const;const result=product(options);expect(result.title).toBe('tools');expect(result.items).toHaveLength(2);expect(result.title).not.toContain('x');expect(result.items).toContain(3)})`)
 assert.equal(result.summary.consistent,3,JSON.stringify(result.rows))
 assert.equal(result.summary.different,1)
})
