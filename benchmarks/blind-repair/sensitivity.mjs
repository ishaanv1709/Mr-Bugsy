import {readFileSync,copyFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {operations} from './operators.mjs'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import assert from 'node:assert/strict'
const dir=dirname(fileURLToPath(import.meta.url))
const modules=['ledger','scheduling','inventory','usage']
const ids=['a1','a2','a3','b1','b2','b3']
const run=promisify(execFile)
const candidates=[]
for(const task of modules){
 const source=readFileSync(join(dir,'private/reference',task+'.mjs'),'utf8')
 for(const edit of operations(source))candidates.push({task,...edit})
}
const capture=async(cwd,entry)=>{
 try{
 const {stdout}=await run(process.execPath,[entry],{cwd,timeout:3000,windowsHide:true,encoding:'utf8',maxBuffer:500000})
 return stdout.trim()||'pass'
 }catch(e){return e.code===1&&/ERR_ASSERTION|AssertionError/.test(e.stderr)?'assertion':'error'}
}
const outcomes=[]
let idx=0
async function worker(){
 const cwd=mkdtempSync(join(tmpdir(),'sensitivity-'))
 try{
  for(const id of ids)copyFileSync(join(dir,'submissions',id,'regression.mjs'),join(cwd,id+'.mjs'))
  while(idx<candidates.length){
   const i=idx++
   const {task,code,...edit}=candidates[i]
   for(const m of modules)copyFileSync(join(dir,'private/reference',m+'.mjs'),join(cwd,m+'.mjs'))
   writeFileSync(join(cwd,task+'.mjs'),code)
   writeFileSync(join(cwd,'check.mjs'),"import {cases} from "+JSON.stringify(pathToFileURL(join(dir,'private/cases.mjs')).href)+"\nimport {run} from './"+task+".mjs'\nimport {createHash} from 'node:crypto'\nconst results=cases."+task+".map(x=>run(structuredClone(x))); console.log(createHash('sha256').update(JSON.stringify(results)).digest('hex'))")
   const observed=await capture(cwd,'check.mjs')
   const row={task,...edit,observed}
   outcomes[i]=row
   if(!/^[0-9a-f]{64}$/.test(observed))continue
   const outputs=JSON.parse(readFileSync(join(dir,'private/gold.json'),'utf8'))[task]
   const {createHash}=await import('node:crypto')
   if(createHash('sha256').update(JSON.stringify(outputs)).digest('hex')===observed){row.unchanged=true;continue}
   row.outcomes={}
   for(const id of ids){
    const result=await capture(cwd,id+'.mjs')
    row.outcomes[id]=['assertion','error'].includes(result)?result:'pass'
   }
  }
 }finally{rmSync(cwd,{recursive:true,force:true})}
}
await Promise.all(Array.from({length:4},worker))
const seen=new Set()
const scored=outcomes.filter(o=>{
 if(!o.outcomes||seen.has(o.task+o.observed))return false
 seen.add(o.task+o.observed);return true
})
const summary={total:outcomes.length,distinct:scored.length,caught:Object.fromEntries(ids.map(id=>[id,scored.filter(o=>o.outcomes[id]==='assertion').length])),errors:scored.flatMap(o=>Object.values(o.outcomes)).filter(x=>x==='error').length}
console.log(summary)
const report={summary,outcomes}
if(process.argv.includes('--record'))writeFileSync(join(dir,'sensitivity.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
else assert.deepEqual(report,JSON.parse(readFileSync(join(dir,'sensitivity.json'))))

