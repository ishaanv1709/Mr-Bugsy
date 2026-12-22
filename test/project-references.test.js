import {test} from 'node:test'
import assert from 'node:assert/strict'
import {projectExamples} from '../src/project-examples.js'
import {replayExamples} from '../src/example-replay.js'

test('750 earlier examples survive discovery of 751 namespace examples',()=>{
 const f=[{path:'unit.ts',content:'export function unit(n){return n}'},{path:'unit.test.ts',content:"import {unit} from './unit';"+Array.from({length:750},(_,i)=>'expect(unit('+i+')).toEqual('+i+')').join(';')}]
 const prior=projectExamples(f,true).candidates
 const early={path:'earlier.test.js',content:"const mod=require('./unit');"+Array.from({length:751},(_,i)=>'assert.equal(mod.unit('+(1000+i)+'),'+(1000+i)+');').join('')}
 const after=projectExamples([early,...f],true).candidates
 assert.equal(prior.length,750)
 assert.equal(after.length,1500)
 assert.deepEqual(after.slice(0,750).map(x=>x.id),prior.map(x=>x.id))
})

test('sibling compiler projects resolve from explicit references only',async()=>{
 const f=[{path:'tsconfig.json',content:'{"references":[{"path":"./tools"}]}'},{path:'tools/format.ts',content:'export function label(n){return n+" items"}'},{path:'test/product.js',content:'var view=require("tools/format");assert.equal(view.label(3),"3 items")'}]
 const run=()=>replayExamples(f,{browser:false})
 assert.equal((await run()).summary.consistent,1)
 f.push({path:'package.json',content:'{"dependencies":{"tools":"1.0.0"}}'})
 assert.equal((await run()).summary.compared,0)
 f.pop()
 f[2].content+=';view=another;'
 assert.equal((await run()).summary.compared,0)
 f[2].content='import {label} from "tools/format";assert.equal(label(4),"3 items")'
 assert.equal((await run()).summary.different,1)
 f.shift()
 assert.equal((await run()).summary.compared,0)
})
