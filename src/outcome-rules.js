import {z} from 'zod'
import {retainedGrowth} from './runtime-evidence.js'

// Metrics from owner-supplied, redacted traces. Only the derived comparison is returned.
const count=z.number().int().min(0).max(1e12)
const positive=count.min(1)
const id=z.string().regex(/^[A-Za-z0-9_.-]{1,80}$/)
const list=(type,min=1)=>z.array(type).min(min).max(200)
const sum=values=>values.reduce((a,b)=>a+b,0)
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i])
const contains=(a,b)=>b.every(x=>a.includes(x))
const mismatch=(observed,expected)=>observed===expected||'Observed '+observed+' versus expected '+expected+'.'
const within=(value,max,unit)=>value<=max||'Measured '+value+' '+unit+' against a limit of '+max+'.'
const row=(id,title,fields,acceptance,compare)=>[id,z.object(fields),title,acceptance,compare]

export const productTraces=[
 row('links','Open the advertised destination',{channel:z.enum(['email','documentation']),expectedRoute:id,finalRoute:id.nullable(),httpStatus:count.max(599)},
  'Follow the normal help or email link with a test account and compare the final view to the intended route.',
  x=>x.httpStatus>=200&&x.httpStatus<300&&x.finalRoute===x.expectedRoute||'The recorded link failed or ended on an unexpected page.'),
 row('free','Deliver the free promise',{promised:list(id),completed:list(id,0),paidSteps:count},
  'Use a fresh free account. Complete every advertised free outcome without a paid step.',
  x=>x.paidSteps?'A paid step was recorded during the free journey.':contains(x.completed,x.promised)||'A promised free outcome was not completed.'),
 row('helpSteps','Keep instructions current',{documented:list(id),observed:list(id,0)},
  'Repeat the help instructions in order and compare the visible controls.',x=>same(x.documented,x.observed)||'The displayed steps diverged from the documented path.'),
 row('marketing','Refresh product claims and screenshots',{publishedCaptions:list(id),currentCaptions:list(id),publishedView:id,currentView:id},
  'Compare current and published view fingerprints using identical viewports and masked dynamic regions.',
  x=>x.publishedView!==x.currentView?'The published view fingerprint differs. Check whether the image is stale.':contains(x.currentCaptions,x.publishedCaptions)||'A published claim is missing from the current sample.'),
 row('switchPlan','Preserve work during a plan change',{originalPlan:id,requestedPlan:id,activePlan:id,beforeDraft:id,afterDraft:id.nullable(),beforeStep:id,afterStep:id},
  'Change plan mid-flow and reopen the current draft on the same step.',
  x=>x.originalPlan===x.requestedPlan?null:x.activePlan!==x.requestedPlan?'The selected plan was not applied.':x.beforeDraft!==x.afterDraft||x.beforeStep!==x.afterStep?'Changing plans reset the draft or step.':true),
 row('continuity','Carry guest work through sign-in',{guestDraft:id,signedInDraft:id.nullable(),guestItems:positive,signedInItems:count},
  'Create a guest draft and sign in. Compare the draft fingerprint and number of items.',
  x=>x.guestDraft!==x.signedInDraft?'The guest draft changed or was lost.':mismatch(x.signedInItems,x.guestItems)),
 row('schedule','Preserve the appointment instant',{instant:z.string().datetime({offset:true}),displayed:z.string().datetime({offset:true}),zone:id.or(z.string().regex(/^[A-Za-z_]+\/[A-Za-z_]+$/)),shownLocal:z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/)},
  'Display the same instant in the specified time zone and compare the local minute, including a daylight-saving boundary.',
  x=>{
    if(Date.parse(x.instant)!==Date.parse(x.displayed))return 'The saved and displayed instants differ.'
    try{
      const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:x.zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(x.instant)).map(p=>[p.type,p.value]))
      return x.shownLocal===p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute||'The displayed clock differs from the selected time zone.'
    }catch{return null}
  }),
 row('locale','Display dates and amounts in the selected locale',{locale:id,amount:z.number().finite(),date:z.string().date(),numberText:z.string().max(90),dateText:z.string().max(90)},
  'Compare a numeric calendar date and decimal amount with the locale defaults.',
  x=>{
    try{
      if(!Intl.DateTimeFormat.supportedLocalesOf([x.locale]).length)return null
      const tidy=s=>s.replace(/\s+/g,' ')
      const date=new Intl.DateTimeFormat(x.locale,{timeZone:'UTC'}).format(new Date(x.date))
      const amount=new Intl.NumberFormat(x.locale).format(x.amount)
      return tidy(x.numberText)!==tidy(amount)?'The amount differs from the default locale format.':tidy(x.dateText)===tidy(date)||'The date differs from the default locale format.'
    }catch{return null}
  }),
 row('search','Return relevant search results',{intent:id,resultLabels:list(list(id),0),top:positive},
  'Label a known search intent. Confirm a matching result appears within the agreed top results.',
  x=>x.resultLabels.slice(0,x.top).some(tags=>tags.includes(x.intent))||'No top result matched the requested intent.'),
 row('filter','Apply the selected filter',{before:list(id),expected:list(id,0),after:list(id,0)},
  'Select a filter known to change the list and compare the resulting row IDs.',
  x=>same(x.before,x.expected)?null:same(x.expected,x.after)||'The filtered rows differ from the expected selection.'),
 row('exportFile','Deliver a usable export',{advertisedFormat:id,parsedFormat:id,records:positive,imported:count,sourceDigest:id,importedDigest:id.nullable()},
  'Parse a downloaded test export, import it into a clean workspace and compare the canonical records.',
  x=>x.advertisedFormat.toLowerCase()!==x.parsedFormat.toLowerCase()?'The parser recognized a different format.':x.sourceDigest!==x.importedDigest?'Reimported records do not match the originals.':mismatch(x.imported,x.records)),
 row('deletion','Honor the deletion deadline',{deadlineHours:count,elapsedHours:count,before:positive,remaining:count,retentionExceptions:count},
  'After the stated deadline compare aggregate remaining test records with the documented exceptions.',
  x=>x.elapsedHours<x.deadlineHours||x.retentionExceptions>x.before?null:within(x.remaining,x.retentionExceptions,'remaining records')),
 row('support','Route support requests to a person',{request:id,replyTo:id.nullable(),replyKind:z.enum(['human','automated','none']),elapsedMinutes:count,targetMinutes:positive},
  'Compare a consented support receipt with the original request and expected response time.',
  x=>x.replyKind!=='human'||x.replyTo!==x.request?x.elapsedMinutes<x.targetMinutes?null:'No matching human reply by the deadline.':within(x.elapsedMinutes,x.targetMinutes,'minutes')),
 row('draftResume','Recover an unfinished form',{totalFields:positive.min(7),entered:list(id),resumed:list(id,0),beforeDigest:id,afterDigest:id.nullable()},
  'Leave a partially filled form, reopen it and compare field IDs and the digest of their saved values.',
  x=>x.entered.length>=x.totalFields||new Set(x.entered).size!==x.entered.length?null:
   same([...x.entered].sort(),[...x.resumed].sort())&&x.beforeDigest===x.afterDigest||'The resumed draft lost fields or changed their values.'),
 row('cancelRemoval','Let people cancel before removal',{events:list(z.enum(['request','prompt','cancel','commit','close'])),before:id,after:id.nullable()},
  'Request removal of a disposable item and cancel. Verify the prompt preceded cancellation, no write occurred and the same content remains.',
  x=>x.events[0]!=='request'?null:x.events.includes('commit')||x.before!==x.after?'Removal changed data during the cancellation path.':
   !x.events.includes('prompt')?'The removal flow did not show a confirmation.':!x.events.includes('cancel')?null:x.events.indexOf('cancel')>x.events.indexOf('prompt')||'Cancel preceded the confirmation.'),
 row('undoRemoval','Restore the removed item',{before:id,removedCount:count,undoWindowMs:positive,elapsedMs:count,restoredCount:count,after:id.nullable()},
  'Remove one disposable item, choose Undo during the advertised window and compare the restored count and content.',
  x=>x.removedCount!==1||x.elapsedMs>x.undoWindowMs?null:x.restoredCount===1&&x.before===x.after||'Undo failed to restore one unchanged item within the promised window.'),
 row('settlementCopy','Tell customers how long updates take',{promisedSeconds:positive.nullable(),elapsedSeconds:positive},
  'Measure time until the updated result is visible and compare with the displayed wait.',
  x=>x.promisedSeconds===null?'The delayed operation had no stated wait.':within(x.elapsedSeconds,x.promisedSeconds,'seconds'))
]

