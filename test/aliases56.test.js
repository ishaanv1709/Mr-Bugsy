import test from 'node:test'
import assert from 'node:assert/strict'
import {projectReview} from '../src/project-review.js'
import {answerRequest} from '../src/runtime-bridge.js'
const file=(path,content)=>({path:'frontend/'+path,content})
const config=alias=>file('vitest.config.js','export default defineConfig({resolve:{alias:'+alias+'}})')
const list="[{find:'@',replacement:path.resolve(import.meta.dirname,'src')}]"
const app=[file('src/tax.js','export function tax(n){return n+1}'),file('src/cart.js',"import {tax} from '@/tax';export function total(n){return tax(n)+1}"),file('tests/cart.test.js',"import {total} from '@/cart';expect(total(3)).toBe(5);expect(total(5)).toBe(6)")]
const run=async files=>(await projectReview(files,null,true)).structuredContent
for(const alias of [list,"{'@':path.resolve(path.dirname(fileURLToPath(import.meta.url)),'src')}","{'@':fileURLToPath(new URL('./src',import.meta.url))}","{'@':path.join(__dirname,'src')}"])test('direct and transitive aliases '+alias,async()=>{
 const r=await run([config(alias),...app])
 assert.deepEqual(r.rows.map(x=>x.status),['consistent','different'])
})
test('aliases stay scoped and dynamic targets never execute',async()=>{
 for(const alias of ["{'@':getDirectory()}","{'@':path.resolve(__dirname,'../src')}",list.replace('}]','},{find:"@",replacement:path.resolve(__dirname,"other")}]')]){
  assert.equal((await run([config(alias),...app])).summary.eligible,0)
 }
 assert.equal((await run([config(list),...app,file('tests/package.json','{}')])).summary.eligible,0)
})
test('stateful operations run in order with fresh storage for each assertion',async()=>{
 const r=await run([file('state.js',`
 export function storeSize(k,n){localStorage.setItem(k,String(n))}
 export function getSize(k){return Number(localStorage.getItem(k))}
 `),file('state.test.js',`
 import {storeSize,getSize} from './state'
 it('save',()=>{storeSize('size',100);expect(getSize('size')).toBe(100)})
 it('reset',()=>{localStorage.setItem('other','8');expect(getSize('size')).toBe(0)})
 it('different',()=>{localStorage.setItem('size','8');expect(getSize('size')).toBe(0)})
 `)])
 assert.deepEqual(r.rows.map(x=>x.status),['consistent','consistent','different'])
 assert.ok(r.rows.every(x=>x.environment==='Isolated in-memory localStorage'))
})
test('library parses names and handles extended characters',async()=>{
 const r=await run([file('package.json',JSON.stringify({dependencies:{'@haraka/email-address':'3.1.7'}})),file('label.js',"import {parseHeader} from '@haraka/email-address';export function count(s){return parseHeader(s).length}"),file('label.test.js',"import {count} from './label';expect(count('Andy <andy@example.org>')).toBe(1);expect(count('alice@example.com')).toBe(2)")])
 assert.deepEqual(r.rows.map(x=>x.status),['consistent','different'])
 assert.equal(answerRequest(JSON.stringify(['utf8-length','\u00fc'])),2)
 assert.equal(answerRequest(JSON.stringify(['ascii-domain','b\u00fccher.de'])),'xn--bcher-kva.de')
 assert.throws(()=>answerRequest(JSON.stringify(['ascii-domain','a'.repeat(1025)])))
})