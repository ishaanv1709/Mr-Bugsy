import test from 'node:test'
import assert from 'node:assert/strict'
import {projectReview} from '../src/project-review.js'
const review=async files=>(await projectReview(files,null,true)).structuredContent
const file=(path,content)=>({path,content})
const fixture=(source,checks)=>[file('view.ts',source),file('view.check.ts',"import assert from 'node:assert/strict';import {change,view} from './view';"+checks)]
test('strict comparisons include both calls and retain failed inequalities',async()=>{
 const r=await review(fixture('export function change(x){return x+1}',"assert.ok(change(4)>change(3));assert(change(3)>4);assert.deepEqual(change(8),9)"))
 assert.equal(r.summary.consistent,2)
 assert.equal(r.summary.different,1)
 assert.equal(r.firstAction.kind,'difference')
})
test('local bindings overriding assert or the helper cannot claim a comparison',async()=>{
 const r=await review(fixture('export function change(x){return x}',"function demo(assert){assert.equal(change(1),1)};function run(change){assert.ok(change(2)>1)}"))
 assert.equal(r.summary.compared,0)
})
test('a mounted list can report success while sending the wrong new list',async()=>{
 const r=await review(fixture(`import {shallowRef} from 'vue'
 export const view=shallowRef(null)
 export function change(next){if(!view.value)return false;view.value.apply(next);return true}`,`
 let sent=[]
 function mount(rows){sent=[];view.value={get:()=>rows,apply:x=>sent=x}}
 mount([1])
 assert.equal(change([2]),true)
 assert.deepEqual(sent,[1,2])
 mount([3])
 change([])
 assert.deepEqual(sent,[])`))
 assert.equal(r.summary.consistent,2)
 assert.equal(r.summary.different,1)
 assert.equal(r.firstAction.site,'view.check.ts:6')
})
test('round trip reports positions for numeric keys and never counts generated cases as project tests',async()=>{
 const r=await review([file('cart.js',`
 function rowsToObject(rows){return Object.fromEntries(rows.map(row=>[row.id,row]))}
 function rowsToArray(map){return Object.values(map)}`)])
 assert.equal(r.summary.compared,0)
 assert.deepEqual(r.hypotheses.rows.find(x=>x.status==='disagrees').actual,[1,0])
 assert.equal(r.firstAction.kind,'hypothesis')
 assert.match(r.firstAction.message,/10.*2.*2.*10/)
})
test('CSV cells preserve quotes, newlines and falsey values',async()=>{
 const r=await review([file('export.ts',`export function escapeCSVField(value){return String(value||'')}`)])
 assert.equal(r.hypotheses.completed,6)
 assert.equal(r.hypotheses.disagrees,5)
 assert.equal(r.summary.compared,0)
})
test('locale direction and class composition use actual helper outputs',async()=>{
 const r=await review([file('labels.tsx',`const rtl=new Set(['fa','ar'])
 export function getDir(lang){return rtl.has(lang)?'rtl':'ltr'}
 export const classNames=(...xs)=>xs.filter(Boolean).join(" ")`)])
 assert.equal(r.hypotheses.completed,9)
 assert.equal(r.hypotheses.disagrees,1)
 assert.equal(r.hypotheses.rows.find(x=>x.status==='disagrees').args[0],'he')
})
test('incompatible Vue runtime is never substituted',async()=>{
 const r=await review([...fixture("import {ref} from 'vue';export function change(n){return ref(n).value}","assert.equal(change(3),3)"),file('package.json','{"dependencies":{"vue":"^2.0.0"}}')])
 assert.equal(r.summary.unknown,1)
 assert.equal(r.summary.compared,0)
})
