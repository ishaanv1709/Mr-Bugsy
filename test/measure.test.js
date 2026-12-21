import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import {operations} from '../src/behavior-operators.mjs'

test('only expressions in the loop body are changed',()=>{
 const changes=operations('for(let i=0;i<10;i++){const x=Math.floor(i+1)}')
 assert.deepEqual(changes.map(c=>c.from),['floor','+'])
})
test('local measurement separates incomplete, caught and surviving edits',{skip:Number(process.versions.node.split('.')[0])<24},()=>{
 const cwd=mkdtempSync(join(tmpdir(),'checks-'))
 const entry=resolve('bin/repair.mjs')
 const cmd=(...args)=>spawnSync(process.execPath,[entry,'measure',...args,'regression.mjs','price.mjs'],{cwd,encoding:'utf8',windowsHide:true})
 try{
 const source='export function price(n){if(n<0)throw Error("negative"); return n<=10 ? 4 : 7}'
 writeFileSync(join(cwd,'price.mjs'),source)
 const body="import assert from 'node:assert/strict'; import {price} from './price.mjs';"
 writeFileSync(join(cwd,'regression.mjs'),body+'assert.equal(price(0),4)')
 assert.notEqual(cmd().status,0)
 function observed(){
  const run=cmd('--approved-local-fixture')
  assert.equal(run.status,0,run.error?.message||run.stderr||'Local measurement did not finish')
  assert.ok(run.stdout.trim(),'No evidence returned by local measurement')
  return JSON.parse(run.stdout)
 }
 const first=observed()
 assert.equal(first.unknown,1)
 assert.ok(first.observations.find(x=>x.status==='unknown').reason)
 assert.equal(first.survived,1)
 writeFileSync(join(cwd,'regression.mjs'),body+'assert.equal(price(10),4)')
 assert.equal(observed().caught,1)
 writeFileSync(join(cwd,'regression.mjs'),body+'assert.equal(price(10),99)')
 assert.notEqual(cmd('--approved-local-fixture').status,0)
 assert.equal(readFileSync(join(cwd,'price.mjs'),'utf8'),source)
 }finally{rmSync(cwd,{recursive:true,force:true})}
})
