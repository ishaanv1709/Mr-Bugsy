import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {createRequire} from 'node:module'
import {spawnSync} from 'node:child_process'
import {testReceipts} from '../src/test-receipts.js'
import {regressionSuite,releaseReview} from '../src/release-review.js'
const execute=(cwd,args,input)=>spawnSync(process.execPath,args,{cwd,encoding:'utf8',input,timeout:30000,windowsHide:true})
const data=(cases)=>({startTime:Date.now()-10,numFailedTests:cases.filter(t=>t.status==='failed').length,numTotalTests:cases.length,testResults:[{name:'app.test.ts',assertionResults:cases}]})
const read=obj=>testReceipts([{path:'vitest-results.json',content:JSON.stringify(obj)}])
test('ten thousand recorded cases with an equal-count substitution, skipped case and repaired version',async()=>{
 const source=mkdtempSync(join(tmpdir(),'bugsy-ci-'))
 const rows=Array.from({length:10000},(_,i)=>({fullName:'private-title-'+i,status:'passed'}))
 const save=()=>writeFileSync(join(source,'jest-results.json'),JSON.stringify(data(rows)))
 rows.at(-1).status='failed'
 save()
 const report=await releaseReview({source})
 const ci=report.results.review_business_rules.ci
 assert.equal(ci.cases,10000)
 assert.equal(ci.failed,1)
 assert.equal(ci.passed,9999)
 assert.ok(!JSON.stringify(report).includes('private-title-'))
 assert.equal(report.findings[0].certainty,'recorded mismatch')
 const {script}=await regressionSuite({source,source_type:'folder'})
 const run=()=>execute(source,['--input-type=module','-'],script)
 rows.at(-1).status='skipped'
 save()
 assert.match(run().stderr,/Unresolved CI outcomes/)
 rows.at(-1).status='passed'
 rows.at(-1).fullName='replacement'
 save()
 assert.match(run().stderr,/inventory changed/)
 rows.at(-1).fullName='private-title-9999'
 rows.reverse()
 save()
 const after=run()
 assert.equal(after.status,0,after.stderr)
})
test('incomplete, stale, contradictory and duplicate results cannot verify a fix',()=>{
 const a={fullName:'save work',status:'passed'},v=data([a])
 assert.equal(read(v).status,'recorded pass')
 for(const invalid of [data([a,a]),data([]),{...v,startTime:0},{...v,numTotalTests:15},{...v,numFailedTests:1},{...v,success:false},data([{...a,status:'unknown'}])])assert.equal(read(invalid).status,'incomplete')
})
test('actual Playwright JSON records a failed assertion then a successful retest',async()=>{
 const source=mkdtempSync(join(tmpdir(),'bugsy-pw-'))
 const require=createRequire(import.meta.url)
 const cli=join(dirname(require.resolve('playwright/package.json')),'cli.js')
 for(const correct of [false,true]){
  const code="const {test,expect}=require("+JSON.stringify(require.resolve('playwright/test'))+");test('invoice sum',()=>expect(2+2).toBe("+(correct?4:5)+"))"
  writeFileSync(join(source,'price.spec.cjs'),code)
  const result=execute(source,[cli,'test','--reporter=json','--workers=1'])
  assert.equal(result.status,correct?0:1,result.stderr)
  const parsed=JSON.parse(result.stdout)
  assert.equal(parsed.stats.unexpected,correct?0:1)
  writeFileSync(join(source,'playwright-report.json'),result.stdout)
  const {results}=await releaseReview({source})
  assert.equal(results.review_business_rules.ci.status,correct?'recorded pass':'failed')
 }
})
