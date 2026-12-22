// Suppress project values in text reports. Keep line references and evidence type.
export function renderContext(replay){
 const rows=replay?.rows??[]
 const configured=rows.filter(r=>r.setup?.length&&r.status!=='unknown')
 const uncertain=rows.filter(r=>r.isolatedDifference)
 const different=rows.filter(r=>r.status==='different'&&r.origin==='assertion')
 if(!(configured.length||uncertain.length||different.length))return []
 const messages=['## What the examples showed']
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