export const reliabilityTraces=[
 row('rateAdvice','Show when a consumer can retry',{status:z.literal(429),retryAfterSeconds:count.nullable(),resetSeconds:count.nullable()},
  'Use an existing throttling response and verify it includes a wait interval or reset time.',
  x=>(x.retryAfterSeconds!==null||x.resetSeconds!==null)||'The recorded response included no retry or reset interval.'),
 row('breaker','Pause calls after repeated failures',{threshold:positive,failedAt:list(count),cooldownMs:positive,subsequentCalls:list(count,0),observedUntil:count},
  'Exercise the breaker with a stub provider. Verify no calls reached it during the open window.',
  x=>{
    if(x.failedAt.length<x.threshold||x.failedAt.some((t,i)=>i&&t<x.failedAt[i-1]))return null
    const start=x.failedAt[x.threshold-1],end=start+x.cooldownMs
    if(x.observedUntil<end)return null
    return ![...x.failedAt.slice(x.threshold),...x.subsequentCalls].some(t=>t>=start&&t<end)||'Calls continued during the cooldown.'
  }),
 row('timeoutBudget','Fit retries within the request deadline',{deadlineMs:positive,dependencyBudgetMs:positive,timeoutMs:positive,maxAttempts:positive.nullable(),backoffsMs:list(count,0)},
  'Sum worst-case attempt timeouts and backoff delays. Keep the result below the dependency and customer deadlines.',
  x=>x.maxAttempts===null?'There is no finite attempt cap.':x.backoffsMs.length!==x.maxAttempts-1?null:within(x.timeoutMs*x.maxAttempts+sum(x.backoffsMs),Math.min(x.deadlineMs,x.dependencyBudgetMs),'ms')),
 row('failedJob','Preserve exhausted jobs',{job:id,maxAttempts:positive,attempts:positive,deadLetterJob:id.nullable()},
  'After the final failed attempt locate the job in the failed queue.',
  x=>x.attempts<x.maxAttempts?null:x.attempts>x.maxAttempts?'The worker exceeded its attempt budget.':x.job===x.deadLetterJob||'The exhausted job has no matching dead letter.'),
 row('heartbeat','Stop unresponsive work',{startedMs:count,observedMs:positive,heartbeatMs:list(count,0),maxSilenceMs:positive,deadlineMs:positive},
  'Check the gaps between job heartbeats and the maximum time allowed for a still-running job.',
  x=>{
    const t=[x.startedMs,...x.heartbeatMs,x.observedMs],gaps=t.slice(1).map((v,i)=>v-t[i])
    if(gaps.some(n=>n<0))return null
    if(x.observedMs-x.startedMs>x.deadlineMs)return 'The job is still running past its deadline.'
    return within(Math.max(...gaps),x.maxSilenceMs,'ms without a heartbeat')
  }),
 row('degrade','Keep core work available during an outage',{optionalService:id,failedRequests:positive,expected:list(id),completed:list(id,0),fallbackCharacters:count},
  'With a simulated optional provider outage, complete core actions and show useful fallback content.',
  x=>!contains(x.completed,x.expected)?'A core action failed during the outage.':x.fallbackCharacters>0||'The fallback area was blank.'),
 row('cacheFill','Coalesce concurrent cache fills',{parallelMisses:positive.min(2),distinctKeys:positive,originCalls:count},
  'Request one cold key concurrently. Count actual provider calls per unique key.',
  x=>x.distinctKeys>=x.parallelMisses?null:mismatch(x.originCalls,x.distinctKeys)),
 row('capacity','Respect remaining inventory',{available:positive,concurrentRequests:positive.min(2),acceptedQuantities:list(positive,0),remaining:count},
  'Reconcile concurrent reservations with the initial inventory and final remaining count.',
  x=>x.acceptedQuantities.length>x.concurrentRequests?null:sum(x.acceptedQuantities)>x.available?'More units were reserved than were available.':mismatch(x.remaining,x.available-sum(x.acceptedQuantities))),
 row('reconcile','Schedule payment reconciliation',{maxAgeMinutes:positive,minutesSinceRun:count.nullable(),providerTransactions:positive,matchedTransactions:count},
  'Compare the latest reconciliation run and its matched transactions against settlement records.',
  x=>x.minutesSinceRun===null||x.minutesSinceRun>x.maxAgeMinutes?'No run occurred in the required window.':mismatch(x.matchedTransactions,x.providerTransactions)),
 row('refund','Reconcile charges, refunds and the ledger',{capturedCents:positive,refundsCents:list(positive),balanceCents:count,ledgerDeltas:list(z.number().int().min(-1e12).max(1e12),0)},
  'Match every capture and refund with a signed ledger entry and compare the net amount.',
  x=>{
    const net=x.capturedCents-sum(x.refundsCents)
    if(net<0)return 'Refunds exceed the original capture.'
    if(!same([x.capturedCents,...x.refundsCents.map(n=>-n)].sort(),[...x.ledgerDeltas].sort()))return 'One or more amounts do not have a matching ledger entry.'
    return mismatch(x.balanceCents,net)
  }),
 row('failover','Restore service in a second region',{from:id,to:id,elapsedSeconds:count,targetSeconds:positive,committedRevision:count,recoveredRevision:count,successfulRequests:count},
  'Compare the serving region and latest committed revision after a recovery drill.',
  x=>x.from===x.to||!x.successfulRequests?'No successful request was recorded in a new region.':x.committedRevision>x.recoveredRevision?'The recovered region is behind.':within(x.elapsedSeconds,x.targetSeconds,'seconds')),
 row('logging','Bound diagnostic volume',{requests:positive,structuredEvents:count,totalEvents:count,maxEventsPerRequest:positive},
  'Measure events per request over a fixed window and verify structured events were delivered.',
  x=>x.structuredEvents>x.totalEvents?null:!x.structuredEvents?'No structured events arrived.':within(x.totalEvents/x.requests,x.maxEventsPerRequest,'events per request')),
 row('trace','Keep the request ID across services',{expectedHops:list(id,2),observedHops:list(id,0),traceIds:list(id.nullable(),0)},
  'Compare the trace identifier on each expected service hop.',
  x=>x.traceIds.length!==x.observedHops.length?null:!same(x.expectedHops,x.observedHops)?'The recorded path missed a service hop.':(!x.traceIds.includes(null)&&new Set(x.traceIds).size===1)||'Correlation changed or disappeared between services.'),
 row('version','Identify the serving build',{expected:id,reported:id.nullable()},
  'Match the deployment marker from a successful response to the release ID.',
  (x,r)=>x.expected!==r.build?null:x.reported===x.expected||'The response has no matching release marker.'),
 row('drift','Align environment settings',{reference:list(id),candidate:list(id,0),allowedDifferences:list(count,0)},
  'Compare ordered, non-sensitive configuration fingerprints with explicit exceptions.',
  x=>x.allowedDifferences.some(i=>i>=x.reference.length)||new Set(x.allowedDifferences).size===x.reference.length?null:x.reference.length!==x.candidate.length?'The number of settings changed.':x.reference.every((v,i)=>x.allowedDifferences.includes(i)||x.candidate[i]===v)||'An unapproved setting changed.'),
 row('flag','Use the agreed fallback for a missing flag',{expected:z.boolean(),missing:z.boolean(),unavailable:z.boolean()},
  'Check the feature with a missing declaration and with the flag service offline.',
  x=>x.expected===x.missing&&x.expected===x.unavailable||'The missing or offline value differs from the intended default.'),
 row('rollout','Expand traffic in measured stages',{percent:list(count.max(100)),errorRates:list(z.number().min(0).max(1)),maxError:z.number().min(0).max(1)},
  'Verify the initial exposure was limited and expansion stopped after a failed window.',
  x=>x.percent.length!==x.errorRates.length?null:x.percent[0]===100?'All traffic was exposed immediately.':x.percent.length<2||!x.percent.some((p,i)=>i&&p>x.percent[i-1])?null:!x.percent.some((v,i)=>i&&v>x.percent[i-1]&&x.errorRates[i-1]>x.maxError)||'Traffic increased after an unhealthy stage.'),
 row('migration','Bound locks and complete the backfill',{lockMs:count,budgetMs:positive,expectedRows:count,updatedRows:count},
  'Time the lock and reconcile the number of updated rows on a staging copy.',
  x=>x.lockMs>x.budgetMs?'The write lock exceeded the budget.':mismatch(x.updatedRows,x.expectedRows)),
 row('indexPlan','Check index support for a selective lookup',{rows:positive,distinctValues:positive,minimumDistinct:positive,lookupFields:list(id),indexColumns:list(list(id),0),plan:z.enum(['scan','index'])},
  'Compare a high-cardinality lookup with the leading columns in the index catalog and a measured query plan.',
  x=>x.distinctValues>x.rows||x.distinctValues<x.minimumDistinct?null:
   !x.indexColumns.some(cols=>same(cols.slice(0,x.lookupFields.length),x.lookupFields))?x.plan==='index'?null:'No matching leading index was listed for the scanned lookup.':
    x.plan==='scan'?'The plan scanned despite an index candidate. Confirm selectivity.':true),
 row('queryFanout','Check for one child query per list item',{pageSizes:list(positive,2),childQueries:list(count,2),distinctParentIds:list(count,2),statementId:id},
  'Record repetitions of one child query and distinct parent IDs at two increasing page sizes. Batch the child lookup and compare again.',
  x=>x.pageSizes.length!==x.childQueries.length||x.pageSizes.length!==x.distinctParentIds.length||x.pageSizes.some((n,i)=>n!==x.distinctParentIds[i]||i&&n<=x.pageSizes[i-1])?null:
    x.pageSizes.every((n,i)=>x.childQueries[i]===n)?'The same child query ran once per parent at every tested size.':Math.max(...x.childQueries)<=1||null),
 row('lookup','Check a high-volume query plan',{rows:positive,highVolumeAt:positive,scanned:count,returned:positive,maxScanRatio:positive,indexUsed:z.boolean()},
  'Compare a measured query plan with the lookup budget and index choice.',
  x=>x.rows<x.highVolumeAt||x.returned>x.rows?null:!x.indexUsed&&x.scanned>x.returned*x.maxScanRatio?'A large scan exceeded the budget without an index.':true),
 row('queries','Bound list queries',{sizes:list(positive,3),queries:list(positive,3),maxAdditional:count},
  'Compare query counts at three or more increasing page sizes.',
  x=>x.sizes.length!==x.queries.length||x.sizes.some((v,i)=>i&&v<=x.sizes[i-1])?null:within(Math.max(...x.queries)-x.queries[0],x.maxAdditional,'additional queries')),
 row('memory','Bound retained memory at steady load',{retainedMiB:list(positive,5),allowedGrowthMiB:count,intervalSeconds:positive},
  'Compare post-collection samples under the same load after warmup. Inspect sustained growth before declaring a leak.',
  x=>x.retainedMiB.length>=9?retainedGrowth(x):within(x.retainedMiB.at(-1)-x.retainedMiB[0],x.allowedGrowthMiB,'MiB retained')),
 row('storage','Handle a full disk without partial writes',{availableBytes:count,requestedBytes:positive,writtenBytes:count,recoverableMessage:z.boolean()},
  'Use a bounded temporary store and verify an oversized write leaves no partial object and offers recovery.',
  x=>x.requestedBytes<=x.availableBytes?null:x.writtenBytes!==0?'The failed write left a partial object.':x.recoverableMessage||'There was no recovery message.')
]

for(const kind of ['request','webhook','job']){
  reliabilityTraces.push(row(kind+'Replay','Apply each '+kind+' operation once',{attempts:list(id,2),effects:list(id,0)},
    'Repeat an operation and include an independent one. Match one recorded effect to each distinct operation ID.',
    x=>new Set(x.attempts).size===x.attempts.length?null:same([...new Set(x.attempts)].sort(),[...x.effects].sort())||'The effects do not match the distinct operations.'))
}
