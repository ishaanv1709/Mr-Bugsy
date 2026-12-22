import {test} from 'node:test'
import assert from 'node:assert/strict'
import {replayExamples} from '../src/example-replay.js'
import {projectExamples} from '../src/project-examples.js'
const demo=(test,helper="exports.load=function(id){assert.notEqual(id,'ignored');return require(`../../src/${id}`)}")=>[
 {path:'app/tests/lib/modules.cjs',content:helper},
 {path:'app/src/amount.ts',content:"export function twice(x){return x*2}"},
 {path:'app/tests/total.test.cjs',content:"const assert=require('node:assert/strict'); const {load:fromApp}=require('./lib/modules.cjs');"+test}]
test('direct and wrapped module imports replay original functions and deduplicate',async()=>{
 const files=demo("const amount=fromApp('amount');const {twice:twiceDirect}=require('../src/amount');assert.equal(amount.twice(2),4);assert.equal(twiceDirect(2),4);assert.equal(twiceDirect(3),6)")
 const r=await replayExamples(files,{browser:false})
 assert.equal(r.summary.consistent,2)
 files[1].content=files[1].content.replace('x*2','x*3')
 assert.equal((await replayExamples(files,{browser:false})).summary.different,2)
})
test('dynamic and side-effecting loader bodies are never evaluated',()=>{
 for(const h of ["exports.load=function(id){throw Error();return require(`../../src/${id}`)}","exports.load=function(id){return require(path(id))}","exports.load=function(id){assert.notEqual(id,'amount');return require(`../../src/${id}`)}"]){
  assert.equal(projectExamples(demo("const amount=fromApp('amount');assert.equal(amount.twice(2),4)",h),true).count,0)
 }
})
test('shadowed names and ambiguous file extensions stay unlinked',()=>{
 const files=demo("const amount=fromApp('amount');function check(amount){assert.equal(amount.twice(2),4)}")
 assert.equal(projectExamples(files,true).count,0)
 files[2].content+=';assert.equal(amount.twice(3),6)'
 files.push({...files[1],path:'app/src/amount.js'})
 assert.equal(projectExamples(files,true).count,0)
})
