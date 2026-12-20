import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {isDeepStrictEqual as equal} from 'node:util'
import * as cases from './private/cases.mjs'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const results={}
const starter=new Set()
for(const arm of ['starter','plain','fast','vitest','bugsy']){
 const folder=arm==='starter'?'public':'submissions/'+arm
 const scored=JSON.parse(execFileSync(process.execPath,['private/score.mjs',resolve(folder)]))
 const pass=new Set()
 let full=0
 for(const [domain,rows] of Object.entries(cases)){
  const {run}=await import('./'+folder+'/'+domain+'.mjs')
  const {run:approved}=await import('./private/reference/'+domain+'.mjs')
  if(scored.domains[domain].passed===rows.length)full++
  for(const [i,input] of rows.entries()){
   const id=domain+'/'+i
   const ok=[0,1].every(()=>{
    const copy=structuredClone(input)
    return equal(run(copy),approved(structuredClone(input)))&&equal(input,copy)
   })
   if(ok)pass.add(id)
  }
 }
 assert.equal(pass.size,scored.passed)
 if(arm==='starter')for(const id of pass)starter.add(id)
 results[arm]={...Object.fromEntries(Object.entries(scored.domains).map(([k,v])=>[k,v.passed])),passed:scored.passed,total:scored.total,full,gained:[...pass].filter(id=>!starter.has(id)).length,regressed:[...starter].filter(id=>!pass.has(id)).length}
}
console.log(JSON.stringify(results,null,2))
