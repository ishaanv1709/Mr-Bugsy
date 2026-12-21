import test from 'node:test'
import assert from 'node:assert/strict'
import {projectExamples} from '../src/project-examples.js'
import {execFileSync,spawnSync} from 'node:child_process'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {symlinkSync,readFileSync,writeFileSync,rmSync,mkdtempSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {sourceFromGithub} from '../core.js'
import {bindings} from '../src/security/auto-bind.js'
import {evaluate,suite} from '../src/security/execution.js'
import {customerChecks} from '../src/customer-checks.js'
const fixture=t=>{
 const root=mkdtempSync(join(tmpdir(),'project-examples-'))
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 return root
}
const files=[{path:'prices.mjs',content:'export default n=>n*2'},{path:'prices.test.mjs',content:"import quote from './prices.mjs'; assert.equal(quote(3),6);expect(quote(1)).toBe(2); t.is(quote(1),2); assert.equal(quote(unknown()),0)"}]
test('lifting calls accepts literal examples, skips executable arguments and deduplicates',()=>{
 const r=projectExamples(files)
 assert.equal(r.count,2)
 assert.equal(r.skipped,1)
 assert.equal(projectExamples(files.slice(1)).count,0)
})
test('local trusted examples execute only after opt-in and distinguish a broken expectation',{skip:parseInt(process.versions.node)<24},t=>{
 const root=fixture(t),p=join(root,'shop')
 mkdirSync(p)
 for(const f of files)writeFileSync(join(p,f.path),f.content)
 const entry=process.platform==='win32'?p:join(root,'linked-shop')
 if(entry!==p)symlinkSync(p,entry,'dir')
 const run=(...args)=>{
  const r=spawnSync(process.execPath,[resolve('bin/review.mjs'),entry,...args],{cwd:root,windowsHide:true,encoding:'utf8'})
  const dir=r.stdout.trim().split('Full review saved to ').at(-1)
  assert.ok(dir,r.stderr)
  return {status:r.status,...JSON.parse(readFileSync(join(dir,'report.json')))}
 }
 assert.equal(run().examplesRun,undefined)
 const first=run('--trusted-examples')
 assert.equal(first.status,0,JSON.stringify(first.examplesRun))
 writeFileSync(join(p,'prices.mjs'),'export default n=>n*3')
 const broken=run('--trusted-examples')
 assert.equal(broken.status,1)
 assert.equal(broken.examplesRun.filter(r=>r.status==='different').length,2)
})
test('private TSX decimal arithmetic is a model only',()=>{
 const sample=[{path:'cart.tsx',content:'function line(quantity:number,price:string){return (Number(price)*quantity).toString()}'}]
 assert.equal(bindings(sample).modeled,1)
 assert.ok(customerChecks(sample).summary.different)
 assert.equal(evaluate({suite,rows:{'price-integrity':[{value:{totalCents:1599},model:true}]}}).summary.passed,0)
})
test('GitHub import transport uses revision history with no checked-out code execution',async t=>{
 const root=fixture(t)
 const git=(...args)=>execFileSync('git',args,{cwd:root,windowsHide:true,encoding:'utf8'}).trim()
 git('init','--quiet')
 for(const rate of [5,8]){
  writeFileSync(join(root,'prices.js'),'throw Error("never import"); export const fee=units=>units*'+rate)
  git('add','prices.js')
  git('-c','user.name=Tester','-c','user.email=test@example.invalid','-c','commit.gpgsign=false','commit','-qm','price')
 }
 const url='https://github.com/test-owner/shop'
 Object.assign(process.env,{GIT_ALLOW_PROTOCOL:'file',GIT_CONFIG_COUNT:'1',GIT_CONFIG_KEY_0:'url.'+pathToFileURL(root).href+'.insteadOf',GIT_CONFIG_VALUE_0:url})
 const repo=await sourceFromGithub(url,{depth:2})
 assert.equal(repo.rewind.changes[0].input.units,1)
 assert.deepEqual(repo.rewind.changes[0].values,[5,8])
})
