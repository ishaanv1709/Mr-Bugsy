import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {compile,reconcile} from '../src/reconcile.js'
import {runLocal} from '../src/reconcile-runner.js'
import {compareCaptures} from '../src/repair-captures.js'

test('mixed histories keep dissenting cases and collapse extra transitions',()=>{
 const source='export function run(x){return {saved:x.events.includes("buy")?"open":"empty"}}'
 const seeds=[{events:['visit','buy','visit']}]
 const result=reconcile({source,seeds,count:0,oracle:compile(source.replace('"open"','"closed"'))})
 assert.deepEqual(result.report.examples[0].input.events,['buy'])
 assert.equal(result.report.matched,0)
 assert.equal(result.report.examples[0].expected.saved,'closed')
 assert.equal(seeds[0].events.length,3)
})
test('one repair may not sacrifice an already passing case',()=>{
 const source='export function run(x){return Math.floor(x.n)}'
 const seeds=[{n:1.8},{n:2.8},{n:3.8}]
 const r=reconcile({source,seeds,count:0,oracle:()=>['2','3','3']})
 assert.equal(r.report.initial,1)
 assert.equal(r.source,source)
 assert.equal(r.report.changes.length,0)
})
test('MCP groups by differing path and picks the shortest captured input',()=>{
 const values=[{items:[3,4]},{items:[3]}].map(input=>({input,approved:{ok:true},current:{ok:false}}))
 const c=compareCaptures([...values,{input:{},approved:{a:1,b:2},current:{b:2,a:1}}])
 assert.equal(c.checked,3)
 assert.equal(c.mismatches,2)
 assert.deepEqual(c.groups,[{paths:['$["ok"]'],count:2,smallest:1}])
 assert.match(c.regression,/deepStrictEqual/)
})
test('no execution without adjacent approved fixtures',()=>{
 assert.throws(()=>runLocal(['../x.mjs','a.mjs','seeds.json']),/adjacent|Node 24/)
 assert.throws(()=>reconcile({seeds:[]}),/examples/)
})
test('CLI exports a passing independent suite and leaves its inputs unchanged',{skip:Number(process.versions.node.split('.')[0])<24},()=>{
 const cwd=mkdtempSync(join(tmpdir(),'bugsy-review-test-'))
 try{
  const files=['current.mjs','approved.mjs','seeds.json','normalize.mjs']
  for(const f of files) writeFileSync(join(cwd,f),readFileSync(join('examples/reconcile',f)))
  const execute=(...args)=>execFileSync(process.execPath,args,{cwd,encoding:'utf8',timeout:55000})
  const result=JSON.parse(execute(resolve('bin/repair.mjs'),'reconcile','--approved-local-fixture',...files))
  assert.ok(result.initial<result.checked)
  assert.equal(result.checked,result.matched)
  assert.match(execute(join(result.directory,'regression.mjs')),/checks passed/)
  assert.deepEqual(readFileSync(join(cwd,files[0])),readFileSync(join('examples/reconcile',files[0])))
 }finally{rmSync(cwd,{recursive:true,force:true})}
})
