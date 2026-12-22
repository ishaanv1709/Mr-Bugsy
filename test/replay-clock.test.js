import test from 'node:test'
import assert from 'node:assert/strict'
import {projectReview} from '../src/project-review.js'
import {clockFixture} from '../src/replay-clock.js'

async function run(source,body){
 const r=await projectReview([{path:'lib.ts',content:source},{path:'lib.test.ts',content:"import {read} from './lib'\n"+body}])
 return r.structuredContent.rows
}
test('literal clock setup stays scoped and midnight uses UTC',async()=>{
 const rows=await run('export function read(){return new Date().getHours()}',[
  "describe('a',()=>{",
  "beforeEach(()=>{jest.setSystemTime(new Date('2024-06-15T23:59:00Z'))})",
  "it('late',()=>{",
  "expect(read()).toBe(23)",
  "})",
  "it('early',()=>{",
  "jest.setSystemTime(new Date('2024-06-15T00:01:00Z'))",
  "expect(read()).toBe(0)",
  "})})"
 ].join('\n'))
 assert.deepEqual(rows.map(x=>x.status),['consistent','consistent'])
 assert.notEqual(rows[0].fixture.time,rows[1].fixture.time)
})
test('unknown timer expressions never set a guessed clock',()=>{
 assert.equal(clockFixture({path:'x.ts',content:"test('x',()=>{\njest.advanceTimersByTime(amount)\nexpect(read()).toBe(2)\n})"},'x.ts:3',''),undefined)
})
test('numeric collation honors locale options and distinguishes a wrong expectation',async()=>{
 const rows=await run("export function read(x){return x.sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))}", "expect(read(['a20','a4'])).toEqual(['a4','a20'])\nexpect(read(['b20','b4'])).toEqual(['b20','b4'])")
 assert.deepEqual(rows.map(x=>x.status),['consistent','different'])
})
test('destructured bindings survive unused imports',async()=>{
 const rows=await run("import {unused} from './not-there';const {floor:f}=Math; export function read(x){return f(x)}","expect(read(2.5)).toBe(2)")
 assert.equal(rows[0].status,'consistent')
})
test('missing dependencies stay unknown even inside a catch',async()=>{
 const rows=await run("import {size} from 'absent-module'; export function read(x){try{return size(x)}catch{return 2}}","expect(read(3)).toBe(2)")
 assert.equal(rows[0].status,'unknown')
 assert.match(rows[0].reason,/absent-module/)
})