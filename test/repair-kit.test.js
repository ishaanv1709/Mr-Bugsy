import {test} from 'node:test'
import assert from 'node:assert/strict'
import {compileSuite,exercise,repairPlan} from '../src/repair-kit.js'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
function run({events}){
 const log=[],ids=new Set()
 let count=0
 for(const [id,,action] of events.sort((a,b)=>a[1]-b[1])){
  if(ids.has(id))continue
  ids.add(id)
  if(action==='add')count++
  log.push([id,action==='add'?'ok':'rejected'])
 }
 return {log,count}
}
const spec={name:'item counter',module:'count.mjs',input:{events:[['z',2,'add'],['a',1,'add'],['b',1,'bad']]},expect:{count:2},checkpoints:[[1,{count:1}]],relations:['firstWins','timeOrder','orderedLog','deterministic','prefixLog','atomicRejection'],rejections:['rejected']}
test('fresh objects, same-time rejection and duplicate handling',()=>{
 assert.ok(exercise(run,spec,assert)>10)
 assert.equal(spec.input.events[0][0],'z')
 assert.throws(()=>exercise(x=>({...run(x),count:x.events.length}),spec,assert))
 assert.throws(()=>exercise(x=>({...run(x),count:x.events.length>3?3:run(x).count}),spec,assert))
})
test('standalone test executes without dependencies',()=>{
 const dir=mkdtempSync(join(tmpdir(),'repair-'))
 try{
 writeFileSync(join(dir,'count.mjs'),'export '+run.toString())
 writeFileSync(join(dir,'test.mjs'),compileSuite([spec]).code)
 assert.match(execFileSync(process.execPath,['test.mjs'],{cwd:dir,encoding:'utf8'}),/traces passed/)
 }finally{rmSync(dir,{recursive:true,force:true})}
})
test('planning includes grounded line references and rejects unexpected inputs',()=>{
 const p=repairPlan('Product description\nReturn unused credit after refund.')
 assert.deepEqual(p.checks.find(c=>c.topic==='Conservation').lines,[2])
 assert.throws(()=>compileSuite([{...spec,module:'../bad.js'}]))
 assert.throws(()=>compileSuite([{...spec,relations:['unsupported']}]))
})
