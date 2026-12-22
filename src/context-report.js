// Suppress project values in text reports. Keep line references and evidence type.
export function renderContext(replay){
 const rows=replay?.rows??[]
 const retries=rows.filter(r=>r.catalogId==='integration-timeouts'&&(r.retryTrace||r.reason))
 const configured=rows.filter(r=>r.setup?.length&&r.status!=='unknown')
 const uncertain=rows.filter(r=>r.isolatedDifference)
 const different=rows.filter(r=>r.status==='different'&&r.origin==='assertion')
 if(!(retries.length||configured.length||uncertain.length||different.length))return []
 const messages=['## What the examples showed']
 if(retries.length){
  messages.push('### What happens when an operation fails?')
  messages.push(retries[0].site+' · '+retries[0].symbol+' · original callback with a simulated dependency and virtual timers. No live jobs or measured latency.')
  for(const row of retries){
   const trace=row.retryTrace
   if(!trace){messages.push('- Unverified · '+row.reason);continue}
   messages.push('- '+(trace.failuresBeforeSuccess===0?'Immediate success':trace.failuresBeforeSuccess===1?'One transient failure':'Persistent failure')+' · '+trace.attempts+' attempts, reference '+row.expected.attempts+' · '+(trace.returned?'returned the success receipt':'stopped with the injected error')+' · '+trace.profile)
  }
  if(retries.some(x=>x.status==='different'))messages.push('Confirm the intended retry limit. A lower limit can end recovery sooner. A higher limit can delay feedback. Check for a safe retry or clear recovery action in the app before changing the limit.')
 }
 if(configured.length)messages.push(configured.length+' comparisons ran after applying the settings from their own tests. Each ran in a fresh copy of the module.')
 if(different.length){
  messages.push(different.length+' isolated results disagreed with the project’s tests. Reproduce the examples with the project’s normal fixtures before editing the app.')
  for(const x of different.slice(0,4))messages.push('- '+x.site+' · '+x.symbol+(x.clockUTC?' at '+x.clockUTC:'')+(typeof x.observed==='boolean'?' returned '+x.observed+' and disagreed with the assertion':' returned a different result')+(x.setup?.length?' after '+x.setup.join(', '):'')+'. Compare the expected output with the original test run, including its locale, clock and data.')
 }
 if(uncertain.length){
  messages.push(uncertain.length+' results need their original setup. They are excluded from comparisons and defect counts.')
  for(const x of uncertain.slice(0,4))messages.push('- '+x.site+' · '+x.symbol+' · '+x.reason+'. Restore the test fixture or mock and repeat the assertion.')
 }
 return messages
}
