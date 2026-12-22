import test from 'node:test'
import assert from 'node:assert/strict'
import {projectReview} from '../src/project-review.js'
import {workspaceIndex} from '../src/workspace-exports.js'
const file=(path,content)=>({path,content})
const review=async files=>(await projectReview(files,null,true)).structuredContent
function workspace(){
 return [
 file('libs/cart/package.json',JSON.stringify({name:'@shop/cart',main:'./target/esm/index.js'})),
 file('libs/cart/tsconfig.json','{"compilerOptions":{/* mapped build */ "rootDir":"./code","outDir":"./target/esm"}}'),
 file('libs/cart/code/index.ts','export * from "./subtotal"'),
 file('libs/cart/code/subtotal.ts','export function subtotal(n:number){return n*2}'),
 file('ui/totals.ts',"import {subtotal} from '@shop/cart';export function total(n){return subtotal(n)+2}"),
 file('ui/totals.test.ts',"import {total} from './totals';expect(total(6)).toBe(14);expect(total(7)).toBe(17)")
 ]
}
test('the declared build directory maps to the actual TS source root',async()=>{
 const r=await review(workspace())
 assert.equal(r.summary.consistent,1)
 assert.equal(r.summary.different,1)
})
test('direct workspace assertions follow the barrel to an actual helper',async()=>{
 const files=workspace()
 files[5].content="import {subtotal} from '@shop/cart';expect(subtotal(4)).toBe(8)"
 assert.equal((await review(files)).summary.consistent,1)
})
test('a second source candidate prevents an ambiguous output mapping',()=>{
 const files=workspace()
 files.push(file('libs/cart/code/index.tsx','export const subtotal=5'))
 const resolve=workspaceIndex(files,new Set(files.map(f=>f.path)))
 assert.equal(resolve('ui/totals.ts','@shop/cart'),undefined)
})
test('disabled suites, chained tables, pending and inverted tests do not become evidence',async()=>{
 const files=workspace()
 files[5].content=`import {total} from './totals'
 describe.skip('not ready',()=>{it('nested',()=>expect(total(2)).toBe(6))})
 test.skip.each([3])('table',()=>expect(total(3)).toBe(1))
 xtest('ignored',()=>expect(total(4)).toBe(2))
 test.failing('inverted',()=>expect(total(5)).toBe(1))
 it.todo('later',()=>expect(total(6)).toBe(4))
 it('active',()=>expect(total(2)).toBe(6))`
 const r=await review(files)
 assert.equal(r.summary.compared,1)
 assert.equal(r.summary.different,0)
 assert.equal(r.summary.disabledBlocks,5)
 assert.equal(r.rows[0].site,'ui/totals.test.ts:7')
})
test('a test marked skipped after a pass is reported as lost',async()=>{
 const files=workspace()
 const before=await review(files)
 files[5].content="import {total} from './totals';it.skip('deferred',()=>expect(total(6)).toBe(14))"
 const r=(await projectReview(files,before.outcomes,true)).structuredContent
 assert.equal(r.summary.compared,0)
 assert.equal(r.delta.lost.length,2)
 assert.equal(r.firstAction.kind,'lost')
})
for(const [name,pkg,source] of [
 ['schema',{zod:'3.23.8'},"import {z} from 'zod';export function total(n){return z.number().parse(n)+1}"],
 ['lodash alias',{lodash:'4.18.1'},"import get from 'lodash/get';export function total(n){return get({n},'n')+1}"],
 ['editor changes',{'fast-diff':'1.3.0'},"import diff from 'fast-diff';export function total(n){return n+diff('a','b').filter(x=>x[0]===1).length}"],
 ['list operations',{ramda:'0.29.1'},"import {sum} from 'ramda';export function total(n){return sum([n,1])}"]
])test(name+' uses the installed library and checks the output',async()=>{
 const r=await review([file('package.json',JSON.stringify({dependencies:pkg})),file('math.ts',source),file('math.test.ts',"import {total} from './math';expect(total(2)).toBe(3);expect(total(4)).toBe(2)")])
 assert.equal(r.summary.consistent,1)
 assert.equal(r.summary.different,1)
})
