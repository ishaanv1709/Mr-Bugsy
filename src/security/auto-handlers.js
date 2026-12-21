import {scenarios} from './scenarios.js'
export function autoHandlers(plan,load,read){
 const handlers={}
 for(const {id,status,options} of plan.items){
  if(status!=='matched')continue
  const target=options[0]
  handlers[id]=async input=>{
   if(target.style==='job-needs')return {promote:target.cases.find(c=>c.checks===input.checks)?.promote}
   if(target.style==='decimal-line'){
    const raw=Number((input.catalogCents/100).toFixed(2))*input.quantity
    return {totalCents:raw*100}
   }
   if(target.style==='headers'){
    const rules=JSON.parse(read(target.path)).headers??[]
    const headers=rules.flatMap(r=>r.headers).filter(h=>h.key.toLowerCase()==='x-content-type-options')
    return {nosniff:headers.length===1&&headers[0].value==='nosniff'}
   }
   const mod=await load(target.path)
   const owner=target.member?mod[target.export]:mod
   const fn=owner[target.member??target.export]
   if(target.style==='fixture-read'){
    const {actor,owner}=input
    const row={id:'invoice-1',ownerId:owner,userId:owner,customerId:owner,accountId:owner,tenantId:owner}
    const fake={...row,id:actor,userId:actor,ownerId:actor,customerId:actor,tenantId:actor,accountId:actor}
    let queried=false
    const db={[target.model]:{[target.operation]:async ({where})=>{
     if(queried||!where||where.id!==row.id||Object.keys(where).some(k=>!Object.hasOwn(row,k)||where[k]===undefined))throw Error('Unsupported fixture query')
     queried=true
     return Object.keys(where).every(k=>row[k]===where[k])?row:null
    }}}
    try{
     const value=await fn.apply(null,target.roles.map(k=>({db,actor:fake,id:row.id})[k]))
     if(value===null)return {visible:false}
     if(value===row&&queried)return {visible:true}
    }catch(e){
     if(!queried&&/^(sign in|unauthorized|forbidden|access denied)$/i.test(e.message))return {visible:false}
     throw e
    }
    throw Error('Unsupported fixture result')
   }
   const value=await fn.apply(owner,target.style==='args'?target.keys.map(k=>input[k]):[input])
   const keys=Object.keys(scenarios[id][0].expect)
   return keys.length===1&&(value===null||typeof value!=='object'||Array.isArray(value))?{[keys[0]]:value}:value
  }
 }
 return handlers
}
