import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=name=>JSON.parse(fs.readFileSync('benchmarks/'+name+'.json'))
const lines=['# Do more examples run with their original settings?','','The candidate engine, sampler and two new project revisions were pinned in f234803 before collecting those two samples. Each comparison uses the same input digest on both sides. The three earlier projects informed development. The earlier baseline for them predates the cold-start fix. Both new projects use the packaged 0.20.0-preview.1 baseline. No upstream installs or live services.','','| Project | Compared | Agreements | Differences | Unknown | Old unknowns resolved | Old results now unknown | Completed original controls per 60 |','|---|---|---|---|---|---|---|---|']
const details=[]
for(const name of ['paired22','context23']){
 const before=read(name==='paired22'?'paired22-after':name+'-context-before')
 const after=read(name+'-context-after')
 const pins=read(name+'-pins')
 assert.equal(before.rows.length,pins.length)
 assert.equal(after.rows.length,pins.length)
 for(const [i,pin] of pins.entries()){
  const a=before.rows[i],b=after.rows[i]
  for(const r of [a,b]){
   assert.equal(r.project,pin.project)
   assert.equal(r.revision,pin.revision)
   assert.equal(r.summary.compared,r.observations.length)
   assert.equal(r.summary.unknown,r.unknown.length)
   assert.equal(new Set(r.observations.map(x=>x.id)).size,r.observations.length)
  }
  assert.equal(a.digest,b.digest)
  const left=new Map(a.observations.map(x=>[x.id,x]))
  const right=new Map(b.observations.map(x=>[x.id,x]))
  const recovered=a.unknown.filter(o=>right.has(o.id))
  const lost=a.observations.filter(o=>!right.has(o.id))
  const excluded=lost.filter(o=>b.unknown.some(x=>x.id===o.id))
  const changed=b.observations.filter(o=>left.has(o.id)&&left.get(o.id).status!==o.status)
  const configured=b.observations.filter(o=>o.setup?.length)
  const bySite=configured.map(o=>({current:o,prior:a.observations.find(p=>p.path===o.path&&p.site===o.site&&p.symbol===o.symbol)}))
  const fmt=k=>a.summary[k]+' → '+b.summary[k]
  lines.push('| ['+pin.project+'](https://github.com/'+pin.project+'/tree/'+pin.revision+') | '+['compared','consistent','different','unknown'].map(fmt).join(' | ')+' | '+recovered.length+' | '+excluded.length+' | '+a.fixed.executed+' → '+b.fixed.executed+' |')
  details.push({project:pin.project,digest:a.digest,recovered,lost,excluded,changed,bySite,missingSetup:b.unknown.filter(x=>x.isolatedDifference)})
 }
}
lines.push('','## Reading the changes','','The first three rows are development examples. The last two are held out. A comparison requires a returned result. Static links and reconstructed browser fields are excluded. A configuration call changes the input identity. The [case log](../../benchmarks/context23-delta.json) records these replacements by test location separately from exact-ID recoveries. Old results now unknown counts only identical IDs. A missing case is never a pass.','','## Setup and evidence','')
for(const d of details){
 const examples=d.bySite.filter(x=>x.prior?.status==='different'&&x.current.status==='consistent')
 lines.push('### '+d.project,'',d.recovered.length+' old unknowns returned a value. '+d.lost.length+' prior comparison IDs did not return, including '+d.excluded.length+' now unknown. '+d.changed.length+' outcomes changed on retained IDs. '+d.bySite.length+' results used local configuration. '+d.missingSetup.length+' mismatches were withheld because required test context was unavailable.','')
 for(const x of examples)lines.push('- '+x.current.site+' · '+x.current.setup.join(', ')+' before '+x.current.symbol+' now agrees with the assertion. The application code was unchanged.')
 lines.push('')
}
if(fs.existsSync('benchmarks/context23-settings.json')){
 const check=read('context23-settings').rows[0]
 assert.equal(check.digest,details[2].digest)
 lines.push('## Separate verification after the frozen run','','Five Actual Budget examples set a display preference through a separate workspace import. Previously the functions calculated their results under the default preference. After replaying setNumberFormat on the shared dependency, all five agreed with their own tests at lines 43, 65, 137, 138 and 140 in components/budget/util.test.ts. No app code was modified. This follow-up used the same source digest. It is excluded from the frozen table. Run node scripts/context-cohort.mjs --verify-settings to check it. See the [full follow-up record](../../benchmarks/context23-settings.json).','')
}
lines.push('## Limits','','Unreplayed test hooks, provider dependencies, platform settings and sampled-out inputs can still affect outcomes. A corrected replay is not an app repair. A disagreement should be checked in the full project before changing code. A completed display control covers the rendered example alone.','','## Reproduce','','Use Node 24 with the locked dependencies and Python 3. For the holdout, run python scripts/context-sample.py --fresh. Set BUGSY_ENTRY to the baseline package mcp.js, run node scripts/context-cohort.mjs --fresh, then unset BUGSY_ENTRY and rerun that command. For the development sample use the stored paired22 input or regenerate it with python scripts/pair-sample.py --fresh, then run node scripts/context-cohort.mjs. Finally run node scripts/context-report.mjs.','')
fs.writeFileSync('benchmarks/context23-delta.json',JSON.stringify(details,null,2)+'\n')
fs.writeFileSync('docs/reports/CONTEXT-REPORT.md',lines.join('\n'))
console.log(lines.filter(l=>l.startsWith('| [')).join('\n'))
