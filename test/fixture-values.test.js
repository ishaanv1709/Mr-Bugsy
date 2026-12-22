import {test} from 'node:test'
import assert from 'node:assert/strict'
import {replayExamples} from '../src/example-replay.js'
import {projectExamples} from '../src/project-examples.js'
const sample=(body,code='return items.filter(x=>x.on)')=>[
 {path:'items.ts',content:'export function select(items){'+code+'}'},
 {path:'items.test.ts',content:`import {select} from './items'
 const build=(overrides: Partial<Item>={})=>({id:1,on:true,...overrides})
 it('select',()=>{${body}})`}]
const run=files=>replayExamples(files,{browser:false})
test('builder inputs and indexed expectations exercise the real implementation',async()=>{
 const body='const items=[build(),build({id:2,on:false})];expect(select(items)).toEqual([items[0]])'
 assert.equal((await run(sample(body))).summary.consistent,1)
 assert.equal((await run(sample(body,'return items'))).summary.different,1)
})
test('reject mutation, unsupported calls, shared references and out-of-bounds results',()=>{
 for(const s of ['const a=[build()];a.pop();','const a=[build(getItem())];','const x=build();const a=[x,x];','const a=[];']){
  assert.equal(projectExamples(sample(s+'expect(select(a)).toEqual([a[0]])'),true).candidates.length,0)
 }
})
test('nested undefined retains its type through the guest boundary',async()=>{
 const body='expect(select([])).toEqual([{a:undefined},undefined,"~u",null])'
 assert.equal((await run(sample(body,'return [{a:undefined},undefined,"~u",null]'))).summary.consistent,1)
 assert.equal((await run(sample(body,'return [{a:undefined},null,"~u",null]'))).summary.different,1)
})
test('unsupported global setup stays unknown',async()=>{
 const r=await run(sample('vi.stubGlobal("foo",true);expect(select([])).toEqual([])'))
 assert.equal(r.summary.compared,0)
 assert.equal(r.summary.unknown,1)
})
