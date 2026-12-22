import {scenarios} from './security/scenarios.js'

// Observe ordinary navigation only. No extra requests or body, cookie or URL output.
export function flowRecorder(origin){
 const records=[],pending=[],paths=new Map()
 let dropped=0
 function add(entry){
  let u
  try{u=new URL(entry.url)}catch{return}
  if(u.origin!==origin)return
  if(records.length>=500){dropped++;return}
  const headers=entry.headers
  const mime=String(entry.mime??'').split(';')[0].trim().toLowerCase()
  const kind=entry.status>=400?'error':mime==='text/html'?'html':/^(?:application\/(?:[^;]+\+)?json)$/.test(mime)?'api':/^(?:text\/(?:javascript|css)|application\/(?:x-)?javascript|image\/|font\/)/.test(mime)?'asset':null
  const key=entry.method+' '+u.pathname+u.search
  if(!paths.has(key))paths.set(key,paths.size+1)
  const row={step:entry.step,request:paths.get(key),method:['GET','POST','PUT','DELETE','PATCH'].includes(entry.method)?entry.method:'other',kind,status:entry.status}
  if(headers&&Array.isArray(headers)){
   const values=headers.filter(h=>h.name?.toLowerCase()==='x-content-type-options')
   row.nosniff=values.length===1&&values[0].value?.trim().toLowerCase()==='nosniff'
  }
  records.push(row)
 }
 function observe(page,currentStep){
  page.on('response',response=>{
   if(pending.length>=500){dropped++;return}
   const step=currentStep(),request=response.request()
   pending.push(response.headersArray().then(headers=>{
    add({step,url:response.url(),method:request.method(),status:response.status(),mime:headers.find(h=>h.name.toLowerCase()==='content-type')?.value,headers})
   }).catch(()=>{dropped++}))
  })
 }
 async function finish(steps=[]){
  await Promise.all(pending)
  const vectors=scenarios['browser-headers'].map(({input,expect})=>{
   const sample=records.filter(x=>x.kind===input.route&&(input.route==='error'?x.status>=400:x.status>=200&&x.status<300))
   const wrong=sample.filter(x=>x.nosniff===false)
   const observed=wrong.length?false:sample.length&&sample.every(x=>x.nosniff===true)?true:null
   return {input,expect,observed,count:sample.length,status:observed===null?'unknown':observed===expect.nosniff?'consistent':'different',steps:[...new Set(wrong.map(x=>x.step))]}
  })
  const complete=!dropped&&vectors.every(x=>x.status!=='unknown')
  const failed=records.filter(r=>r.status>=400||r.status===0)
  const confirmed=steps.filter(x=>x.status==='passed'&&x.type.startsWith('expect_'))
  const stop=steps.find(x=>x.status==='failed')
  const reliability=failed.map(r=>{
   const recovered=r.method==='GET'&&records.slice(records.indexOf(r)+1).find(n=>n.request===r.request&&n.status>=200&&n.status<300)
   return {...r,laterSuccessAt:recovered?recovered.step:null}
  })
  const writes=failed.filter(r=>['POST','PUT','PATCH','DELETE'].includes(r.method))
  const conflicts=writes.flatMap(w=>{
   const success=confirmed.find(s=>s.step>=w.step&&s.type==='expect_text')
   return success?[{failedRequestAt:w.step,visibleExpectationAt:success.step,status:w.status}]:[]
  })
  return {
   scope:'Observed same-origin responses only. A later successful GET does not establish recovery of a write. Temporal correlation alone cannot identify which request drove the UI.',
   responses:records.length,dropped,
   security:{id:'browser-headers',complete,vectors,change:vectors.some(x=>x.status==='different')?'Apply nosniff to each affected response class and repeat this flow.':'Retest after changes to response handling.'},
   reliability:{failures:reliability,change:failed.length?'Check the failing step against the application receipt. Confirm a single effect before retrying a write.':'Keep the same workflow as a regression check.'},
   product:{outcome:stop?'stopped':confirmed.length?'expectation met':'not asserted',stoppedAt:stop?.step,confirmedSteps:confirmed.map(s=>s.step),possibleConflicts:conflicts,change:conflicts.length?'Check whether the completion message followed a failed save. Wait for a successful receipt, retain the draft on failure and offer recovery.':stop?'Reproduce the stopped step and confirm the next action is visible.':'Confirm a meaningful outcome persists after reload.'}
  }
 }
 return {add,observe,finish}
}
