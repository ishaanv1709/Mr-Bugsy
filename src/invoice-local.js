import {readFileSync,writeFileSync,mkdtempSync,lstatSync} from 'node:fs'
import {join} from 'node:path'
import {fitInvoices} from './invoice-fit.js'

function read(path){
 const stat=lstatSync(path)
 if(!stat.isFile()||stat.size>8*1024*1024)throw Error('Expected regular JSON data under 8 MiB')
 return JSON.parse(readFileSync(path,'utf8'))
}
export function checkInvoices(rates,invoices){
 const index=new Map(rates.map(r=>[r.id,r]))
 return invoices.flatMap(({lines,total},i)=>{
   if(!Number.isSafeInteger(total)||!Array.isArray(lines)||!lines.length)throw Error('Invalid holdout row')
   const computed=lines.reduce((sum,{id,units})=>{
     const rate=index.get(id)
     if(!rate||!Number.isSafeInteger(units)||units<0)throw Error('Invalid holdout line')
     return sum+rate.price*Math.ceil(Math.max(0,units-rate.included)/rate.block)
   },0)
   return computed===total?[]:[{index:i,difference:total-computed}]
 })
}
export function fitLocal(files){
 if(files.length<2||files.length>3)throw Error('Supply rates.json history.json [holdout.json]')
 const rates=read(files[0])
 const {candidate,...report}=fitInvoices({rates,history:read(files[1])})
 if(files[2]){
   const holdout=read(files[2])
   if(!Array.isArray(holdout)||!holdout.length)throw Error('Supply an independent nonempty invoice array')
   const prior=checkInvoices(rates,holdout)
   const left=checkInvoices(candidate,holdout)
   const original=new Set(prior.map(v=>v.index))
   report.holdout={total:holdout.length,initial:holdout.length-prior.length,matched:holdout.length-left.length,
     regressions:left.filter(v=>!original.has(v.index)).length,discrepancies:left}
 }
 const dir=mkdtempSync('bugsy-invoices-')
 writeFileSync(join(dir,'candidate.json'),JSON.stringify(candidate,null,2))
 writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2))
 const {changed,discrepancies,rounds,holdout,...summary}=report
 return {dir,...summary,changes:changed.length,holdout:holdout&&{...holdout,discrepancies:holdout.discrepancies.length},
  next:'Inspect candidate.json and report.json. Review pending meters, unexplained differences and any holdout regressions. Never apply estimates directly to billing.'}
}
