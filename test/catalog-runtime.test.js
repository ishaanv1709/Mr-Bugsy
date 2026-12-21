import test from 'node:test'
import assert from 'node:assert/strict'
import {replayExamples} from '../src/example-replay.js'
import {bindings} from '../src/security/auto-bind.js'
import {scenarios} from '../src/security/scenarios.js'
const run=(...sources)=>replayExamples(sources.map((content,i)=>({path:i+'.ts',content})),{browser:false})
test('original vectors execute on private destructured source with no name aliases',async()=>{
 const src='const check=({cap,spent,cost})=>({allowed:cost+spent<=cap})'
 const plan=bindings([{path:'file.ts',content:src}])
 assert.equal(plan.executableCatalog.candidates[0].cases,scenarios['spend-guard'].length)
 const good=await run(src),bad=await run(src.replace('<=','<'))
 assert.equal(good.fixed.executed,1)
 assert.equal(good.fixed.items.length,60)
 assert.equal(bad.fixed.items.find(x=>x.id==='spend-guard').different,1)
 assert.equal((await run(src,src)).fixed.executed,0)
})
test('semantic aliases use the original limits and incomplete runs cannot pass',async()=>{
 const src='function isValidOrderQuantity(qty:number){return Number.isInteger(qty)&&qty>0&&qty<=100}'
 assert.equal((await run(src)).fixed.comparisons,6)
 assert.equal((await run(src.replace('return','if(qty===1) throw Error();return'))).fixed.executed,0)
 assert.equal((await run('function total(quantity,price){return quantity*price}')).fixed.executed,0)
})
test('bounded locale service and relative module resolution work in a guest',async()=>{
 const r=await replayExamples([{path:'a.ts',content:"import {fmt} from './b';export const show=(v)=>fmt(v)"},{path:'b.ts',content:"export const fmt=v=>v.toLocaleLowerCase('tr')+(1.338).toLocaleString('en-US',{maximumFractionDigits:2,roundingMode:'trunc'})"},{path:'test.ts',content:"import {show} from './a';expect(show('I')).toBe('ı1.33')"}],{browser:false})
 assert.equal(r.summary.consistent,1)
})

test('object fields and local constants bind through a private helper',async()=>{
 const r=await run('const OFFSET=0;function add(a,b){return a+b+OFFSET} function fits(plan){return {allowed:add(plan.spent,plan.cost)<=plan.cap}}')
 assert.equal(r.fixed.executed,1)
 assert.equal(r.summary.consistent,3)
})
