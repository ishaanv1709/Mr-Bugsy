import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read=name=>JSON.parse(readFileSync('benchmarks/'+name+'.json'))
const proof=read('support-hours')
const failures=proof.injected.assertions.filter(x=>x.state==='regressed')
assert.equal(failures.length,2)
assert.deepEqual(failures.map(x=>x.id),proof.restored.assertions.filter(x=>x.state==='recovered').map(x=>x.id))
const lines=[
 '# When did the change affect customers?',
 '',
 '## A controlled regression on an existing support-hours feature',
 '',
 'We changed [the upstream source](https://github.com/'+proof.project+'/blob/'+proof.revision+'/'+proof.source+') only in a disposable copy. We moved closing time from 17:00 to 16:00 UTC. Two weekday examples that should show online now showed offline. Both recovered when we restored the original source. Thirteen other distinct examples stayed the same. The upstream project did not ship our injected change.',
 '',
 '| Project test | Actual mocked clock | Original | Earlier close | Restored |',
 '| --- | --- | --- | --- | --- |',
 ...failures.map(r=>'| [Line '+r.site.split(':').at(-1)+'](https://github.com/'+proof.project+'/blob/'+proof.revision+'/'+proof.test+'#L'+r.site.split(':').at(-1)+') | '+r.clockUTC+' | Online | Offline | Online |'),
 '',
 'The runner uses the time set in code. The helper sets minutes and seconds to zero even for descriptions that say 16:59. The 17 assertions contain 15 distinct clock and expectation cases. Bugsy previously reduced them to two because the public function takes no arguments. [Before and after evidence](../../benchmarks/support-hours.json).',
 '',
 '## Same-input comparisons',
 '',
 'NocoBase and Appwrite informed development. PostHog and Rocket.Chat were pinned in 2582b37 with the replay engine before source sampling. The display of clock values was added after the frozen comparison. Counts are isolated function and component examples. They exclude static matches and inferred models.',
 '',
 '| Sample | Compared | Agreements | Differences | Unknown | Prior IDs retained | Original controls out of 60 |',
 '| --- | --- | --- | --- | --- | --- | --- |'
]
const deltas=[]
for(const batch of ['context23','scenario24']){
 const before=read(batch==='context23'?'context23-context-after':batch+'-scenario-before')
 const after=read(batch+'-scenario-after')
 const pins=read(batch+'-pins')
 assert.equal(before.rows.length,pins.length)
 assert.equal(after.rows.length,pins.length)
 for(const [i,pin] of pins.entries()){
  const a=before.rows[i],b=after.rows[i]
  assert.equal(a.digest,b.digest)
  for(const r of [a,b]){
   assert.equal(r.project,pin.project)
   assert.equal(r.revision,pin.revision)
   assert.equal(r.summary.compared,r.observations.length)
   assert.equal(new Set(r.observations.map(x=>x.id)).size,r.observations.length)
   assert.equal(r.summary.unknown,r.unknown.length)
  }
  const old=new Map(a.observations.map(x=>[x.id,x]))
  const current=new Map(b.observations.map(x=>[x.id,x]))
  const lost=a.observations.filter(x=>!current.has(x.id))
  const gained=b.observations.filter(x=>!old.has(x.id))
  const changed=b.observations.filter(x=>old.has(x.id)&&old.get(x.id).status!==x.status)
  const fmt=k=>a.summary[k]+' → '+b.summary[k]
  lines.push('| ['+pin.project+'](https://github.com/'+pin.project+'/tree/'+pin.revision+') | '+['compared','consistent','different','unknown'].map(fmt).join(' | ')+' | '+(old.size-lost.length)+' / '+old.size+' | '+a.fixed.executed+' → '+b.fixed.executed+' |')
  deltas.push({...pin,digest:b.digest,lost,gained,changed})
 }
}
lines.push('','## Interpreting the fresh results','','All 170 earlier comparison IDs returned. Of the 46 additional results, 43 agreed and three disagreed on Rocket.Chat time-zone name expectations. Verify those with the upstream runtime before filing an issue. PostHog had 75 unresolved runtime calls or exceptions and 14 missing dependency or host capabilities. Rocket.Chat had 23 unresolved runtime calls or exceptions and four calls needing browser fixtures. Unknowns are excluded from returned comparisons.')
lines.push('','The previous Appwrite clock IDs omit the clock setting and are superseded. See [added, missing and changed IDs](../../benchmarks/scenario24-delta.json). More discovered examples can also mean more unknowns. A returned comparison is not an original catalog control. A disagreement can result from missing test context. No live apps or external user data were involved.','','## Reproduce','','Use Node 24, Git, Python 3 and the locked dependencies. The sample scripts read pinned archives. To reproduce the clock experiment use python scripts/context-sample.py --fresh and node scripts/support-hours.mjs. For the fresh pair use python scripts/scenario-sample.py --fresh. Set BUGSY_ENTRY to the absolute mcp.js of preview.2 and run node scripts/scenario-cohort.mjs --fresh. Unset it and run the same command in the frozen checkout. Omit --fresh to regenerate the earlier project results. Run node scripts/scenario-report.mjs for the paired report.','')
writeFileSync('benchmarks/scenario24-delta.json',JSON.stringify(deltas,null,2)+'\n')
writeFileSync('docs/reports/SCENARIO-REPORT.md',lines.join('\n'))
console.log(lines.filter(l=>l.startsWith('| [')).join('\n'))
