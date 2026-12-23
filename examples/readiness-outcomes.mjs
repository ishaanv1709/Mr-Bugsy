// All identifiers and measurements are synthetic. A changed field represents a second run.
export const cases = {
 indexPlan:[{rows:1000,distinctValues:1000,minimumDistinct:500,lookupFields:['code'],indexColumns:[['code']],plan:'index'},{indexColumns:[['city','code']],plan:'scan'}],
 queryFanout:[{pageSizes:[10,50],childQueries:[1,1],distinctParentIds:[10,50],statementId:'item'},{childQueries:[10,50]}],
 draftResume:[{totalFields:8,entered:['city','country'],resumed:['country','city'],beforeDigest:'v1',afterDigest:'v1'},{resumed:['city']}],
 cancelRemoval:[{events:['request','prompt','cancel','close'],before:'v1',after:'v1'},{events:['request','commit'],after:null}],
 undoRemoval:[{before:'v1',removedCount:1,undoWindowMs:5000,elapsedMs:1000,restoredCount:1,after:'v1'},{after:'v2'}],
 links:[{channel:'email',expectedRoute:'welcome',finalRoute:'welcome',httpStatus:200},{finalRoute:'missing',httpStatus:404}],
 rateAdvice:[{status:429,retryAfterSeconds:15,resetSeconds:null},{retryAfterSeconds:null}],
 free:[{promised:['create','save'],completed:['save','create'],paidSteps:0},{completed:['create']}],
 helpSteps:[{documented:['edit','save'],observed:['edit','save']},{observed:['edit','submit']}],
 marketing:[{publishedView:'revA',currentView:'revA',publishedCaptions:['share'],currentCaptions:['share']},{currentView:'revB'}],
 switchPlan:[{originalPlan:'basic',requestedPlan:'pro',activePlan:'pro',beforeDraft:'one',afterDraft:'one',beforeStep:'edit',afterStep:'edit'},{afterDraft:null}],
 continuity:[{guestDraft:'same',signedInDraft:'same',guestItems:2,signedInItems:2},{signedInItems:0}],
 schedule:[{instant:'2026-03-08T07:15:00Z',displayed:'2026-03-08T03:15:00-04:00',zone:'America/New_York',shownLocal:'2026-03-08T03:15'},{shownLocal:'2026-03-08T02:15'}],
 locale:[{locale:'de-DE',amount:1240.5,date:'2026-05-01',numberText:'1.240,5',dateText:'1.5.2026'},{numberText:'1,240.5'}],
 search:[{intent:'invoices',resultLabels:[['invoices'],['receipts']],top:1},{resultLabels:[['receipts'],['invoices']]}],
 filter:[{before:['a','b'],expected:['b'],after:['b']},{after:['a','b']}],
 exportFile:[{advertisedFormat:'CSV',parsedFormat:'csv',records:8,imported:8,sourceDigest:'set1',importedDigest:'set1'},{parsedFormat:'json'}],
 deletion:[{deadlineHours:24,elapsedHours:25,before:20,remaining:1,retentionExceptions:1},{remaining:2}],
 support:[{request:'a',replyTo:'a',replyKind:'human',elapsedMinutes:60,targetMinutes:90},{replyKind:'automated',elapsedMinutes:95}],
 settlementCopy:[{promisedSeconds:10,elapsedSeconds:7},{elapsedSeconds:11}],
 breaker:[{threshold:3,failedAt:[0,10,20],cooldownMs:100,subsequentCalls:[120],observedUntil:150},{subsequentCalls:[119]}],
 timeoutBudget:[{deadlineMs:5000,dependencyBudgetMs:3200,timeoutMs:1000,maxAttempts:3,backoffsMs:[100,100]},{timeoutMs:1001}],
 failedJob:[{job:'A',maxAttempts:4,attempts:4,deadLetterJob:'A'},{deadLetterJob:null}],
 heartbeat:[{startedMs:0,observedMs:1500,heartbeatMs:[500,1000],maxSilenceMs:500,deadlineMs:2500},{heartbeatMs:[500]}],
 degrade:[{optionalService:'AI',failedRequests:1,expected:['save'],completed:['save'],fallbackCharacters:20},{fallbackCharacters:0}],
 cacheFill:[{parallelMisses:10,distinctKeys:1,originCalls:1},{originCalls:10}],
 capacity:[{available:4,concurrentRequests:2,acceptedQuantities:[2,2],remaining:0},{acceptedQuantities:[3,2]}],
 reconcile:[{maxAgeMinutes:60,minutesSinceRun:40,providerTransactions:10,matchedTransactions:10},{minutesSinceRun:null}],
 refund:[{capturedCents:1000,refundsCents:[300,200],balanceCents:500,ledgerDeltas:[1000,-200,-300]},{ledgerDeltas:[1000,-500]}],
 failover:[{from:'west',to:'east',elapsedSeconds:10,targetSeconds:20,committedRevision:4,recoveredRevision:4,successfulRequests:1},{recoveredRevision:3}],
 logging:[{requests:100,structuredEvents:100,totalEvents:200,maxEventsPerRequest:2},{totalEvents:201}],
 trace:[{expectedHops:['web','jobs'],observedHops:['web','jobs'],traceIds:['X','X']},{traceIds:['X',null]}],
 version:[{expected:'v2',reported:'v2'},{reported:null}],
 drift:[{reference:['one','two'],candidate:['one','three'],allowedDifferences:[1]},{candidate:['four','three']}],
 flag:[{expected:false,missing:false,unavailable:false},{missing:true}],
 rollout:[{percent:[10,50,100],errorRates:[0.01,0.01,0.01],maxError:0.05},{errorRates:[0.01,0.06,0.01]}],
 migration:[{lockMs:5,budgetMs:10,expectedRows:20,updatedRows:20},{lockMs:11}],
 lookup:[{rows:50000,highVolumeAt:5000,scanned:500,returned:500,maxScanRatio:10,indexUsed:true},{scanned:50000,indexUsed:false}],
 queries:[{sizes:[1,10,100],queries:[2,2,3],maxAdditional:2},{queries:[2,11,101]}],
 memory:[{retainedMiB:[10,11,12,13,14],allowedGrowthMiB:5,intervalSeconds:60},{retainedMiB:[10,13,16,19,22]}],
 storage:[{availableBytes:10,requestedBytes:20,writtenBytes:0,recoverableMessage:true},{writtenBytes:10}]
}
for(const k of ['request','job','webhook'])cases[k+'Replay']=[{attempts:['one','two','one'],effects:['one','two']},{effects:['one','two','one']}]
export function fixture(broken=false){
 const observations=Object.fromEntries(Object.entries(cases).map(([id,[row,change]])=>[id,{...row,...(broken?change:{})}]))
 return {version:1,recordedAt:new Date(Date.now()-3000).toISOString(),build:'v2',observations}
}
