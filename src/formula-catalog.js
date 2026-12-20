import {repairFormula} from './formula-repair.js'
import {readFileSync,lstatSync,mkdtempSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

function read(path){
 const stat=lstatSync(path)
 if(!stat.isFile()||stat.size>4194304)throw Error('Expected a regular JSON file up to 4 MiB')
 return JSON.parse(readFileSync(path,'utf8'))
}
function validate(rows){
 if(!Array.isArray(rows)||!rows.length||rows.length>100||rows.some(r=>!r||typeof r.id!=='string'||!r.id||r.id.length>128)||new Set(rows.map(r=>r.id)).size!==rows.length)
   throw Error('Expected 1–100 unique calculation IDs')
}
function check(row,examples){
 return repairFormula({...row,examples},{depth:0})
}
export function formulaCatalog(rows,validation,options){
 validate(rows)
 const details=rows.map(r=>{
   const distinct=new Set(r.examples.map(({input})=>JSON.stringify(Object.entries(input).sort(([a],[b])=>a.localeCompare(b)))))
   const result=repairFormula(r,options)
   if(distinct.size<3&&result.status==='candidate'){
     result.candidate=r.formula
     result.status='pending'
     result.reason='Need at least three distinct inputs'
   }
   return result
 })
 const candidates=rows.map((r,i)=>({...r,formula:details[i].candidate}))
 const summary={formulas:rows.length,unchanged:0,proposed:0,pending:0,questions:0,checks:0,before:0,after:0}
 for(const [i,r] of details.entries()){
   summary[r.status==='candidate'?'proposed':r.status]++
   if(r.question)summary.questions++
   summary.checks+=r.total
   summary.before+=r.initial
   summary.after+=check(candidates[i],rows[i].examples).initial
 }
 if(validation){
   validate(validation)
   const holdout=new Map(validation.map(r=>[r.id,r.examples]))
   if(holdout.size!==rows.length||rows.some(r=>!holdout.has(r.id)))throw Error('Validation must cover exactly the input IDs')
   const stats={total:0,before:0,after:0,regressed:0}
   for(const [i,r] of rows.entries()){
     const examples=holdout.get(r.id)
     const prior=check(r,examples)
     const next=check(candidates[i],examples)
     let regressed=0
     if(prior.initial&&next.initial<next.total){
       for(const e of examples)if(check(r,[e]).initial&&!check(candidates[i],[e]).initial)regressed++
     }
     details[i].validation={before:prior.initial,after:next.initial,total:next.total,regressed,misses:next.misses}
     stats.total+=next.total
     stats.before+=prior.initial
     stats.after+=next.initial
     stats.regressed+=regressed
   }
   summary.validation=stats
 }
 return {summary,details,candidates}
}

export function formulaFiles(input,holdout){
 const rows=read(input)
 const {summary,details,candidates}=formulaCatalog(rows,holdout?read(holdout):undefined)
 const directory=mkdtempSync('bugsy-formulas-')
 const save=(name,value)=>writeFileSync(join(directory,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'})
 save('candidate.json',candidates)
 save('report.json',{summary,details})
 save('questions.json',details.filter(r=>r.question).map(r=>({id:r.id,...r.question})))
 save('changes.json',details.filter(r=>r.status==='candidate').map(({id,formula,candidate})=>({id,from:formula,to:candidate})))
 return {directory,...summary,next:'Review changes.json and questions.json. Check input validity and the intended business rule. A pending row keeps its original formula.'}
}
