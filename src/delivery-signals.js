// Inspect ordinary implementation evidence only in projects with a related workflow.
// Text matches never count as measured outcomes.
const rules=[
 ['circuit-breaker',/fetch\(|axios\.|http\.get|requests\.|provider\.send/i,/circuit.?breaker|opossum|half.?open|cockatiel/i,'Compare provider calls before and during the cooldown.'],
 ['job-heartbeat',/enqueue|new Worker\(|queue\.add|celery/i,/heartbeat|lease(Duration|Timeout)|lockRenewTime|stalledInterval/i,'Compare heartbeat gaps with the job lease under steady load.'],
 ['retry-bound',/\bretry\b|backoff/i,/max(?:imum)?(?:Attempts|Retries)|retryLimit|retries\s*:\s*\d+|attempts\s*:\s*\d+/i,'Count attempts and elapsed time for a failed operation.'],
 ['cache-fill',/cache\.(?:get|set)|redis\.get/i,/singleflight|singleFlight|coalesce|inFlight|requestCollaps|cache\.wrap/i,'Compare unique cold keys with upstream calls at the same time.'],
 ['payment-reconciliation',/stripe|checkout|refund|paymentIntent/i,/reconcil|settlementJob|matchTransactions/i,'Match each provider transaction to the latest completed reconciliation run.'],
 ['ledger',/stripe|checkout|refund|paymentIntent/i,/ledger|journalEntry|paymentAudit|balanceTransaction/i,'Compare captured cents and each refund to signed ledger entries.'],
 ['release-marker',/deploy|createServer|app\.listen|next\.config/i,/BUILD_ID|GIT_SHA|COMMIT_SHA|x-build|x-release|RELEASE_VERSION/i,'Compare the build shown by the serving process with the expected revision.'],
 ['progressive-rollout',/deploy|rollout|kubernetes|replicas:/i,/canary|trafficWeight|setWeight|progressiveDelivery|rollingUpdate/i,'Compare rollout percentages with error rates at each step.'],
 ['rate-response',/rateLimit|rate_limit|throttle|too many requests/i,/rate-?limit-(?:remaining|reset|limit)|retry-after|standardHeaders\s*:\s*true/i,'Confirm consumers can read retry guidance in an ordinary recorded response.'],
 ['migration-window',/migrations?\/|ALTER TABLE|schema\.prisma/i,/lock_timeout|backfill|statement_timeout|CREATE INDEX CONCURRENTLY/i,'Measure lock duration on a staging copy and reconcile backfill counts.']
]
export function deliverySignals(files){
 const code=files.filter(f=>!/(?:^|\/)(?:test[s]?|fixtures?|examples?|__tests__|docs)\//i.test(f.path)&&!/\.(?:test|spec)\./.test(f.path)&&!/\.(md|json|html)$/i.test(f.path))
 const result=[]
 for(const [id,context,marker,acceptance] of rules){
  const relevant=code.find(f=>context.test(f.path+'\n'+f.content))
  if(!relevant)continue
  const match=code.find(f=>marker.test(f.path+'\n'+f.content))
  result.push({id,context:relevant.path,evidence:match?.path??null,status:match?'implementation signal':'not verified',acceptance})
 }
 for(const f of code.slice(0,2000)){
  if(!/\.(?:js|ts|tsx|py|rb|go|java|jsx)$/.test(f.path))continue
  const literal=/\b(?:fetch|axios\.(?:get|post)|requests\.(?:get|post))\(\s*["']https?:\/\/(?:localhost|127\.0\.0\.1)(?:[:/]|["'])/i.exec(f.content)
  if(literal){
   result.push({id:'fixed-local-dependency',status:'needs review',context:f.path,evidence:f.path+':'+f.content.slice(0,literal.index).split('\n').length,acceptance:'Check whether this call is development-only. Verify the configured service destination in the deployed build.'})
   if(result.length>=20)break
  }
 }
 return result
}
