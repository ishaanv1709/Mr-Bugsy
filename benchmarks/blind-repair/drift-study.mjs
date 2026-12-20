import {createHash} from 'node:crypto'
import {mkdirSync,realpathSync,mkdtempSync,readFileSync,writeFileSync,copyFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync,execFile} from 'node:child_process'
import {promisify} from 'node:util'
import assert from 'node:assert/strict'
const root=dirname(fileURLToPath(import.meta.url))
const path=(...parts)=>join(root,...parts)
const suite=JSON.parse(readFileSync(path('guards.json')))
const hash=f=>createHash('sha256').update(readFileSync(f)).digest('hex')
const tasks=['ledger','scheduling','inventory','usage'].map(k=>k+'.mjs')
const temp=mkdtempSync(join(realpathSync.native(tmpdir()),'bugsy-study-'))
process.once('exit',()=>rmSync(temp,{recursive:true,force:true}))
const drift=join(temp,'drift')
mkdirSync(drift)
mkdirSync(join(temp,'private/reference'),{recursive:true})
for(const name of tasks)copyFileSync(path('private/reference',name),join(temp,'private/reference',name))
for(const file of ['build.mjs','freeze.json'])copyFileSync(path('drift',file),join(drift,file))
// The portability fix canonicalizes the temporary directory without changing generation.
const frozen=readFileSync(path('../../src/guard.js'),'utf8').replace('realpathSync,mkdtempSync,','mkdtempSync,').replace('join(realpathSync.native(tmpdir()),','join(tmpdir(),')
assert.equal(createHash('sha256').update(frozen).digest('hex'),suite.generator,'Use the frozen generator')
execFileSync(process.execPath,[join(drift,'build.mjs')])
for(const [p,h] of Object.entries(JSON.parse(readFileSync(join(drift,'freeze.json')))))assert.equal(hash(join(drift,p)),h)
const cases=JSON.parse(readFileSync(join(drift,'manifest.json')))
const ref=path('private/reference')
const run=promisify(execFile)
async function check(dir,file){
 try{
  await run(process.execPath,['--permission','--allow-fs-read='+dir,file],{cwd:dir,windowsHide:true,timeout:15000,maxBuffer:1e6,env:{SystemRoot:process.env.SystemRoot,NO_COLOR:'1'}})
  return 'pass'
 }catch(e){return e.code===1&&/AssertionError|ERR_ASSERTION/.test(e.stderr)?'assertion':'error'}
}
async function study({id,guard,rows}){
 const dir=mkdtempSync(join(realpathSync.native(tmpdir()),'guard-run-'))
 try{
  copyFileSync(path('submissions',id,'regression.mjs'),join(dir,'regression.mjs'))
  function install(source){for(const file of tasks)copyFileSync(join(source,file),join(dir,file))}
  install(ref)
  execFileSync(process.execPath,[path('../../bin/repair.mjs'),'protect','--approved-local-fixture','regression.mjs',...tasks],{cwd:dir,windowsHide:true})
  assert.equal(hash(join(dir,'bugsy-guard.mjs')),guard)
  install(path('submissions',id))
  assert.equal(await check(dir,'regression.mjs'),'pass')
  assert.equal(await check(dir,'bugsy-guard.mjs'),'pass')
  const observed=[]
  for(const c of cases){
   install(join(drift,'generated',c.id))
   const baseline=await check(dir,'regression.mjs')
   const extra=await check(dir,'bugsy-guard.mjs')
   observed.push({...c,baseline,extra,original:baseline==='assertion',combined:baseline==='assertion'||extra==='assertion'})
  }
  const count=fn=>observed.filter(fn).length
  const summary={id,rows,total:count(x=>x.changed),baseline:count(x=>x.changed&&x.original),withGuard:count(x=>x.changed&&x.combined),neutral:count(x=>!x.changed),falseBaseline:count(x=>!x.changed&&x.original),falseCombined:count(x=>!x.changed&&x.combined),errors:count(x=>x.baseline==='error'||x.extra==='error')}
  console.log(summary)
  return {summary,observed}
 }finally{rmSync(dir,{recursive:true,force:true})}
}
const start=performance.now()
const entries=await Promise.all(suite.files.map(study))
const sum=k=>entries.reduce((n,e)=>n+e.summary[k],0)
const delta=100*(sum('withGuard')-sum('baseline'))/sum('total')
const wins=entries.filter(e=>e.summary.withGuard>e.summary.baseline).length
const summary={baseline:sum('baseline'),withGuard:sum('withGuard'),total:sum('total'),delta,wins,neutral:sum('neutral'),falseBaseline:sum('falseBaseline'),falseCombined:sum('falseCombined'),errors:sum('errors'),substantial:delta>=10&&wins>=2&&!sum('falseCombined')&&!sum('errors')}
console.log(summary,'seconds',(performance.now()-start)/1000)
const result={summary,entries}
if(process.argv.includes('--record'))writeFileSync(path('drift-results.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
else assert.deepEqual(result,JSON.parse(readFileSync(path('drift-results.json'))))

