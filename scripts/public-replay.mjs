import {execFileSync} from 'node:child_process'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {filesFromFolder} from '../core.js'
import {compareFrames,verifyGuard} from '../src/rewind.js'
import {customerChecks} from '../src/customer-checks.js'
import {bindings} from '../src/security/auto-bind.js'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const targets=[["medusajs/nextjs-starter-medusa","d025e1b853ce399cdd1727701f326193a2c946bf","88ae4803764b4a25cdacf4298091b0843d130f50"],["sindresorhus/p-retry","00a53aa17b0e42253b2c4040b2937bcb2f894f4c","4100a6db08976cfdeea52eacb881277805249881"],["sindresorhus/p-retry","4a2fb437465d2d75870cb71e7ba18558c29a60a7","127e14ef77ddb49c32615cbfd45d5584bdcdaae0"]]
const fetchMode=process.argv[2]==='--fetch'
const root=fetchMode?mkdtempSync(join(tmpdir(),'bugsy-public-')):resolve(process.argv[2]||'.migration-runs/public17')
const stored=JSON.parse(readFileSync('benchmarks/public-replay.json'))
const baseline=fetchMode?{}:JSON.parse(readFileSync(join(root,'baseline.json')))
const results=[]
for(const [i,[project,from,to]] of targets.entries()){
 const frames=[],runs=[]
 for(const [j,revision] of [from,to].entries()){
  const key=''+i+j
  if(fetchMode){
   const directory=join(root,key+'src')
   const git=(...args)=>execFileSync('git',args,{timeout:90000,windowsHide:true,stdio:'pipe',env:{...process.env,GIT_TERMINAL_PROMPT:'0'}})
   git('init','-q',directory)
   git('-C',directory,'fetch','--depth=1','https://github.com/'+project+'.git',revision)
   git('-C',directory,'-c','core.autocrlf=false','checkout','-q','--detach',revision)
   baseline[key]=stored.results[i].runs[j].baseline
  }
  const files=await filesFromFolder(join(root,key+'src'))
  assert.equal(files.length,baseline[key].files)
  assert.equal(files.coverage.truncated,false)
  const digest=createHash('sha256').update(JSON.stringify(files.map(f=>[f.path,f.content.replaceAll('\r\n','\n')]).sort(([a],[b])=>a<b?-1:a>b?1:0))).digest('hex')
  if(fetchMode)assert.equal(digest,stored.results[i].runs[j].digest)
  const model=customerChecks(files)
  const {matched,ambiguous,partial,unmatched}=bindings(files)
  runs.push({revision,digest,baseline:baseline[key],catalog:{matched,partial,ambiguous,unmatched},sourceExamples:model.summary,disagreements:model.checks.filter(c=>c.status==='different')})
  frames.push({revision,files})
 }
 const delta=compareFrames(frames)
 const proof=delta.changes.filter(c=>c.name===(i===0?'localized navigation':'retry delay')&&c.classification==='matches example')
 assert.equal(proof.length,i===1?2:1)
 for(const c of proof){
  const guard={...c.guard,expected:c.expected}
  assert.equal(verifyGuard(frames[0].files,guard).status,'different')
  assert.equal(verifyGuard(frames[1].files,guard).status,'consistent')
 }
 const row={project,runs,compared:delta.compared,correctedExamples:proof.length,changes:delta.changes}
 console.log(project,from.slice(0,8),runs.map(r=>r.sourceExamples),row.correctedExamples)
 results.push(row)
}
const report={scope:'Retrospective source-model replay on selected published changes. No upstream code or deployments executed. No prevalence or overall recall estimate.',results}
if(fetchMode)console.log('Verified snapshots in '+root)
else writeFileSync(process.argv[3]||'benchmarks/public-replay.json',JSON.stringify(report,null,2)+'\n')
