import {createHash} from 'node:crypto'
import {route} from './review-proof.js'

const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0,24)
const key=f=>hash([f.engine,f.kind,f.evidence.map(v=>typeof v==='string'?v.replace(/:\d+(?=$| · )/g,''):v),
 f.proof?.identity??f.proof?.label??f.proof?.operation??f.detail])
export function identify(rows){
 const seen=new Map()
 return rows.map(f=>{
  const id=key(f),count=seen.get(id)||0
  seen.set(id,count+1)
  return {...f,id:hash([id,count])}
 })
}
export function contextSignals(files){
 const some=re=>files.some(f=>/\.(?:[cm]?[jt]sx?|py|go|rs|rb|php|java)$/i.test(f.path)&&re.test(f.content))
 return {
  tools:some(/\b(?:registerTool|toolDefinitions|tool_choice|functionDeclarations|bindTools)\b/),
  background:some(/\b(?:enqueue|retryPolicy|backoff|processJob|deadLetter|webhook|idempotencyKey)\b/i),
  rules:some(/\b(?:calculate\w*(?:Price|Discount|Total|Tax)|compute\w*(?:Fee|Cost)|isEligible\w*)\b/i),
  journeys:some(/\b(?:signUp|onboard\w*|checkout|subscribe)\b/i),
  tests:files.some(f=>/(?:^|\/)(?:tests?|spec|e2e)\/|[._-](?:spec|test)\./i.test(f.path))
 }
}
function suggestions(args,r){
 const site=args.source_type==='website',s=r.signals||{}
 const out=[]
 function suggest(tool,when,reason,requires){
  if(!when)return
  r.routes[tool]='optional · '+requires
  out.push({tool,reason,requires})
 }
 suggest('inspect_public_experience',site&&!args.render_public,'Measure mobile overflow, link failures and computed accessibility on rendered pages.','approval for public browser navigation')
 suggest('explore_public_interactions',site,'Check menus and controls that require interaction.','separate permission for browser clicks')
 suggest('review_audience_journey',args.audiences?.length||args.journeys?.length,'Verify first value for each named audience.','approved staging URL, audience, goal and steps')
 suggest('run_staging_journey',s.journeys||r.findings.some(f=>f.certainty==='needs behavior check'),'Compare the visible outcome with the promised action.','approved staging URL and disposable steps')
 suggest('simulate_recovery',s.background||r.findings.some(f=>/busy state|operation result|external action/.test(f.kind)),'Model retries and partial failure before changing the job.','a known recovery policy, no inferred production result')
 suggest('prepare_repair',s.rules,'Find a case where candidate business rules disagree.','a brief and approved examples or competing formulas')
 suggest('map_agent_authority',s.tools&&args.source_type==='folder'&&!r.project?.skipped?.length&&r.project?.root===args.source,'Document declared tool capabilities and where human approval is expected.','explicit scope for a separate inventory of this folder')
 if(site){
  for(const tool of ['review_business_rules','decide_release','map_customer_data','review_dependency_risk','map_agent_authority','release_history','record_release','forget_release_history'])r.routes[tool]='Requires project evidence, unavailable from page markup'
 }else{
  for(const tool of ['inspect_public_experience','explore_public_interactions'])r.routes[tool]='No public URL supplied'
 }
 if(args.source_type==='github')for(const tool of ['record_release','forget_release_history','release_history'])r.routes[tool]='Requires a persistent local checkout'
 if(s.tests)out.push({reason:'Test files exist. Ask before running the smallest relevant project test and compare the exact expected behavior.',requires:'execution approval and a trusted checkout'})
 return out
}

