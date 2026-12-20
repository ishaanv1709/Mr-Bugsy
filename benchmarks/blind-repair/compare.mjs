import {createHash} from 'node:crypto'
import {copyFileSync,readFileSync,readdirSync,mkdtempSync,rmSync,existsSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'

const root=dirname(fileURLToPath(import.meta.url))
const path=(...parts)=>join(root,...parts)
const sha=filename=>createHash('sha256').update(readFileSync(filename)).digest('hex')
assert.equal(sha(path('private.sha256')),'2d17e53948be6954b582c08d2ad18c8db0d71c6742168a906050c4b38a1a65d1')
for(const line of readFileSync(path('private.sha256'),'utf8').trim().split(/\r?\n/)){
 const [hash,name]=line.trim().split(/\s+/)
 assert.equal(sha(path('private',name.replaceAll('\\','/'))),hash.toLowerCase())
}
const modules=['ledger','scheduling','inventory','usage']
const suites=['b1','a1','a2','b2','a3','b3']
const mutants=readdirSync(path('private','mutants')).sort()
assert.equal(mutants.length,12)
const ref=path('private','reference')
function launch(dir,script,args=[]){
 return spawnSync(process.execPath,[script,...args],{cwd:dir,timeout:12000,maxBuffer:1e6,windowsHide:true,encoding:'utf8',
 env:{PATH:process.env.PATH,SystemRoot:process.env.SystemRoot,TEMP:tmpdir(),TMP:tmpdir(),NO_COLOR:'1'}})
}
function score(solution){
 const child=launch(root,'private/score.mjs',[solution])
 if(child.status!==0)throw Error(child.stderr)
 const r=JSON.parse(child.stdout)
 assert.equal(r.total,48)
 assert.equal(Object.values(r.scenarios).flat().filter(Boolean).length,r.passed)
 return r
}
function regression(source,solution){
 const dir=mkdtempSync(join(tmpdir(),'bugsy-study-'))
 try {
  for(const name of modules)copyFileSync(join(source,name+'.mjs'),join(dir,name+'.mjs'))
  copyFileSync(join(solution,'regression.mjs'),join(dir,'regression.mjs'))
  const r=launch(dir,'regression.mjs')
  if(r.error||r.signal)return 'execution error'
  if(r.status===0)return 'pass'
  if(/AssertionError|ERR_ASSERTION/.test(r.stderr+r.stdout))return 'assertion'
  return 'other failure'
 }finally{rmSync(dir,{recursive:true,force:true})}
}
const entries=[]
for(const id of suites){
 const solution=path('submissions',id)
 const tests=score(solution)
 const own=regression(solution,solution),reference=regression(ref,solution)
 const observations=mutants.map(m=>{
  const source=path('private','mutants',m)
  const changed=modules.filter(n=>sha(join(source,n+'.mjs'))!==sha(join(ref,n+'.mjs')))
  assert.equal(changed.length,1)
  const task=changed[0]
  const outcome=regression(source,solution)
  const detected=reference==='pass'&&outcome==='assertion'
  const protectedTask=detected&&own==='pass'&&tests.scenarios[task].every(Boolean)
  return {id:m,task,outcome,detected,protectedTask}
 })
 const hashes=Object.fromEntries([...modules,'regression'].map(n=>[n,sha(join(solution,n+'.mjs'))]))
 const counts={correct:tests.passed,detected:observations.filter(x=>x.detected).length,protected:observations.filter(x=>x.protectedTask).length}
 entries.push({id,hashes,own,reference,counts,tests,observations})
 console.log(id,counts,own,reference)
}
function totals(arm){
 const rows=entries.filter(x=>x.id.startsWith(arm))
 const sum=k=>rows.reduce((n,r)=>n+r.counts[k],0)
 return {correct:sum('correct'),scenarios:48*rows.length,detected:sum('detected'),protected:sum('protected'),mutants:12*rows.length,falseAlarms:rows.filter(r=>r.reference!=='pass').length}
}
const unaided=totals('a'),assisted=totals('b')
const metric=(key,base)=>{
 const delta=100*(assisted[key]-unaided[key])/assisted[base]
 const pairs=[1,2,3].map(i=>entries.find(r=>r.id==='b'+i).counts[key]-entries.find(r=>r.id==='a'+i).counts[key])
 return {delta,pairs,wins:pairs.filter(d=>d>0).length}
}
const correctness=metric('correct','scenarios'),protection=metric('detected','mutants'),endToEnd=metric('protected','mutants')
const lift=(one,two)=>one.delta>=10&&two.delta>=-2&&one.wins>=2
const result={unaided,assisted,correctness,protection,endToEnd,substantial:lift(correctness,protection)||lift(protection,correctness)}
console.log(result)
const report={result,entries}
if(process.argv.includes('--record'))writeFileSync(path('results.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
else if(existsSync(path('results.json')))assert.deepEqual(report,JSON.parse(readFileSync(path('results.json'),'utf8')))

