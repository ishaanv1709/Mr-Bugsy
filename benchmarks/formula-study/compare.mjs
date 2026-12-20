import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const {sha256}=JSON.parse(readFileSync('manifest.json'))
for(const [file,hash] of Object.entries(sha256))assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),hash,file)
function score(folder){
 const domains=JSON.parse(execFileSync(process.execPath,['private/score.mjs',resolve(folder)]))
 const pass=new Set(), missed=new Set()
 let total=0
 for(const [name,{passed,failed,cases,failedCases}] of Object.entries(domains)){
   total+=cases
   for(const id of passed)pass.add(name+'/'+id)
   for(const [id,{indices}] of Object.entries(failed))for(const i of indices)missed.add(name+'/'+id+'/'+i)
   assert.equal(passed.length+Object.keys(failed).length,15)
   assert.equal(Object.values(failed).reduce((n,r)=>n+r.indices.length,0),failedCases)
 }
 assert.equal(total,5400)
 return {pass,missed,total}
}
const base=score('public')
const arms=['plain','fast','vitest','bugsy']
const result={starter:{full:base.pass.size,exact:base.total-base.missed.size},arms:{}}
for(const arm of arms){
 const runs=[]
 for(const i of [1,2,3]){
   const {pass,missed,total}=score('submissions/'+arm+i)
   runs.push({full:pass.size,exact:total-missed.size,newFull:[...pass].filter(x=>!base.pass.has(x)).length,regressed:[...missed].filter(x=>!base.missed.has(x)).length,
   failures:[...new Set([...missed].map(s=>s.split('/').slice(0,2).join('/')))]})
 }
 result.arms[arm]={runs,...Object.fromEntries(['full','exact','newFull','regressed'].map(k=>[k,runs.reduce((n,r)=>n+r[k],0)]))}
}
const b=result.arms.bugsy
result.comparisons=arms.slice(0,3).map(arm=>{
 const other=result.arms[arm]
 const rounds=other.runs.map((r,i)=>Math.sign(b.runs[i].full-r.full))
 return {arm,rounds,win:b.full>other.full&&b.exact>other.exact&&b.regressed<=other.regressed&&rounds.filter(x=>x>0).length>=2}
})
result.win=result.comparisons.every(c=>c.win)
console.log(JSON.stringify(result,null,2))
