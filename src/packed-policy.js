import {recoverPolicy} from './recover-policy.js'

// A probe for one axis is valid anywhere inside the positive hull on every
// other axis. Intersect these boxes to answer several questions in one call.
export function packedPolicy({schema,rules,oracle,budget=400}){
 const keys=Object.keys(schema)
 const cat=k=>Array.isArray(schema[k])
 const domain=k=>cat(k)?schema[k]:[schema[k].min,schema[k].max]
 const single=(k,v)=>cat(k)?[v]:[v,v]
 const mid=(k,d)=>cat(k)?d[0]:Math.floor((d[0]+d[1])/2)
 const contains=(k,d,v)=>cat(k)?d.includes(v):d[0]<=v&&v<=d[1]
 const known=new Set(rules.map(r=>r.label))
 const rows=[], cache=new Map()
 const code=x=>JSON.stringify(keys.map(k=>x[k]))
 const objects=(ks,fn)=>Object.fromEntries(ks.map(k=>[k,fn(k)]))
 const states=rules.map(rule=>({rule,fields:Object.keys(rule.when),positive:[],axis:new Map()}))
 function ask(input){
   const id=code(input)
   if(cache.has(id))return cache.get(id)
   if(rows.length>=budget)throw Error('Query budget exhausted')
   const answer=oracle(structuredClone(input))
   if(!Array.isArray(answer)||answer.some(v=>!known.has(v)))throw Error('Unexpected approval output')
   const hits=new Set(answer)
   const record={input,answer,hits}
   cache.set(id,record)
   rows.push(record)
   for(const s of states)if(hits.has(s.rule.label)){
     s.positive.push(input)
     for(const k of s.fields){
       const v=input[k], d=s.axis.get(k)
       if(!d)s.axis.set(k,single(k,v))
       else if(cat(k)){if(!d.includes(v))d.push(v)}
       else {d[0]=Math.min(d[0],v);d[1]=Math.max(d[1],v)}
     }
   }
   return record
 }
 // Reuse the sequential planner's validation and first sample.
 recoverPolicy({schema,rules,budget:1,oracle:x=>ask(x).answer})
 function* anchors({rule,fields}){
   const base=objects(fields,k=>single(k,mid(k,rule.when[k])))
   yield base
   const changes=[]
   for(const k of fields){
     const [lo,hi]=domain(k),d=rule.when[k]
     const vs=cat(k)?domain(k):[d[0],d[1],d[0]-1,d[1]+1,lo,hi,mid(k,domain(k))]
     for(const v of new Set(vs))if(contains(k,domain(k),v)&&v!==base[k][0])
       changes.push([k,single(k,v)])
   }
   for(const [k,d] of changes)yield {...base,[k]:d}
   for(const [i,[k,d]] of changes.entries())for(const [p,v] of changes.slice(i+1))if(p!==k)yield {...base,[k]:d,[p]:v}
 }
 function refresh(s){
   const {rule,fields,axis}=s
   if(!s.positive.length){
     if(!s.attempts)s.attempts=anchors(s)
     while(!s.target||rows.some(({input})=>fields.every(k=>contains(k,s.target[k],input[k])))){
       s.target=s.attempts.next().value
       if(!s.target)return []
     }
     return [s.target]
   }
   const negatives=objects(fields,()=>new Set())
   for(const {input,hits} of rows){
     if(hits.has(rule.label))continue
     let miss
     for(const k of fields)if(!contains(k,axis.get(k),input[k])){
       if(miss!==undefined){miss=undefined;break}
       miss=k
     }
     if(miss!==undefined)negatives[miss].add(input[miss])
   }
   const hull=Object.fromEntries(axis)
   const want=[]
   s.next={}
   for(const k of fields){
     const add=v=>want.push({...hull,[k]:single(k,v)})
     const prior=rule.when[k], d=hull[k], no=negatives[k]
     if(cat(k)){
       const allowed=domain(k).filter(v=>!no.has(v))
       for(const v of allowed)if(!d.includes(v))add(v)
       s.next[k]=allowed.filter(v=>d.includes(v)||prior.includes(v))
     }else{
       s.next[k]=[-1,1].map((sign,j)=>{
         const a=sign*d[j], guess=sign*prior[j]
         let b=sign*domain(k)[j]+1
         for(const v of no)if(sign*v>a)b=Math.min(b,sign*v)
         if(b-a>1){
           const v=[guess,guess+1,guess-1,guess+2,Math.floor((a+b)/2)].find(n=>n>a&&n<b)
           add(v*sign)
         }
         return sign*Math.min(b-1,Math.max(a,guess))||0
       })
     }
   }
   return want
 }
 function merge(a,b){
   const result={...a}
   for(const [k,d] of Object.entries(b)){
     if(!Object.hasOwn(result,k)){result[k]=d;continue}
     const e=result[k]
     if(cat(k)){
       const common=e.filter(v=>d.includes(v))
       if(!common.length)return null
       result[k]=common
     }else{
       const low=Math.max(e[0],d[0]),high=Math.min(e[1],d[1])
       if(low>high)return null
       result[k]=[low,high]
     }
   }
   return result
 }
 for(;;){
   const queue=states.map(s=>({s,tasks:refresh(s)})).filter(q=>q.tasks.length)
   if(!queue.length||rows.length>=budget)break

   queue.sort((a,b)=>b.tasks.length-a.tasks.length)

   // One round per rule, then recompute all implications of the new labels.
   while(queue.length&&rows.length<budget){
     const first=queue.shift()
     let best, members=[]
     for(const option of first.tasks){
       let box=option
       const used=[]
       for(const [i,q] of queue.entries()){
         for(const task of q.tasks){
           const merged=merge(box,task)
           if(merged){used.push(i);box=merged;break}
         }
       }
       if(!best||used.length>members.length){best=box;members=used}
     }
     for(const i of members.reverse())queue.splice(i,1)
     const input=objects(keys,k=>mid(k,best[k]??domain(k)))
     if(!cache.has(code(input)))ask(input)
   }
 }
 const pending=[],changes=[],candidate=structuredClone(rules)
 for(const [i,s] of states.entries()){
   if(refresh(s).length||!s.next)pending.push(s.rule.label)
   if(!s.next)continue
   for(const [field,after] of Object.entries(s.next)){
     const before=s.rule.when[field]
     if(after.length!==before.length||after.some(v=>!before.includes(v))){
       changes.push({label:s.rule.label,field,before,after})
       candidate[i].when[field]=after
     }
   }
 }
 const predict=(rs,x)=>rs.filter(r=>Object.entries(r.when).every(([k,d])=>contains(k,d,x[k]))).map(r=>r.label)
 const misses=rs=>rows.filter(({input,answer})=>JSON.stringify(predict(rs,input))!==JSON.stringify(answer))
 const left=misses(candidate)
 return {candidate,changes,pending,queries:rows.length,initialMisses:misses(rules).length,remainingMisses:left.length,
   examples:left.slice(0,8).map(({input,answer})=>({input,answer,got:predict(candidate,input)})),
   replay:rows.map(({input,answer})=>[input,answer])}
}
