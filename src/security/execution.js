import {isDeepStrictEqual as equal} from 'node:util'
import {scenarios} from './scenarios.js'
import {controls} from './launch-controls.js'
import {createHash} from 'node:crypto'
export const suite=createHash('sha256').update(JSON.stringify(scenarios)).digest('hex')
const own=(obj,k)=>obj&&Object.hasOwn(obj,k)
function result(row,expect){
 if(!row)return {status:'untested'}
 if(row.error)return {status:'error'}
 if(!row.value||typeof row.value!=='object'||Array.isArray(row.value))return {status:'invalid'}
 const actual={},different=[],unobserved=[]
 for(const [k,v] of Object.entries(expect)){
  if(row.partial===true&&!own(row.value,k)){unobserved.push(k);continue}
  const value=row.value[k]
  if(!own(row.value,k)||!equal(value,v))different.push(k)
  // Avoid copying arbitrary strings, objects or extra application data to reports.
  actual[k]=!own(row.value,k)?'[missing]':equal(value,v)?v:typeof value==='boolean'||Number.isSafeInteger(value)?value:'[different value withheld]'
 }
 return {status:row.model?'modeled':different.length?'failed':unobserved.length?'partial':'passed',actual,different,...(unobserved.length?{unobserved}:{})}
}
export function evaluate(before,after){
 for(const set of [before,after])if(set&&set.suite!==suite)throw Error('Scenario version mismatch')
 const items=controls.map(([id,fix,verify])=>{
  const cases=scenarios[id].map(({input,expect},index)=>{
   const a=result(before?.rows?.[id]?.[index],expect)
   const b=after?result(after.rows?.[id]?.[index],expect):null
   const change=!b?'not retested':a.status==='failed'&&b.status==='passed'?'corrected':a.status==='passed'&&b.status==='failed'?'regressed':a.status===b.status?'unchanged':'coverage changed'
   return {number:index+1,input,expected:expect,before:a,after:b,change}
  })
  const statuses=cases.map(c=>(c.after??c.before).status)
  const status=statuses.includes('failed')?'failed':statuses.every(s=>s==='passed')?'passed':statuses.every(s=>s==='untested')?'untested':'incomplete'
  return {id,status,cases,fix,verify}
 })
 const all=items.flatMap(i=>i.cases)
 return {suite,scope:'Synthetic adapter checks only. No production assurance.',items,
 summary:{controls:items.length,cases:all.length,passed:items.filter(i=>i.status==='passed').length,
 failed:items.filter(i=>i.status==='failed').length,untested:items.filter(i=>i.status==='untested').length,
 incomplete:items.filter(i=>i.status==='incomplete').length,
 corrected:all.filter(c=>c.change==='corrected').length,regressed:all.filter(c=>c.change==='regressed').length}}
}
export function sourceExecution(files){
 const artifact=files.find(f=>f.path==='bugsy-observations.json')
 if(!artifact)return {origin:'no recorded tests',suite,controls:Object.keys(scenarios).length,untested:Object.keys(scenarios),next:'Run mr-bugsy-repair contracts on a trusted local adapter and include bugsy-observations.json.'}
 try{
  const report=evaluate(JSON.parse(artifact.content))
  return {origin:'Repository-provided observations, not independently executed',...report}
 }catch{return {origin:'Invalid or outdated observations',suite,untested:Object.keys(scenarios)}}
}
