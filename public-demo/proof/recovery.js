// An isolated state machine. No service connectors, credentials or user code.
export const failures={
 payment:['provider offline','Keep the payment pending and reconcile by payment key.'],
 job:['worker stopped','Persist job state before dispatch and requeue once.'],
 email:['mail rejected','Retain an outbox entry until receipt confirmation.'],
 onboarding:['session interrupted','Save the last completed step and resume there.'],
 database:['connection lost','Roll back partial writes and preserve a retryable intent.'],
 integration:['event delayed','Ignore stale events after the latest committed revision.'],
 ai:['model timeout','Return pending status and defer billing until success.'],
 partial:['second step failed','Resume from a checkpoint without repeating the first effect.']
};
export function simulate(policy,selected=Object.keys(failures)){
 return selected.map(name=>{
  const [fault,action]=failures[name];
  const config=policy[name]??policy.default;
  if(!config)return {name,fault,action,status:'not modeled'};
  let intent=null,effects=0,revision=0,attempts=0;
  const seen=new Set(),events=[];
  function attempt(fail){
   attempts++;
   if(config.checkpoint)intent='order-1';
   if(!fail||['partial','integration','job'].includes(name)){
    if(!config.deduplicate||!seen.has('order-1'))effects++;
    seen.add('order-1');
   }
   if(fail)throw Error(fault);
   revision=2;
  }
  try{attempt(true)}catch(error){
   events.push({event:error.message,visible:config.waitForReceipt?'pending':'completed',saved:!!intent,effects});
  }
  if(config.retry&&intent){attempt(false);events.push({event:'resume',effects,revision})}
  if(name==='integration'&&revision){if(!config.rejectStale)revision=1;events.push({event:'late revision 1',revision})}
  const checks={preserved:!!intent,honest:events[0].visible==='pending',recovered:revision===2&&effects===1};
  return {name,fault,events,attempts,checks,status:Object.values(checks).every(Boolean)?'model passed':'model failed',action};
 });
}
export function decision(report,tests=[]){
 const {map,agents,invariants,paths,delivery,limits}=report.investigation;
 const blockers=tests.filter(t=>t.status==='failed'&&t.critical).map(t=>t.id);
 const verify=new Set();
 const verified=new Set(tests.filter(t=>t.status==='passed').map(t=>t.id));
 for(const item of map)if(!verified.has('ownership:'+item.resource))verify.add('ownership:'+item.resource);
 for(const item of invariants)if(item.applicability!=='suggested only'&&!verified.has('rule:'+item.rule))verify.add('rule:'+item.rule);
 for(const t of agents.tools)if(t.sensitive&&!verified.has('approval:'+t.tool))verify.add('approval:'+t.tool);
 for(const item of delivery)if(!verified.has('delivery'))verify.add('delivery at '+item.frontend);
 for(const f of report.findings||[])if(/critical|high/i.test(f.severity))verify.add(f.title||f.id);
 const coverage=report.coverage||{};
 if(limits.partial||!coverage.files?.analyzed||coverage.files.failedEntries||coverage.files.truncated||coverage.failedPages)verify.add('incomplete source or page coverage');
 if(!map.length)verify.add('confirm resource inventory');
 for(const t of tests)if(t.critical&&t.status!=='passed'&&t.status!=='failed')verify.add(t.id);
 if(!tests.length)verify.add('execute local acceptance tests');
 for(const id of blockers)verify.delete(id);
 if(blockers.includes('delivery'))for(const v of verify)if(v.startsWith('delivery at '))verify.delete(v);
 const improve=[...paths.filter(p=>!verified.has('journey:'+p.audience)&&!verified.has('journey:'+p.audience+' / '+p.goal)).map(p=>p.action),...tests.filter(t=>!t.critical&&t.status==='failed').map(t=>t.id)];
 return {verdict:blockers.length?'Release blocked':verify.size?'Verification required':'Supplied checks passed',blockers,verify:[...verify],improve,scope:'Applies only to supplied fixtures and evidence. A model result never establishes production readiness.'};
}
