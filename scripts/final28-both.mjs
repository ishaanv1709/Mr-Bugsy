import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import './final28-report.mjs'
const read=p=>JSON.parse(readFileSync('benchmarks/'+p+'.json'))
const earlier=read('fresh21-execution').rows,previous=read('retention27'),current=read('retention28')
const fresh=read('final28-followup'),delta=read('final28-delta')
assert.equal(current.length,10)
assert.equal(new Set([...current,...fresh].map(r=>r.project)).size,20)
const total=(items,fn)=>items.reduce((sum,x)=>sum+fn(x),0)
const table=current.map((r,i)=>{
 for(const x of [earlier[i],previous[i]])for(const k of ['revision','project','digest'])assert.equal(x[k],r[k])
 assert.equal(r.summary.compared,r.observations.length)
 assert.equal(r.summary.unknown,r.unknown.length)
 assert.equal(r.summary.compared,r.summary.consistent+r.summary.different)
 for(const c of r.controls){
  assert.equal(c.required,c.observations.length)
  assert(c.observations.every(o=>o.attempted&&['consistent','different'].includes(o.status)))
 }
 return '| '+[r.project,earlier[i].summary.compared,previous[i].summary.compared,r.summary.compared,r.summary.different,r.summary.unknown,r.controls.length].join(' | ')+' |'
})
const all=[...current,...fresh.map(r=>r.after)]
const counts=Object.fromEntries(['compared','consistent','different','unknown','skipped'].map(k=>[k,total(all,r=>r.summary[k])]))
const totalControls=total(all,r=>r.controls.length)
const scopes=all.filter(r=>r.controls.length).length
const earlyCounts=[earlier,previous,current].map(a=>total(a,x=>x.summary.compared))
const earlyUnknown=[earlier,previous,current].map(a=>total(a,x=>x.summary.unknown))
const gates=current.map((r,i)=>Math.sign(r.summary.compared-earlier[i].summary.compared))
const reasons=Object.entries(Object.groupBy([...current.flatMap(r=>r.unknown),...fresh.flatMap(r=>r.after.cases.filter(c=>c.status==='unknown'))],x=>x.reason)).map(([reason,items])=>[reason,items.length]).sort((a,b)=>b[1]-a[1])
assert.equal(total(reasons,a=>a[1]),counts.unknown)
const mid=read('midday-pair-preview7')
assert.equal(mid.counts.recovered,4)
assert.equal(mid.counts.unchanged,54)
assert.equal(mid.counts.unverified,0)
const intro=`# Mr Bugsy • 20-project functional replay

Preview.7 returned outputs on ${all.filter(r=>r.summary.compared>0).length}/20 sampled projects. Across both groups, ${counts.compared} comparisons completed, ${counts.consistent} agreed and ${counts.different} differed. Another ${counts.unknown} remained unknown. Parser exclusions are separate (${counts.skipped}). Original coverage is limited to ${totalControls}/1,200 project-control pairs across ${scopes}/20 projects. These are isolated functional results. They cannot establish release readiness or security.

## Earlier ten on identical inputs

| Project | Earlier | Preview.6 | Preview.7 | Different | Unknown | Original /60 |
|---|---:|---:|---:|---:|---:|---:|
${table.join('\n')}

Completed comparisons went from ${earlyCounts.join(' → ')}. Unknowns went from ${earlyUnknown.join(' → ')}. Against the earlier run, ${gates.filter(x=>x>0).length} improved, ${gates.filter(x=>x===0).length} tied and ${gates.filter(x=>x<0).length} declined. These are the saved fresh21 samples. The separate APPLICATION-REPORT.md records 1,022 of the original 1,168 unknown IDs recovered on augmented samples, with 146 still unresolved. Those IDs belong to a different group.

### Earlier group disagreements to reproduce

${current.flatMap(r=>r.observations.filter(o=>o.status==='different').map(o=>'- '+r.project+' '+o.site+' '+o.symbol)).join('\n')||'None.'}

Two Langfuse examples require precise numeric source tokens. In a separate capability check, JSON.parse passed the source token for 1e500 to its reviver on Node 24.14.1 and omitted it on the QuickJS guest. Recheck in the native runtime before attributing a precision bug to Langfuse. The Appsmith cases cover drag coordinates and Italian number grouping. Both still need native project confirmation.

### Why calls remain unknown across both groups

${reasons.map(([k,n])=>'- '+n+' '+k).join('\n')}

A runtime exception alone cannot distinguish an unavailable dependency from application behavior. Verify these in the project's native test environment before assigning a defect.

## Accounting for the second group's apparent failures

The two Metabase mismatches were comparison errors. JSON serialization dropped undefined object properties and turned undefined array entries into null. Both now agree. The tldraw array example at line 244 reappears under a different ID with signed zero preserved. The family emoji case at string.test.ts line 18 remains unknown because the guest lacks Intl.Segmenter. Six Payload examples use global setup unavailable to the runner. All six are now unknown, including four that previously agreed. No previous unknown ID in this group was converted to a pass.

Run node scripts/retention-cohort.mjs --preview7 with BUGSY_ENTRY pointing at the extracted MCP and the earlier sample cache present. Generate both tables from saved evidence with node scripts/final28-both.mjs.

`
writeFileSync('docs/reports/FINAL-COMPARISON.md',intro+readFileSync('docs/reports/FINAL-COMPARISON.md','utf8'))
console.log({earlyCounts,earlyUnknown,gates,counts,scopes,totalControls})
