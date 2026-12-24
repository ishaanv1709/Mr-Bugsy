import * as z from 'zod/v4'
import {failures} from './recovery.js'
import {amount} from './next-example.js'

const controls=z.object({checkpoint:z.boolean(),deduplicate:z.boolean(),waitForReceipt:z.boolean(),retry:z.boolean(),rejectStale:z.boolean()}).strict()
const policy=z.object(Object.fromEntries(['default',...Object.keys(failures)].map(k=>[k,controls.optional()]))).strict()
const integer=z.number().int().min(0).max(10000000)
const alternatives=z.object({
 rules:z.array(z.object({id:z.string().regex(/^[a-z0-9_-]{1,48}$/i),unit:integer.optional(),price:integer.optional(),free:integer.optional(),base:integer.optional(),cap:integer.optional(),round:z.enum(['floor','round','ceil']).optional()}).strict()).min(2).max(12),
 min:integer.default(0),max:integer.default(100),
 examples:z.array(z.object({input:integer,expected:integer}).strict()).max(100).default([])
}).strict()

// Only known, bounded data shapes can become in-memory model comparisons.
// No command, URL, tool name, instruction or free text is accepted from a project.
export function modelRoutes(files){
 const evidence=files.find(f=>f.path==='bugsy-evidence.json')
 const calls=[],skipped=[]
 if(!evidence)return {calls,skipped}
 let data
 try{data=JSON.parse(evidence.content)}catch{return {calls,skipped:['Invalid evidence JSON']}}
 if(data?.recoveryPolicy!==undefined){
  const p=policy.safeParse(data.recoveryPolicy)
  if(p.success&&Object.keys(p.data).length)calls.push({tool:'simulate_recovery',arguments:{policy:p.data},reason:'Compare the supplied recovery policy against eight simulated failures.'})
  else skipped.push('Missing or invalid recovery policy fields')
 }
 if(data?.alternatives!==undefined){
  try{
   const a=alternatives.parse(data.alternatives)
   if(a.min>a.max||a.max-a.min>10000||new Set(a.rules.map(r=>r.id)).size!==a.rules.length||a.examples.some(x=>x.input<a.min||x.input>a.max))throw Error()
   for(const rule of a.rules)amount(rule,a.min)
   calls.push({tool:'prepare_repair',arguments:{brief:'Compare supplied integer rules only.',alternatives:a},reason:'Find an example that distinguishes the supplied candidate business rules.'})
  }catch{skipped.push('Invalid candidate rules or example range')}
 }
 return {calls,skipped}
}
