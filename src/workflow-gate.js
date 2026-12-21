import {parse} from 'yaml'
import {createHash} from 'node:crypto'
// Model only explicit deployment dependencies. The check outcome is varied
// while all other prerequisites and the selected branch are held eligible.
export function gates(files){
 const out=[]
 for(const f of files){
  if(!/^\.github\/workflows\/[^/]+\.ya?ml$/.test(f.path))continue
  let jobs
  try{jobs=parse(f.content,{maxAliasCount:10,logLevel:'silent'})?.jobs}catch{continue}
  if(!jobs||typeof jobs!=='object')continue
  for(const [key,j] of Object.entries(jobs)){
   if(!Array.isArray(j?.steps)||!j.steps.some(s=>typeof s?.run==='string'&&/\b(?:flyctl|vercel|netlify|wrangler|firebase|railway) deploy\b|\bnpm publish\b/.test(s.run)))continue
   if(j.if!==undefined&&(!/github\.(?:ref|event_name)/.test(j.if)||/always|failure|cancelled|needs\.|success\s*\(/.test(j.if)))continue
   const deps=[j.needs].flat()
   if(!deps.length||deps.some(k=>typeof k!=='string'||!Object.hasOwn(jobs,k)||!jobs[k]||jobs[k]['continue-on-error']))continue
   const checks=deps.filter(k=>Array.isArray(jobs[k].steps)&&jobs[k].steps.some(s=>!s?.['continue-on-error']&&typeof s?.run==='string'&&/\b(?:test|vitest|jest|playwright|cypress|tsc|lint|typecheck)\b/.test(s.run)&&!s.run.includes('||')))
   if(!checks.length)continue
   out.push({path:f.path,line:f.content.split('\n').findIndex(l=>l.trim()===key+':')+1,style:'job-needs',job:key,dependencies:deps,checks,digest:createHash('sha256').update(f.content).digest('hex'),scope:'Source model of direct job dependencies on an eligible branch. No deployment ran.'})
  }
 }
 return out
}
export function gateCases(gate){
 return ['passed','failed','cancelled'].map(checks=>{
  const statuses=new Map(gate.dependencies.map(k=>[k,gate.checks.includes(k)?checks:'passed']))
  return {checks,promote:gate.dependencies.every(k=>statuses.get(k)==='passed')}
 })
}

export function checkDependencies(path,content,add){
 let jobs
 try{jobs=parse(content,{maxAliasCount:10,logLevel:'silent'})?.jobs}catch{return}
 if(!jobs||typeof jobs!=='object'||Object.keys(jobs).length>300)return
 const graph=new Map(Object.entries(jobs).map(([k,v])=>[k,[v?.needs??[]].flat()]))
 function reaches(start,target,seen=new Set()){
  if(start===target)return true
  if(seen.has(start))return false
  seen.add(start)
  return graph.get(start)?.some(k=>reaches(k,target,seen))
 }
 for(const [key,deps] of graph)for(const dep of deps){
  if(typeof dep!=='string'||!/^[-a-zA-Z0-9_]+$/.test(dep))continue
  const missing=!graph.has(dep),cycle=reaches(dep,key)
  add('workflow prerequisite',path+'#'+key,dep,missing||cycle?'different':'consistent',missing?'Job dependency missing from this workflow. Check the job name.':cycle?'Circular job dependency. Break the cycle before running CI.':'Explicit prerequisite exists with no return path to this job.')
 }
}
