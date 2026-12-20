import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {scenarios} from '../src/security/scenarios.js'
import {evaluate,suite,sourceExecution} from '../src/security/execution.js'
import {controls} from '../src/security/launch-controls.js'
test('all controls reject incorrect observations and missing coverage',()=>{
 assert.deepEqual(Object.keys(scenarios).sort(),controls.map(c=>c[0]).sort())
 const rows=Object.fromEntries(Object.entries(scenarios).map(([id,list])=>[id,list.map(()=>({value:{}}))]))
 assert.equal(evaluate({rows,suite}).summary.failed,60)
 assert.equal(evaluate({rows:{},suite}).summary.untested,60)
 assert.equal(sourceExecution([{path:'bugsy-observations.json',content:'{}'}]).untested.length,60)
})
for(const rollback of [false,true,'crash'])test('approved synthetic edit '+(rollback?'rolls back on '+rollback:'reruns every contract'),{skip:parseInt(process.versions.node)<24},t=>{
 const cwd=mkdtempSync(join(tmpdir(),'bugsy-contract-'))
 t.after(()=>rmSync(cwd,{recursive:true,force:true}))
 cpSync(resolve('examples/contracts'),cwd,{recursive:true})
 const config=join(cwd,'vercel.json'),adapter=join(cwd,'bugsy.adapter.mjs')
 const original=readFileSync(config,'utf8')
 if(rollback==='crash')writeFileSync(adapter,readFileSync(adapter,'utf8')+"\nif(JSON.parse(readFileSync(new URL('vercel.json',import.meta.url))).headers)throw Error('simulated failure')")
 else if(rollback)writeFileSync(adapter,readFileSync(adapter,'utf8')+"\nif(JSON.parse(readFileSync(new URL('vercel.json',import.meta.url))).headers)handlers['price-integrity']=()=>({totalCents:0})")
 const call=(...args)=>spawnSync(process.execPath,[resolve('bin/repair.mjs'),'contracts',cwd,'--trusted-local',...args],{cwd,encoding:'utf8',windowsHide:true,timeout:120000})
 const proposal=JSON.parse(call('--plan').stdout)
 assert.notEqual(call('--apply','stale').status,0)
 assert.equal(readFileSync(config,'utf8'),original)
 const result=call('--apply',proposal.approval)
 assert.equal(result.status,rollback?1:0,result.stderr)
 const {directory}=JSON.parse(result.stdout)
 const report=JSON.parse(readFileSync(join(cwd,directory,'report.json')))
 assert.equal(report.summary.cases,190)
 assert.equal(report.summary.passed,rollback?59:60)
 assert.equal(report.summary.corrected,rollback?0:3)
 assert.equal(report.changes[0].rolledBack,!!rollback)
 assert.equal(readFileSync(config,'utf8')===original,!!rollback)
 assert.equal(report.changes[0].attemptError,rollback==='crash')
 if(!rollback){
  const artifact=readFileSync(join(cwd,directory,'attempt.json'),'utf8')
  assert.equal(sourceExecution([{path:'bugsy-observations.json',content:artifact}]).summary.passed,60)
 }
 if(rollback===true)assert.equal(JSON.parse(readFileSync(join(cwd,directory,'rejected.json'))).summary.regressed,3)
})
