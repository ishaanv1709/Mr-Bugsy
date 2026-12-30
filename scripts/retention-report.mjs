import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
const read=name=>JSON.parse(readFileSync('benchmarks/'+name+'.json'))
const before=read('fresh21-execution').rows,after=read('retention27')
const [platform]=read('retention-settings')
const demo=read('expectations-demo')
assert.equal(demo.plain.summary.different,0)
assert.equal(demo.checked.pair.priorExpectations.regressed,2)
assert.equal(demo.checked.pair.counts.recovered,0)
assert.equal(demo.checked.release,'Release blocked')
const lines=['# Did passing tests hide a change?','','In a disposable copy of [Appwrite Console](https://github.com/'+demo.project+'/tree/'+demo.revision+'), the demo shifts weekday closing time from 17:00 to 16:00 UTC and changes the two affected test expectations. The same 15 current examples now pass. Comparing the parent reveals that two earlier expectations regressed. Restoring the files removes those differences. This is a controlled demonstration. It is not a claim about an upstream defect.','','| Earlier example | Parent | Changed behavior |','|---|---|---|']
for(const r of demo.checked.pair.priorExpectations.rows)lines.push('| '+r.clockUTC+' | '+r.oldOutput+' | '+r.newOutput+' |')
lines.push('','From the installed checkout with Node 24 and Git, run `npm run demo:expectations`. It verifies two pinned source files, runs a temporary local repo through stdio MCP and the CLI, and writes current.md, checked.md, cli.md and restored.md in the printed directory. [Machine-readable results](../../benchmarks/expectations-demo.json).','','## Did the original ten projects keep their results?','','These are repeat measurements on previously seen inputs. The original run used 255a0ba. The second run used the extracted preview.5 package on the same pinned source files. The historical-expectations feature and platform-setting follow-up came afterward. New comparisons may reflect more linked examples. Unknowns and static evidence are excluded from comparisons.','','| Project | Compared | Old result IDs retained | Old unknown IDs resolved | Differences | Unknown | Original controls out of 60 |','| --- | --- | --- | --- | --- | --- | --- |')
assert.equal(before.length,10)
assert.equal(after.length,before.length)
const ledger=[]
for(const [i,left] of before.entries()){
 const right=after[i]
 for(const k of ['digest','revision','project','files'])assert.equal(left[k],right[k])
 const old=new Map(left.observations.map(x=>[x.id,x.status]))
 const current=new Map(right.observations.map(x=>[x.id,x.status]))
 assert.equal(current.size,right.summary.compared)
 const lost=left.observations.filter(x=>!current.has(x.id)).map(x=>({...x,reason:right.unknown.find(y=>y.id===x.id)?.reason??'missing'}))
 const gained=right.observations.filter(x=>!old.has(x.id))
 const changed=right.observations.filter(x=>old.has(x.id)&&old.get(x.id)!==x.status)
 const resolved=left.unknown.filter(x=>current.has(x.id))
 ledger.push({project:left.project,digest:left.digest,lost,gained,changed,resolved})
 const pair=k=>left.summary[k]+' → '+right.summary[k]
 lines.push('| ['+left.project+'](https://github.com/'+left.project+'/tree/'+left.revision+') | '+pair('compared')+' | '+(old.size-lost.length)+' / '+old.size+' | '+resolved.length+' | '+pair('different')+' | '+pair('unknown')+' | '+left.fixed.executed+' → '+right.controls.length+' |')
}
const old=after.find(x=>x.project===platform.project)
assert.equal(old.digest,platform.digest)
const settings=platform.observations.filter(x=>x.testFlags?.length)
const recovered=new Set(settings.map(x=>x.withoutFlags).filter(id=>old.unknown.some(y=>y.id===id)))
assert(settings.length>0)
const retained=old.observations.filter(o=>platform.observations.some(x=>x.id===o.id))
lines.push('','881 of the 882 prior comparison IDs returned. The one missing result previously disagreed in Outline’s split-view test. The test needs a click and timer setup, so that example is now unknown. No existing unknown was resolved on its original ID in this run. [Identity ledger](../../benchmarks/retention-ledger.json).','','## Separate platform follow-up','','Using the same '+old.files+' Outline files, comparison count moved from '+old.summary.compared+' to '+platform.summary.compared+'. '+retained.length+' of '+old.summary.compared+' existing comparison IDs returned. '+settings.length+' returned comparisons included a getter supplied by a test and a boolean assigned in its setup. These cover '+recovered.size+' previously unresolved example identities before distinguishing platform settings. The new IDs include the settings. The full follow-up has '+platform.summary.unknown+' unresolved examples. [Raw follow-up](../../benchmarks/retention-settings.json).','','These are selected test assertions, not full suite execution. A changed expectation can be intentional. Review it before changing code. Incomplete imports, fixture setup or a renamed assertion can leave gaps.','','To reproduce the original replay, regenerate .migration-runs/fresh21 with python scripts/application-sample.py --fresh, point BUGSY_ENTRY to the extracted preview.5 mcp.js and run node scripts/retention-cohort.mjs. Unset BUGSY_ENTRY, then run node scripts/retention-cohort.mjs --settings, npm run demo:expectations and node scripts/retention-report.mjs.','')
writeFileSync('benchmarks/retention-ledger.json',JSON.stringify(ledger,null,2)+'\n')
writeFileSync('docs/reports/RETENTION-REPORT.md',lines.join('\n'))
console.log(lines.at(-6),ledger.reduce((n,r)=>n+r.lost.length,0),'lost',ledger.reduce((n,r)=>n+r.changed.length,0),'changed')