// One bounded cache per stdio server. No paths, source text or issue descriptions are retained.
export function reviewPlanner(){
 const cache=new Map()
 return (args,r,{simple=false}={})=>{
  const site=args.source_type==='website',local=args.source_type==='folder'
  let source=r.project?.root||args.source
  if(args.source_type==='github')source=source.toLowerCase().replace(/\/$/,'').replace(/\.git$/,'')
  if(site){const url=new URL(source);url.hash='';source=url.href}
  const scope=hash([args.source_type,source,args.description||'',args.audiences||[],args.journeys||[],!!args.render_public])
  const explicit=args.review_baseline
  if(explicit&&explicit.scope!==scope)throw Error('The baseline belongs to another project or review scope. Start this review without it.')
  const prior=explicit||cache.get(scope)
  const switched=!!prior&&!!prior.controlled!==!!args.behavior_run
  if(prior?.revision===r.revision&&prior?.offered&&r.behavior){
   delete r.behavior.approval
   if(r.behavior.runtime)delete r.behavior.runtime.approval
  }
  const retained=r.behavior?(r.behavior.memory.saved+r.behavior.runtime.saved):0
  if((prior?.retained||0)>retained&&r.behavior){
   r.behavior.memory.error='Saved expectations decreased or disappeared. Verify whether removal was intentional before updating the baseline.'
   r.receipts[0].status='incomplete'
   r.receipts[0].reason=r.behavior.memory.error
   r.verdict='Incomplete'
  }
  const incomplete=r.receipts.some(x=>x.status!=='completed')
  const limited=!!(incomplete||r.behavior?.memory?.unverified||r.behavior?.runtime?.unverified||r.behavior?.runtime?.blocked||r.behavior?.formats?.limited||r.behavior?.controls?.limited||r.coverage.unreadable||r.coverage.truncated||r.coverage.oversize||r.coverage.unavailable||r.omitted)
  const tracked=[...r.findings,...(r.additionalFindings||[])]
  const ids=tracked.map(f=>f.id)
  const current=new Set(ids),old=new Set(prior?.ids),past=new Set(prior?.past)
  const changes={new:[],unchanged:[],returned:[],noLongerObserved:[],unverified:[]}
  for(const f of tracked){
   f.change=old.has(f.id)?'unchanged':past.has(f.id)?'returned':'new'
   changes[f.change].push(f.id)
  }
  const removed=[...old].filter(id=>!current.has(id))
  changes[limited||prior?.limited||switched?'unverified':'noLongerObserved']=removed
  const models=r.models||{calls:[],skipped:[]}
  delete r.models
  const modelIds=models.calls.map(c=>hash(c.arguments))
  const baseline={...(retained?{retained}:{}),...(args.behavior_run?{controlled:true}:{}),...(r.behavior?.approval||r.behavior?.runtime?.approval||prior?.revision===r.revision&&prior?.offered?{offered:true}:{}),modelIds,scope,revision:r.revision,ids,past:[...new Set([...past,...old])].filter(id=>!current.has(id)).slice(-96),limited}
  const fresh=changes.new.length+changes.returned.length
  const repeat=!!prior&&!fresh
  r.routes=route(r.receipts,r.findings)
  const available=suggestions(args,r).filter(s=>!models.calls.some(c=>c.tool===s.tool))
  baseline.suggested=available.map(s=>hash([s.tool,s.reason]))
  const suggestionsForAgent=available.filter((s,i)=>!prior?.suggested?.includes(baseline.suggested[i])).map(s=>({...s,approvalRequired:true}))
  const calls=[]
  if(!simple&&local&&!incomplete&&fresh&&!r.omitted&&!args.behavior_run){
   const {review_baseline,behavior_run,...input}=args
   calls.push({tool:'generate_regression_tests',arguments:input,expectedRevision:r.revision,reason:'Generate a local retest for new or returning observations. Do not run project code.'})
  }else r.routes.generate_regression_tests=args.behavior_run?'Use the browser receipt and saved expectations':r.omitted?'Partial inventory. Narrow the project before generating a complete suite.':simple?'Unavailable in simple mode':!local?'Use the per-issue retests. A runnable source script needs a local folder.':incomplete?'Complete the failed stage first':repeat?'No new finding to generate tests for':'No specific mismatch to retest'
  for(const [index,call] of models.calls.entries()){
   const changed=!prior?.modelIds?.includes(modelIds[index])
   if(!simple&&!incomplete&&changed){
    calls.push({...call,modelOnly:true})
    r.routes[call.tool]='call next'
   }else r.routes[call.tool]=changed?'Incomplete review':'Unchanged model already requested'
  }
  if(simple)for(const k of Object.keys(r.routes))if(r.routes[k]!== 'completed'&&k!=='review_saas_product')r.routes[k]='Unavailable in simple mode'
  const stop=incomplete?'Stop. Report the incomplete stage. Retry only after its prerequisite changes.':
   repeat&&!calls.length?'Stop. Report changes once. Keep remaining issues visible and request a different test or missing evidence instead of repeating the same fix.':
   calls.length?'Call each listed follow-up once. Stop on a missing receipt or revision mismatch. Report the result without starting another review.':
   'Stop and report. Recheck only after an approved change or new evidence.'
  const groups=new Map()
  for(const f of tracked){
   const key=JSON.stringify([f.engine,f.kind,f.certainty,f.proof?.operation])
   if(!groups.has(key))groups.set(key,{kind:f.kind,engine:f.engine,certainty:f.certainty,example:f.id,count:0,needsAttention:0})
   const group=groups.get(key)
   group.count++
   if(f.change!=='unchanged'){
    if(!group.needsAttention)group.example=f.id
    group.needsAttention++
   }
  }
  r.patterns=[...groups.values()].sort((a,b)=>Number(!!b.needsAttention)-Number(!!a.needsAttention))
  r.plan={calls,completed:r.receipts.filter(x=>x.status==='completed').map(x=>x.name),
   skippedModels:models.skipped,suggestions:simple||incomplete?[]:suggestionsForAgent,stop,maxFollowUps:calls.length,
   comparison:!prior?'first review':prior.revision===r.revision?'same snapshot':'changed snapshot',changes,
   note:'Model-only calls compare supplied data. They do not execute project code or verify runtime behavior. Changes compare reported patterns only. A missing signal is not proof of a working fix. Keep unresolved findings visible. Never retry automatically.'}
  r.review_baseline=baseline
  if(!incomplete){
   cache.delete(scope);cache.set(scope,baseline)
   if(cache.size>32)cache.delete(cache.keys().next().value)
  }
  if(limited&&r.verdict!=='Incomplete'&&r.verdict!=='Release blocked')r.verdict='Verification required'
  if(r.findings.length&&r.verdict==='Supplied checks passed')r.verdict='Verification required'
  return r
 }
}
