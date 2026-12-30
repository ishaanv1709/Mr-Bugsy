import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
const read=p=>JSON.parse(readFileSync('benchmarks/'+p+'.json'))
const followup=process.argv.includes('--followup')
const rows=read(followup?'replay34-results':'holdout33-results'),pins=read('holdout33-pins')
assert.equal(rows.length,10)
assert.equal(new Set(rows.map(r=>r.project)).size,10)
const total=fn=>rows.reduce((sum,r)=>sum+fn(r),0)
const summary=[],notes=[]
for(const [i,r] of rows.entries()){
 if(followup){
  const frozen=read('holdout33-results')[i]
  assert.deepEqual(r.previous,frozen.current)
  assert.equal(r.digest,frozen.digest)
 }
 assert.equal(r.project,pins[i].project)
 assert.equal(r.revision,pins[i].revision)
 assert.match(r.digest,/^[a-f0-9]{64}$/)
 const [old,next]=[r.previous,r.current].map((run,index)=>{
  assert.equal(run.version,'0.20.0-preview.'+(9+index+Number(followup)))
  const measured=run.cases.filter(c=>c.attempted&&['different','consistent'].includes(c.status))
  const byId=new Map(measured.map(c=>[c.id,c.status]))
  assert.equal(byId.size,run.completed)
  assert.equal(run.cases.length,run.unknown+run.completed)
  assert.equal(measured.filter(c=>c.status==='different').length,run.different)
  return byId
 })
 assert.deepEqual(r.dropped,[...old.keys()].filter(k=>!next.has(k)))
 assert.deepEqual(r.added,[...next.keys()].filter(k=>!old.has(k)))
 assert.deepEqual(r.changed,[...old.keys()].filter(k=>next.has(k)&&next.get(k)!==old.get(k)))
 const base='https://github.com/'+r.project
 summary.push('| ['+r.project+']('+base+'/tree/'+r.revision+') | '+[r.sampled+'/'+r.eligible,old.size,next.size,r.previous.unknown+' → '+r.current.unknown,r.current.different,r.dropped.length,r.changed.length].join(' | ')+' |')
 for(const c of r.current.cases.filter(c=>c.status==='different')){
  const [path,line]=c.site.split(':')
  notes.push('- '+r.project+' · '+c.symbol+' · ['+c.site+']('+base+'/blob/'+r.revision+'/'+path.split('/').map(encodeURIComponent).join('/')+'#L'+line+') · '+(old.get(c.id)==='different'?'also differed previously':'new disagreement'))
 }
}
const matched=total(r=>Number(r.current.completed>0&&r.current.completed>=r.previous.completed&&!r.dropped.length))
const ties=total(r=>Number(r.current.completed===r.previous.completed))
const wins=total(r=>Number(r.current.completed>r.previous.completed))
const reasonCounts={}
for(const r of rows)for(const c of r.current.cases)if(c.status==='unknown')reasonCounts[c.reason]=(reasonCounts[c.reason]??0)+1
const report=[followup?'# Same ten projects • preview.10 to preview.11':'# Ten fresh projects • preview.9 to preview.10','',
followup?'Follow-up after investigating the zero-result project. New CommonJS and namespace support found additional assertion calls in Zulip. These are isolated function comparisons. The upstream harness and state changes outside each selected call were omitted. The initial blind result remains in HOLDOUT33.md.':'Initial blind comparison.', '',matched+'/10 returned an output, met or exceeded the prior completed count and retained all previous IDs. '+wins+' increased, '+ties+' tied, '+(10-wins-ties)+' decreased. '+total(r=>r.dropped.length)+' prior IDs disappeared and '+total(r=>r.changed.length)+' changed outcome.','',
'| Project | Files / eligible | Before | After | Unknown | Different now | Lost IDs | Changed |','|---|---:|---:|---:|---:|---:|---:|---:|',...summary,'',
'Completed comparisons went from '+total(r=>r.previous.completed)+' to '+total(r=>r.current.completed)+'. '+total(r=>r.current.completed-r.current.different)+' agreed with the sampled expectations. '+total(r=>r.current.different)+' disagreed. '+total(r=>r.current.unknown)+' linked examples remain unknown. Unlinked tests are outside this denominator.','',
'## Disagreements to reproduce','',
'These are isolated calls. Missing setup, runtime differences or a mismatch in the project itself can produce a disagreement. Reproduce in the project environment before changing production behavior.','',...notes,'',
'## Unresolved examples','',...Object.entries(reasonCounts).sort((a,b)=>b[1]-a[1]).map(([reason,n])=>'- '+n+' · '+reason),'',
'## Scope and reproduction','',
'Commit 461fb69 froze the ten revisions before collection. Each pair shared identical sampled files. The driver used the packaged code locally with a shared dependency tree, alternating order by project. It called the packaged replay engine directly. No full app or upstream test suite was installed. Browser journeys, catalog vectors, generated cases, and security checks were excluded. This is a functional regression study. Equal counts alone cannot establish broader usefulness.','',
'Use a fresh temporary directory for BUGSY_SAMPLES. Set BUGSY_PREVIOUS and BUGSY_CURRENT to the extracted package roots for preview.9 and preview.10. Install dependencies. Run python scripts/final28-sample.py --holdout, node scripts/holdout33.mjs, then node scripts/holdout33-report.mjs. The driver caches completed comparisons in BUGSY_SAMPLES. The report script can check the committed receipts alone.','']
if(followup)report.push('## Replaying the follow-up','','Start with the original receipts and sample cache. Set BUGSY_CURRENT to the extracted preview.11 folder and use preview.9 for BUGSY_PREVIOUS. Run node scripts/holdout33.mjs --followup and node scripts/holdout33-report.mjs --followup. This reuses the preview.10 receipt for each identical input.','','The twelve reverse_linkify_text disagreements share a test block that updates linkifier rules before checking the output. The runner did not apply that configuration. Verify the entire block in its native harness before drawing a conclusion.','')
writeFileSync(followup?'docs/reports/REPLAY34.md':'docs/reports/HOLDOUT33.md',report.join('\n'))
console.log(report.slice(2,17).join('\n'))

