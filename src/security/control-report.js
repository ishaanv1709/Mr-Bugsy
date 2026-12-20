// Each measurement is a count from a named, local synthetic test.
// A zero count is meaningful only when the denominator is positive.
export const metrics={
 'password-storage':'legacy hashes remaining after migration login',
 'login-limits':'attempts accepted during configured cooldown',
 'signing-key':'retired keys accepted after cutoff',
 'token-lifetime':'expired sessions accepted',
 'record-ownership':'foreign records returned or modified',
 'input-schema':'invalid requests reaching business logic',
 'query-binding':'values interpolated into SQL text',
 'body-budget':'oversized requests reaching the handler',
 'origin-policy':'unapproved origins granted access',
 'response-fields':'unexpected response fields',
 'database-secret':'credential markers in build output',
 'database-role':'unapproved runtime privileges',
 'data-protection':'unprotected stores or backup copies',
 'session-renewal':'pre-login session identifiers retained',
 'refresh-lifecycle':'revoked grants accepted',
 'production-debug':'production debug surfaces enabled',
 'error-boundary':'internal details in public errors',
 'browser-headers':'responses missing required header policy',
 'dependency-health':'unresolved advisories above team threshold',
 'audit-trail':'sensitive actions missing a sanitized event',
 'client-secrets':'server-only markers in client assets',
 'retired-builds':'active versions lacking an owner',
 'untrusted-templates':'unapproved actions from imported content',
 'age-and-consent':'flows inconsistent with approved age policy',
 'font-privacy':'unapproved font origins contacted',
 'replay-privacy':'recordings outside the approved policy',
 'marketing-opt-out':'messages sent after marketing suppression',
 'admin-access':'privileged actions by non-admins',
 'price-integrity':'orders differing from authoritative totals',
 'order-idempotency':'duplicate order effects',
 'payment-confirmation':'fulfillments without confirmed matching payment',
 'coupon-budget':'redemptions exceeding allowance',
 'traffic-budget':'requests served beyond tenant budget',
 'model-authority':'model actions without required permission',
 'display-encoding':'inert test strings rendered as active markup',
 'file-safety':'unsupported files made available',
 'repository-hygiene':'private markers in exported bundles',
 'row-policies':'disallowed operations permitted by local policies',
 'reset-lifecycle':'expired or consumed reset grants accepted',
 'cache-isolation':'results returned from unrelated tenant cache',
 'integration-timeouts':'calls exceeding configured retry limits',
 'database-capacity':'queries exceeding the approved budget',
 'deploy-recovery':'failed readiness checks routed to traffic',
 'one-time-codes':'repeat confirmations accepted',
 'order-quantity':'invalid quantities persisted',
 'capacity-model':'intervals exceeding approved queue depth',
 'hosting-limits':'instances exceeding shared connection budget',
 'state-recovery':'committed changes lost to stale clients',
 'worker-recovery':'duplicate effects after job retry',
 'live-channels':'events delivered after revocation',
 'service-boundaries':'unrelated features failing during simulated outage',
 'build-pipeline':'failed builds promoted',
 'monitoring':'incidents without expected notification',
 'retrieval-isolation':'unauthorized documents returned',
 'training-data':'unapproved training examples',
 'mcp-permissions':'tool calls exceeding granted authority',
 'idle-polling':'requests while the screen is hidden',
 'spend-guard':'charges beyond the configured cap',
 'change-approval':'writes without required approval',
 'account-recovery':'account changes before identity confirmation'
}

export function assessCases(id,rows){
 const cases=rows.map(({expected,actual,after,trial,samples},i)=>{
  const retested=after!==undefined
  const current=retested?after:actual
  return {number:i+1,trial,samples,expected,actual,after,
   outcome:current!==expected?(actual===expected?'regressed':'mismatch'):
     actual!==expected?'corrected in supplied retest':'matched'}
 })
 return {metric:metrics[id],target:0,cases,
  mismatches:cases.filter(c=>['regressed','mismatch'].includes(c.outcome)).map(c=>c.number),
  corrected:cases.filter(c=>c.outcome==='corrected in supplied retest').length}
}

// Produce a reviewable web response header policy. Preserve custom policy decisions.
export function headerCandidate(headers){
 for(const [key,value] of Object.entries(headers)){
  if(!/^(x-content-type-options|referrer-policy|x-permitted-cross-domain-policies)$/i.test(key)||typeof value!=='string'||!/^[a-zA-Z0-9, -]{1,128}$/.test(value))throw Error('Only supported response policy headers are accepted')
 }
 const rules={'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Permitted-Cross-Domain-Policies':'none'}
 const candidate={...headers},changed=[],manual=[]
 for(const [name,value] of Object.entries(rules)){
  const keys=Object.keys(headers).filter(k=>k.toLowerCase()===name.toLowerCase())
  if(keys.length){
   if(keys.length>1||headers[keys[0]]!==value)manual.push(name)
   continue
  }
  candidate[name]=value
  changed.push({name,before:null,after:value})
 }
 const preview=new Headers(candidate)
 return {candidate,changed,manual,previewMatches:changed.every(({name,after})=>preview.get(name)===after),
  applied:false,verify:'Review existing policies and compatibility. Apply explicitly, then inspect HTML, asset and error responses from a local build.'}
}
