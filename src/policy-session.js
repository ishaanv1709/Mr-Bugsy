import {packedPolicy} from './packed-policy.js'

// Data-only stepper. Ask for exactly the next missing approval. No callbacks
// supplied by the caller run here and nothing is stored between client calls.
export function nextPolicy({schema,rules,observations=[],budget=400}){
 if(JSON.stringify([schema,rules,observations]).length>180000||rules.length>60||Object.keys(schema).length>24)
   throw Error('Use smaller catalogs or the local CLI')
 const fields=Object.keys(schema)
 const key=x=>JSON.stringify(fields.map(k=>x[k]))
 const approved=new Map()
 for(const [x,labels] of observations){
   const k=key(x)
   if(approved.has(k)&&JSON.stringify(approved.get(k))!==JSON.stringify(labels))throw Error('Conflicting observations')
   approved.set(k,labels)
 }
 let asked=0
 const stop=Symbol()
 let next
 try{
   const {replay,...result}=packedPolicy({schema,rules,budget,oracle:x=>{
     const id=key(x)
     if(!approved.has(id)){next=x;throw stop}
     asked++
     return approved.get(id)
   }})
   return {...result,status:result.pending.length||result.remainingMisses?'pending':'sampled',review:'Check label independence and inclusive ranges before accepting changes.'}
 }catch(e){
   if(e!==stop)throw e
   return {status:'needs_observation',next,asked,action:'Append [next, approvedLabels] to observations and resubmit the same rules.'}
 }
}
