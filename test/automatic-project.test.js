import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bindProject} from '../src/bind-project.js'
import {bindings} from '../src/security/auto-bind.js'
import {replayExamples} from '../src/example-replay.js'
import {reviewFolder,renderFounder} from '../src/founder.js'
const file=(path,content)=>({path,content})
const fixtures=body=>[file('tsconfig.json',JSON.stringify({compilerOptions:{baseUrl:'.',paths:{'~/*':['src/*']}}})),file('src/cart/index.ts','export default '+body),file('tests/price.test.ts',"import fn from '~/cart'; expect(fn(1)).toBe(2)")]
test('aliases, index files and isolated caller produce a real result and a real disagreement',async()=>{
 for(const [src,status] of [['(x:number)=>x+1','consistent'],['(x:number)=>x+2','different'],['x=>{while(true){}}','unknown'],['x=>process.platform','unknown'],['async x=>2','unknown']]){
  const files=fixtures(src)
  assert.equal(bindProject(files).summary.consistent,1)
  const r=await replayExamples(files)
  assert.equal(r.rows[0]?.status,status,src+JSON.stringify(r))
 }
})
test('ambiguous and missing imports do not count as matches',async()=>{
 const files=fixtures('x=>2')
 files.push(file('src/cart.ts','export default x=>3'))
 assert.equal(bindProject(files).summary.unresolved,1)
 assert.equal((await replayExamples(files)).summary.compared,0)
 assert.equal(bindProject([file('a.js',"import {a} from './b'")]).summary.unresolved,1)
})
test('explicit named export, package entry and script chain are independently checked',()=>{
 const files=[file('package.json',JSON.stringify({main:'b.js',scripts:{test:'pnpm check',check:'prettier --check .'}})),file('a.js',"import {a} from './b'"),file('b.js','export const b=1')]
 const r=bindings(files)
 assert.equal(r.matched,0)
 assert.equal(r.project.summary.different,2)
 assert.equal(r.project.summary.consistent,1)
 assert.match(renderFounder(reviewFolder(files,{})),/static tool/)
 files[2].content='export const a=1'
 files[0].content=JSON.stringify({main:'b.js',scripts:{test:'node --test'}})
 assert.equal(bindProject(files).summary.different,0)
})
test('no fabricated links when only assets or unrelated files exist',()=>{
 assert.equal(bindProject([file('foo.txt','hello')]).summary.matched,0)
 assert.equal(bindProject([file('one.js',"import './image.jpg'")]).summary.matched,0)
})

test('README promises and a private line function get executed independently',async()=>{
 const files=[file('package.json',JSON.stringify({name:'fees',main:'index.js'})),file('index.js','export default x=>x*2'),file('README.md',"\x60\x60\x60js\nimport fee from 'fees';\nfee(5);\n//=> 11\n\x60\x60\x60"),file('cart.tsx','import React from "react"; function total(price:string,quantity:number){return (Number(price)*quantity).toString()}')]
 const r=await replayExamples(files)
 assert.equal(r.summary.compared,5)
 assert.equal(r.rows[0].status,'different')
 assert.equal(r.rows[0].observed,10)
 assert.equal(r.rows[1].status,'different')
})
