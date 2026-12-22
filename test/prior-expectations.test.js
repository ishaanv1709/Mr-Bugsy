import test from 'node:test'
import assert from 'node:assert/strict'
import {parentSources,pairedExamples,renderPair} from '../src/regression-pair.js'
import {applyRevision} from '../src/prior-expectations.js'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
const make=(fee,expected)=>[{path:'bill.ts',content:'export function total(x:number){return x+'+fee+'}'},{path:'bill.test.ts',content:"import {total} from './bill';expect(total(10)).toBe("+expected+")"}]
const original=make(2,12)
const changed=make(4,14)
test('both suites pass on their own revisions but the old expectation broke',async()=>{
 const pair=await pairedExamples(changed,{parent:[original[0],changed[1]],historical:original,testChanges:['bill.test.ts'],revision:'base'})
 assert.equal(pair.counts.recovered,0)
 assert.equal(pair.counts['changed expectation'],1)
 assert.equal(pair.priorExpectations.regressed,1,JSON.stringify(pair))
 assert.match(renderPair(pair),/12 → 14/)
 const report={}
 applyRevision(report,pair)
 assert.equal(report.decision,'Hold for review')
})
test('a tracked test deletion stays visible even with no current test file',async()=>{
 const root=mkdtempSync(join(tmpdir(),'revision-'))
 const git=(...args)=>execFileSync('git',['-C',root,'-c','user.name=Fixture','-c','user.email=fixture@example.invalid',...args])
 git('init','-q')
 for(const f of original)writeFileSync(join(root,f.path),f.content)
 git('add','bill.ts','bill.test.ts')
 git('commit','-qm','before')
 git('rm','-q','bill.test.ts')
 writeFileSync(join(root,'bill.ts'),changed[0].content)
 git('commit','-qam','after')
 const files=[changed[0]]
 const pair=await pairedExamples(files,parentSources(root,files))
 assert.equal(pair.priorExpectations.regressed,1)
 assert.equal(pair.counts.recovered,0)
})
test('loss of a function is never a recovery',async()=>{
 const other=[{path:'bill.ts',content:'export function subtotal(){return 14}'}]
 const p=await pairedExamples(other,{parent:[original[0]],historical:original,testChanges:['bill.test.ts'],revision:'old'})
 assert.equal(p.priorExpectations.unverified,1)
 assert.equal(p.priorExpectations.regressed,0)
})
test('same caller gets a different result from a changed dependency',async()=>{
 const files=make(2,12)
 files[0].content="import {fee} from './config';export function total(x){return x+fee}"
 const v=n=>[...files,{path:'config.ts',content:'export const fee='+n}]
 const p=await pairedExamples(v(3),{parent:v(2),revision:'old'})
 assert.equal(p.counts.regressed,1,JSON.stringify(p))
})
