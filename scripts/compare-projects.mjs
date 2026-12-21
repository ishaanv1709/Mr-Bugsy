import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {bindings} from '../src/security/auto-bind.js'
import {customerChecks} from '../src/customer-checks.js'
import {replayExamples} from '../src/example-replay.js'
import {bindings as previous} from '../.migration-runs/v18/src/security/auto-bind.js'
import {customerChecks as previousChecks} from '../.migration-runs/v18/src/customer-checks.js'
const root='.migration-runs/automatic19/'
const rows=[]
const targets=JSON.parse(readFileSync('benchmarks/automatic-19-projects.json'))
for(const [i,p] of targets.entries()){
 const input=JSON.parse(readFileSync(root+i+'.json'))
 assert.equal(input.revision,p.revision)
 assert.equal(input.project,p.project)
 const files=input.files
 Object.defineProperty(files,'coverage',{value:{analyzed:files.length,truncated:input.truncated}})
 const old=previous(files),now=bindings(files)
 const before=previousChecks(files),after=customerChecks(files)
 const replay=await replayExamples(files)
 const counts=x=>({matched:x.matched,partial:x.partial,modeled:x.modeled,ambiguous:x.ambiguous,unmatched:x.unmatched})
 const digest=createHash('sha256').update(JSON.stringify(files)).digest('hex')
 assert.equal(digest,JSON.parse(readFileSync('benchmarks/automatic-19-frozen.json')).rows[i].digest)
 const summary={...p,digest,files:files.length,eligible:input.eligible,truncated:input.truncated,before:{catalog:counts(old),projectChecks:0,sourceExamples:before.summary,links:before.existing.count},after:{catalog:counts(now),projectChecks:now.project.summary,sourceExamples:after.summary,forms:replay.forms,replay:replay.summary},
 differences:now.project.rows.filter(x=>x.status==='different'),modelDifferences:after.checks.filter(c=>c.status==='different'),mismatches:replay.rows.filter(r=>r.status==='different'),reasons:{}}
 for(const row of replay.rows)if(row.reason)summary.reasons[row.reason]=(summary.reasons[row.reason]??0)+1
 writeFileSync(root+i+'-report.json',JSON.stringify({...summary,project:now.project,examples:replay.rows,models:after.checks},null,2))
 console.log(p.project,files.length,old.matched,now.matched,now.project.summary.matched,summary.differences.length,after.summary.consistent,after.summary.different,after.summary.unresolved,before.existing.count,replay.summary.compared,replay.summary.different,replay.summary.unknown)
 rows.push(summary)
}
writeFileSync('.migration-runs/latest-comparison.json',JSON.stringify({scope:'Pinned source snapshots. Static, source-derived and isolated guest evidence kept separate. No application deployment or full upstream test suite.',rows},null,2)+'\n')
