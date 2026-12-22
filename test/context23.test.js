import {test} from 'node:test'
import assert from 'node:assert/strict'
import {replayExamples} from '../src/example-replay.js'
const run=(content,checks,files=[])=>replayExamples([{path:'value.ts',content},{path:'value.test.ts',content:checks},...files],{browser:false})
test('same input with two prior settings executes twice, with independent module instances',async()=>{
 const r=await run('let scale=1; export function setScale(n){scale=n} export function value(n){return n*scale}',"import {setScale as choose,value} from './value';test('a',()=>{choose(2);expect(value(2)).toBe(4)});it('b',()=>{choose(3);expect(value(2)).toBe(4)});test('c',()=>{expect(value(2)).toBe(2)})")
 assert.deepEqual(r.rows.map(x=>x.status),['consistent','different','consistent'])
 assert.deepEqual(r.rows[0].setup,['setScale'])
})
test('a missing async fixture cannot establish a discrepancy',async()=>{
 const r=await run('export function value(){return 2}',"import {value} from './value';test('a',async()=>{await load();expect(value()).toBe(4)})")
 assert.equal(r.rows[0].status,'unknown')
 assert.equal(r.rows[0].isolatedDifference,true)
})
test('workspace imports and path constants run with a pinned library and no filesystem',async()=>{
 const src="import {scale} from '@org/core/math'; import path from 'node:path'; import {isNil} from 'lodash-es'; export function value(n){return isNil(n)?path.posix.sep:scale(n)}"
 const checks="import {value} from './value';expect(value(2)).toBe(4);expect(value(null)).toBe('/')"
 const files=[{path:'packages/data-core/src/math.ts',content:'export function scale(n){return n*2}'}]
 const r=await run(src,checks,files)
 assert.equal(r.summary.consistent,2,JSON.stringify(r.rows))
 const ambiguous=await run(src,checks,[...files,{...files[0],path:'packages/other-core/src/math.ts'}])
 assert.equal(ambiguous.rows[0].status,'unknown')
})

test('settings must affect the same imported module as the assertion',async()=>{
 const r=await run("import {read} from '@org/core/prefs'; export function value(){return read()}","import {setPref} from '@org/core/prefs'; import {value} from './value';it('configured',()=>{setPref(3);expect(value()).toBe(3)});it('default',()=>{expect(value()).toBe(1)})",[{path:'packages/example-core/src/prefs.ts',content:"let n=1;export function setPref(x){n=x}export function read(){return n}"}])
 assert.equal(r.summary.consistent,2,JSON.stringify(r.rows))
})
