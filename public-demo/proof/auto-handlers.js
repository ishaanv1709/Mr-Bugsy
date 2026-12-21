import {scenarios} from './scenarios.js'
export function autoHandlers(plan,load,read){
 const handlers={}
 for(const {id,status,options} of plan.items){
  if(status!=='matched')continue
  const target=options[0]
  handlers[id]=async input=>{
   if(target.style==='headers'){
    const rules=JSON.parse(read(target.path)).headers??[]
    const headers=rules.flatMap(r=>r.headers).filter(h=>h.key.toLowerCase()==='x-content-type-options')
    return {nosniff:headers.length===1&&headers[0].value==='nosniff'}
   }
   const mod=await load(target.path)
   const owner=target.member?mod[target.export]:mod
   const fn=owner[target.member??target.export]
   const value=await fn.apply(owner,target.style==='args'?target.keys.map(k=>input[k]):[input])
   const keys=Object.keys(scenarios[id][0].expect)
   return keys.length===1&&(value===null||typeof value!=='object'||Array.isArray(value))?{[keys[0]]:value}:value
  }
 }
 return handlers
}
