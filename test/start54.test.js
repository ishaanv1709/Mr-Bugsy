import test from 'node:test'
import assert from 'node:assert/strict'
import {projectReview} from '../src/project-review.js'
const file=(path,content)=>({path,content})
for(const [path,source,fragment] of [
 ['app.ts','export const total=1','project root'],
 ['total.spec.js','const =','normal compiler'],
 ['total.spec.js',"it.skip('later',()=>{})",'intentionally disabled'],
 ['total.spec.js',"it('later',()=>{})",'trace its imported helper']
])test('empty review explains '+fragment,async()=>{
 const r=await projectReview([file(path,source)],null,true)
 const {summary,firstAction}=r.structuredContent
 assert.equal(summary.compared,0)
 assert.equal(firstAction.kind,'no-examples')
 assert.ok(firstAction.message.includes(fragment),firstAction.message)
 assert.ok(r.content[0].text.includes(firstAction.message))
})
for(const [pkg,source] of [
 [{'decimal.js-light':'^2.5.1'},"import D from 'decimal.js-light';export function total(n){return new D(n).plus(1).toNumber()}"],
 [{'emoji-regex':'11.0.0'},"import rx from 'emoji-regex';export function total(n){return n+Number(rx().test('\\u{1F600}'))}"],
 [{zustand:'5.0.14'},"import {createStore} from 'zustand/vanilla';export function total(n){return createStore(()=>({n:n+1})).getState().n}"]
])test(Object.keys(pkg)[0]+' compares real outputs',async()=>{
 const r=await projectReview([file('package.json',JSON.stringify({dependencies:pkg})),file('math.ts',source),file('math.test.ts',"import {total} from './math';expect(total(2)).toBe(3);expect(total(4)).toBe(2)")],null,true)
 assert.deepEqual(r.structuredContent.rows.map(r=>r.status),['consistent','different'],JSON.stringify(r.structuredContent.rows[0]))
})