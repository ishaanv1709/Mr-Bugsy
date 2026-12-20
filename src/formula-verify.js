import {readFileSync,lstatSync} from 'node:fs'
import {repairFormula} from './formula-repair.js'
import {isDeepStrictEqual} from 'node:util'

export function verifyFormulas(original,candidates,validation){
 if(!Array.isArray(original)||!original.length||original.length>100||!Array.isArray(validation)||!Array.isArray(candidates)||
   original.length!==candidates.length||original.length!==validation.length||new Set(original.map(r=>r.id)).size!==original.length)
   throw Error('Expected matching nonempty catalogs, unique IDs and validation data')
 const holdout=new Map(validation.map(r=>[r.id,r.examples]))
 const totals={formulas:original.length,changed:0,passing:0,training:0,validation:0,regressions:0,overlap:0}
 const items=original.map((before,i)=>{
   const after=candidates[i]
   if(!isDeepStrictEqual(before,{...after,formula:before.formula})||typeof before.id!=='string'||!holdout.has(before.id))throw Error('Changed metadata or missing validation set')
   const fresh=holdout.get(before.id)
   const score=(r,examples)=>repairFormula({...r,examples},{depth:0})
   const sample=score(after,before.examples)
   const checked=score(after,fresh)
   const key=x=>JSON.stringify(Object.entries(x.input).sort(([a],[b])=>a.localeCompare(b)))
   const seen=new Set(before.examples.map(key))
   let overlap=0
   for(const row of fresh){
     const value=key(row)
     if(seen.has(value))overlap++
     seen.add(value)
   }
   let regressions=0
   const tests=[...before.examples,...fresh]
   const failed=sample.total-sample.initial+checked.total-checked.initial
   if(failed)for(const e of tests)if(!score(after,[e]).initial&&score(before,[e]).initial)regressions++
   totals.training+=sample.total
   totals.validation+=checked.total
   totals.overlap+=overlap
   totals.regressions+=regressions
   if(before.formula!==after.formula)totals.changed++
   if(!failed&&!overlap)totals.passing++
   return {id:before.id,failed,regressions,overlap,examples:sample.misses,validation:checked.misses}
 })
 return {passed:totals.formulas===totals.passing,totals,issues:items.filter(r=>r.failed||r.overlap)}
}
export function verifyFiles(paths){
 if(paths.length!==3)throw Error('Use verify-formulas catalog.json candidate.json validation.json')
 return verifyFormulas(...paths.map(path=>{
   const stat=lstatSync(path)
   if(!stat.isFile()||stat.size>4194304)throw Error('Expected a regular JSON file up to 4 MiB')
   return JSON.parse(readFileSync(path,'utf8'))
 }))
}
