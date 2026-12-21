import {getInvoice} from '../examples/demo-app/src/api/invoice.js'

// Only two ephemeral synthetic records exist here. No URL, provider or external identity.
export async function disposableProof(){
 const people=['A','B'].map(name=>({name,userId:globalThis.crypto.randomUUID(),marker:globalThis.crypto.randomUUID()}))
 const records=people.map(({userId,marker},i)=>({id:'sample-'+i,ownerId:userId,marker}))
 const db={invoice:{findUnique:async({where})=>records.find(r=>Object.entries(where).every(([k,v])=>r[k]===v))??null}}
 const scoped=(db,session,id)=>db.invoice.findUnique({where:{id,ownerId:session.userId}})
 async function run(read){
  const rows=[]
  for(const actor of people)for(const [i,owner] of people.entries()){
   const result=await read(db,{userId:actor.userId},records[i].id)
   rows.push({viewer:actor.name,owner:owner.name,seen:result?.marker===owner.marker,expected:actor===owner,marker:owner.marker.slice(0,8)})
  }
  const ready=rows.filter(r=>r.viewer===r.owner).every(r=>r.seen)
  const direction=name=>!ready?'UNKNOWN':rows.find(r=>r.viewer===name&&r.owner!==name).seen?'YES':'NO'
  return {aSeesB:direction('A'),bSeesA:direction('B'),rows}
 }
 return {before:await run(getInvoice),scoped:await run(scoped),scope:'Disposable in-memory invoice reads only. No staging site, real accounts or writes.'}
}
