import {failures,simulate} from './recovery.js'

export const careful={checkpoint:true,deduplicate:true,waitForReceipt:true,retry:true,rejectStale:true}
export const optimistic={...careful,deduplicate:false,waitForReceipt:false,rejectStale:false}
const messages={
 payment:['Payment successful','Checking payment. Please do not pay again.','Payment confirmed'],
 job:['Export complete','Your export is queued. We will keep your place.','Export ready'],
 email:['Invoice sent','Invoice saved. Delivery is unconfirmed.','Invoice delivered'],
 onboarding:['Setup complete','Progress saved. Resume setup.','Workspace ready'],
 database:['Changes saved','Save interrupted. Retrying your changes.','Changes saved'],
 integration:['Synced','Waiting for the latest update.','Up to date'],
 ai:['Report complete','Report pending. No charge yet.','Report ready'],
 partial:['Order complete','Order received. Finishing the remaining step.','Order confirmed']
}
export function receipt(r){
 const silent=r.visible==='completed'&&['pending','failed'].includes(r.provider)
 const duplicate=r.effects>1
 return {...r,silent,duplicate,status:silent||duplicate?'different':r.provider==='confirmed'&&r.effects===1&&r.visible==='completed'?'consistent':'unresolved',
  action:[silent?'Keep the status pending until the provider confirms delivery.':'',duplicate?'Reuse the operation key and reconcile the first receipt before retrying.':''].filter(Boolean).join(' ')||'Check the final receipt and persisted effect count.'}
}
function retries(policy,scenario){
 const seen=new Set()
 let effects=0,saved=false
 const attempts=[]
 function submit(key,ack){
  if(policy.checkpoint)saved=true
  if(!policy.deduplicate||!seen.has(key))effects++
  seen.add(key)
  attempts.push({key,ack,effects})
 }
 submit('one',scenario!=='lost receipt')
 if(scenario==='double submit')submit('one',true)
 else if(scenario==='lost receipt'&&saved&&policy.retry)submit('one',true)
 if(scenario==='distinct operations')submit('two',true)
 const expected=scenario==='distinct operations'?2:1
 return {scenario,attempts,expected,effects,ok:effects===expected&&attempts.at(-1).ack}
}
export function movie(policy={default:optimistic},names=Object.keys(failures)){
 const play=(name,cfg)=>{
  if(!cfg)return null
  const state=simulate({default:cfg},[name])[0]
  const [early,pending,done]=messages[name]
  const scenes=state.events.map((e,i)=>({stage:e.event,message:i===0?(cfg.waitForReceipt?(cfg.checkpoint?pending:'Interrupted. Check your last saved step.'):early):e.revision===1?'An older result replaced the latest one':done,effects:e.effects}))
  const trials=['double submit','lost receipt','distinct operations'].map(k=>retries(cfg,k))
  return {scenes,trials,checks:state.checks,ok:state.status==='model passed'&&trials.every(t=>t.ok)}
 }
 return names.map(name=>({name,fault:failures[name][0],fix:failures[name][1],before:play(name,policy[name]??policy.default),recovered:play(name,careful)}))
}

// Explicit candidate outcomes only. Omitted decisions are unknown.
export function distinguish({cases,candidates,answers={}}){
 const ids=new Set(cases.map(c=>c.id))
 if(ids.size!==cases.length||new Set(candidates.map(c=>c.name)).size!==candidates.length||Object.keys(answers).some(k=>!ids.has(k)))throw Error('Use unique examples, distinct candidates and known answers')
 const fits=candidates.filter(c=>Object.entries(answers).every(([key,value])=>Object.hasOwn(c.results,key)&&c.results[key]===value))
 if(fits.length<2)return {status:fits.length?'one compatible candidate':'no compatible candidate',remaining:fits.map(c=>c.name)}
 let best=null,missing=0
 for(const c of cases){
  if(Object.hasOwn(answers,c.id))continue
  if(!fits.every(f=>Object.hasOwn(f.results,c.id))){missing++;continue}
  const groups=new Map()
  for(const f of fits){
   const v=f.results[c.id]
   if(!groups.has(v))groups.set(v,[])
   groups.get(v).push(f.name)
  }
  if(groups.size<2)continue
  const worst=Math.max(...Array.from(groups.values(),v=>v.length))
  if(!best||worst<best.worst)best={example:c,question:c.question,worst,choices:[...groups].map(([result,names])=>({result,names}))}
 }
 return {status:best?'decision needed':missing?'incomplete examples':'equivalent on supplied examples',remaining:fits.map(c=>c.name),missing,best}
}
export const samples={
 Security:['May a viewer export a shared invoice?','Allow','Deny'],
 Reliability:['A receipt is delayed. What should the customer see?','Sent','Pending'],
 Product:['A new agency has no projects. What should open first?','Blank dashboard','Invite a teammate']
}
export function sampleQuestion(area){
 const [question,left,right]=samples[area]
 return distinguish({cases:[{id:'common',question:'Does the ordinary case work?'},{id:'choice',question}],candidates:[{name:'A',results:{common:true,choice:left}},{name:'B',results:{common:true,choice:right}}],answers:{common:true}})
}
export function isolationEvidence(r){
 const both=r.aOwn===true&&r.bOwn===true
 const answer=v=>!both?'UNKNOWN':v===true?'YES':v===false?'NO':'UNKNOWN'
 return {aSeesB:answer(r.aOther),bSeesA:answer(r.bOther),baselineConfirmed:both,scope:'User-supplied marker observations. No independent network check.'}
}

export function roleDecision({roles,resources,actions,policies,approved=[]}){
 const cases=[]
 const id=(r,s,a)=>[r,s,a].join('/')
 for(const r of roles)for(const s of resources)for(const a of actions){
  cases.push({id:id(r,s,a),question:'May '+r+' perform '+a+' on '+s+'?'})
 }
 const candidates=policies.map(p=>({name:p.name,results:Object.fromEntries(cases.map(c=>[c.id,p.allow.includes(c.id)]))}))
 const answers=Object.fromEntries(approved.map(x=>[x.key,x.allowed]))
 if(Object.keys(answers).length!==approved.length||policies.some(p=>p.allow.some(k=>!cases.some(c=>c.id===k))))throw Error('Check role, resource and action names and remove duplicate answers.')
 return {...distinguish({cases,candidates,answers}),scope:'Declared allow lists with default deny. No application requests were sent.'}
}
