// In-memory example service. All data, clocks, identities and provider responses are synthetic.
const granted=(field,allowed,out)=>x=>({[out]:allowed.includes(x[field])})
const count=(field,allowed,out)=>x=>({[out]:Number(allowed.includes(x[field]))})
const storage=new Map([['legacyValid','legacy'],['legacyDenied','legacy'],['modernValid','modern']])
const queues={approved:true,pending:false}
const member={id:1,name:'demo',email:'demo@example.invalid'}
const headersOnly={id:1}
const profile={id:1,name:'demo'}
const records=[{tenant:'a',name:'invoice'}]
const visible=(actor,owner)=>actor!=null&&actor===owner
const policy={
 runtime:new Set(['read','write']),
 production:{debug:false},preview:{debug:false},
 encrypted:['primary','replica','backup'],
 approvedOrigins:['https://app.example']
}
export const service={
 'password-storage'({login}){
  if(login.endsWith('Valid')&&storage.get(login)==='legacy')storage.set(login,'modern')
  return {legacyRemaining:storage.get(login)==='legacy'}
 },
 'login-limits':({secondsSinceCooldownStarted:t})=>({allowed:t>=60}),
 'signing-key':granted('keyState',['current'],'accepted'),
 'token-lifetime':({secondsBeforeExpiry:t})=>({active:t>0}),
 'record-ownership':({actor,owner})=>({visible:visible(actor,owner),writable:visible(actor,owner)}),
 'input-schema':({quantity:q})=>({handlerCalls:Number(Number.isInteger(q)&&q>0)}),
 'query-binding'({filterCount}){
  const args=[]
  for(let i=0;i<filterCount;i++)args.push(i)
  return {boundParameters:args.length}
 },
 'body-budget':({bytes})=>({parsed:bytes<=1024}),
 'origin-policy':granted('origin',policy.approvedOrigins,'granted'),
 'response-fields':({role})=>({publicFields:Object.keys(({owner:member,member:profile})[role]??{})}),
 'database-secret':granted('destination',['runtime'],'containsDummySecret'),
 'database-role':({operation})=>({runtimeAllowed:policy.runtime.has(operation)}),
 'data-protection':granted('store',policy.encrypted,'encryptionRequired'),
 'session-renewal':granted('transition',['login','elevate'],'identifierChanged'),
 'refresh-lifecycle':granted('grant',['current'],'accepted'),
 'production-debug':({environment:e})=>({debugEnabled:policy[e]?.debug??false}),
 'error-boundary':({exception:e})=>({publicCode:{validation:400,permission:403}[e]??500}),
 'dependency-health':granted('highestUnresolved',['none','low'],'allowRelease'),
 'audit-trail':count('event',['change','denial'],'auditCount'),
 'client-secrets':granted('artifact',['serverOnly'],'serverMarkerPresent'),
 'retired-builds':granted('state',['active'],'receivesTraffic'),
 'untrusted-templates':count('source',['ownerApproval'],'privilegedCalls'),
 'age-and-consent':granted('policyDecision',['approved'],'continueSignup'),
 'font-privacy':count('fontSource',['remote'],'externalRequests'),
 'replay-privacy':granted('state',['approved'],'recording'),
 'marketing-opt-out':granted('delivery',['subscribed'],'sent'),
 'admin-access':granted('role',['admin'],'adminAllowed'),
 'coupon-budget'({attempts}){
  const redeemed=new Set()
  for(let i=0;i<attempts;i++)redeemed.add('demo')
  return {redemptions:redeemed.size}
 },
 'traffic-budget':({a,b,limit})=>({servedA:Math.min(limit,a),servedB:Math.min(limit,b)}),
 'model-authority':count('approval',['ownerApproved'],'toolCalls'),
 'display-encoding':({label})=>({textContent:String(label)}),
 'file-safety':granted('state',['approved'],'published'),
 'repository-hygiene':granted('artifact',['privateStore'],'privateMarkerPresent'),
 'row-policies':({role})=>({rowCount:records.filter(r=>visible(role==='tenantMember'?'a':null,r.tenant)).length}),
 'reset-lifecycle':granted('state',['fresh'],'canReset'),
 'cache-isolation'({secondReader}){
  const cache=new Map([['a','a']])
  if(secondReader==='revoked')cache.clear()
  return {cachedOwner:cache.get(secondReader==='differentTenant'?'b':'a')??null}
 },
 'integration-timeouts'({failuresBeforeSuccess:f}){
  let attempts=0
  while(attempts<3){if(++attempts>f)break}
  return {attempts}
 },
 'database-capacity'({rows,pageSize}){
  const data=Array.from({length:rows},(_,i)=>i)
  return {returned:data.slice(0,pageSize).length,queryCount:1}
 },
 'deploy-recovery':({candidateState:s})=>({activeVersion:s==='ready'?2:1}),
 'one-time-codes':granted('state',['fresh'],'confirmed'),
 'order-quantity':({units})=>({persisted:Number.isInteger(units)&&units>=1&&units<=100}),
 'hosting-limits':({instances,pool,maximum})=>({withinBudget:instances*pool<=maximum}),
 'state-recovery':({baseVersion})=>({commitAtVersionTwo:baseVersion===2}),
 'worker-recovery'({events}){
  const ledger=new Set()
  for(const e of events)if(e!=='ack')ledger.add('job')
  return {effects:ledger.size}
 },
 'live-channels':granted('subscription',['active'],'delivered'),
 'service-boundaries':({recommendations})=>({checkoutAvailable:!!(queues[recommendations]??queues.approved)}),
 'build-pipeline':granted('checks',['passed'],'promote'),
 'monitoring':count('severity',['critical'],'pageCount'),
 'retrieval-isolation':granted('document',['permitted'],'included'),
 'training-data':granted('permission',['approved'],'included'),
 'mcp-permissions':granted('scope',['approvedWrite'],'mayWrite'),
 'idle-polling':count('state',['visible','resumed'],'callsInFirstInterval'),
 'spend-guard':({spent,cost,cap})=>({allowed:spent+cost<=cap}),
 'change-approval':count('approval',['approved'],'writes'),
 'account-recovery':granted('verification',['confirmed'],'changed')
}
