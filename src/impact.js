import {createHash} from 'node:crypto'
import {isolationEvidence,receipt,distinguish,movie,roleDecision} from './rehearsal.js'
const definitions=[
 ['invites',/invite(?:Member|User|Team|s|d)?\b|invitation/i,['Verify expiry','Verify revocation','Confirm ownership after transfer']],
 ['billing',/checkout|chargeCustomer|paymentIntent|refund/i,['Reconcile a missing receipt','Repeat the same submission once','Verify totals after refresh']],
 ['messaging',/sendMail|mail\.send|sendInvoice|email\.send/i,['Delay the acknowledgement','Confirm delivery only after a receipt','Check one delivery after retry']],
 ['export',/download|exportCsv|exportPdf|generateReport/i,['Check the permitted audience','Verify expiry of shared files','Open a completed export']],
 ['AI actions',/registerTool|toolCall|function_tool/i,['Review declared tools','Require approval for each effect','Verify cancellation leaves no change']],
 ['background jobs',/enqueue|queue\.add|new Worker\(/i,['Resume from a checkpoint','Replay the same work item','Reject stale updates']]
]
const digest=s=>createHash('sha256').update(s).digest('hex').slice(0,20)
export function surfaceChanges(files,prior){
 const known=new Map(prior?.map(x=>[x.path,x])??[])
 const index=[],changed=[],added=[],removed=[]
 for(const f of files){
  if(!/\.[cm]?[jt]sx?$|\.(py|go|rb|php|java|vue|svelte)$/.test(f.path)||/(^|\/)(tests?|fixtures?)\/|\.(spec|test)\./.test(f.path))continue
  const hash=digest(f.content),old=known.get(f.path)
  known.delete(f.path)
  if(old?.hash===hash){index.push(old);continue}
  const labels=[]
  changed.push(f.path)
  for(const [name,re,checks] of definitions){
   const m=re.exec(f.content)
   if(!m)continue
   labels.push(name)
   if(!old?.labels.includes(name))added.push({name,location:f.path+':'+f.content.slice(0,m.index).split('\n').length,checks})
  }
  for(const name of old?.labels??[])if(!labels.includes(name))removed.push({name,path:f.path})
  index.push({path:f.path,hash,labels})
 }
 for(const x of known.values())for(const name of x.labels)removed.push({name,path:x.path})
 return {index,changed,added,removed,baseline:!prior}
}
export function impact(input,native,base,previous){
 const changes=surfaceChanges(input.files??[],previous?.surfaces)
 const tools=(base.investigation.agents?.tools??[]).map(t=>({tool:t.tool,location:t.location,implementation:t.implementation,
  affected:[...new Set([...(t.customerContext?.length?['customer context']:[]),...(/invoice|payment|refund|charge/i.test(t.tool)?['billing']:[]),...(/remove|delete|destroy/i.test(t.tool)?['deletion']:[])])],
  recommendation:t.sensitive?'Freeze until reviewed':'Confirm scope before use',enforcement:'Not established by source inspection'}))
 const observations=(input.receipts??[]).map(receipt)
 const ownership=input.ownership?isolationEvidence(input.ownership):null
 const question=input.role_policies?roleDecision(input.role_policies):input.choices?distinguish(input.choices):null
 const replay=input.rehearse?movie():undefined
 const activation=[]
 for(const p of native.obligations){
  for(const missing of p.missing)activation.push({task:missing==='homepage action'?'Add “'+p.copy+'” beside the '+p.name+' promise.':'Connect the '+p.name+' action to a verified destination.',verify:p.accept})
  if(!p.permission)activation.push({task:'Confirm who may perform '+p.name+' and present the correct eligibility message.',verify:'Check the allowed role and a restricted role in the fixture.'})
  if(!p.emptyState)activation.push({task:'Give new users a first action for '+p.name+' on the empty screen.',verify:p.accept})
 }
 for(const a of native.audience)if(a.steps.some(x=>x.status==='missing'||x.status==='unclear'))activation.push({task:'Expose a clear entry point for '+a.name+'. '+a.steps[1].step,verify:a.steps.at(-1).step})
 const plan=activation.map((a,i)=>({...a,order:i+1,id:digest(a.task)}))
 const before=new Set(previous?.activation??[])
 const after=new Set(plan.map(a=>a.id))
 const followUp=previous?.activation?{new:plan.filter(a=>!before.has(a.id)).map(a=>a.id),pending:plan.filter(a=>before.has(a.id)).map(a=>a.id),noLongerObserved:[...before].filter(x=>!after.has(x))}:null
 return {changes,tools,activation:plan,followUp,observations,ownership,question,replay}
}
export function describeImpact(r){
 if(!r)return []
 const {changes,activation,observations,ownership,tools,question}=r
 return [
 ...(ownership?['## Supplied ownership evidence','A sees B — '+ownership.aSeesB+' · B sees A — '+ownership.bSeesA,ownership.scope]:[]),
 ...(observations.length?['## Reported operations',...observations.map(t=>t.id+' — '+t.status+' · '+t.effects+' effects · screen '+t.visible+' · provider '+t.provider+'. '+t.action)]:[]),
 ...(question?['## Decision needed',question.best?.question??question.status,...(question.best?.choices??[]).map(x=>x.names.join(', ')+' → '+x.result)]:[]),
 ...(changes.added.length?['## '+(changes.baseline?'Checks suggested by this sample':'New checks since the last snapshot'),...changes.added.map(a=>a.location+' — '+a.name+' · '+a.checks.join(' / '))]:[]),
 ...(changes.removed.length?[changes.removed.length+' prior signals disappeared. Confirm retained coverage.']:[]),
 ...(tools.length?['## AI tool scope',...tools.map(t=>t.tool+' at '+t.location+' · '+(t.affected.join(', ')||'scope unknown')+'. '+t.recommendation+'. '+t.enforcement)]:[]),
 ...(activation.length?['## Activation changes',...activation.map((a,i)=>(i+1)+'. '+a.task+' Verify — '+a.verify)]:[]),
 ...(r.followUp?['Activation retest — '+r.followUp.new.length+' new · '+r.followUp.pending.length+' pending · '+r.followUp.noLongerObserved.length+' no longer observed. Confirm with a completed journey.']:[]),
 ...(r.replay?['## Recovery rehearsal','Synthetic policy comparison only.',...r.replay.map(m=>m.fault+' — '+m.before.scenes[0].message+' → '+m.recovered.scenes[0].message+' '+m.fix)]:[])]
}
