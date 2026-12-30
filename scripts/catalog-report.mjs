import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read=file=>JSON.parse(readFileSync('benchmarks/'+file+'.json','utf8'))
const original=read('recheck-execution'), unseen=read('unseen-execution')
const ids=read('unknown-320')
const pins=read('unseen-pins')
assert.equal(unseen.rows.length,10)
for(const [i,p] of pins.entries()){
 assert.equal(unseen.rows[i].project,p.project)
 assert.equal(unseen.rows[i].revision,p.revision)
}
for(const {i,ids:old} of ids){
 assert.deepEqual(original.rows[i].resolved,old)
 assert.equal(new Set(old).size,old.length)
}
function table(data){
 const {totals:t,rows}=data
 const output=[t.executed+' of '+t.projects+' projects returned a comparison. '+t.compared+' completed, '+t.consistent+' agreed, '+t.different+' differed, '+t.unknown+' unknown. '+t.fixed+' full original control executions.','','| Revision | Sample / eligible | Original fully executed | Compared | Different | Unknown |','|---|---:|---:|---:|---:|---:|']
 for(const r of rows){
  assert.equal(r.fixed.items.length,60)
  assert.equal(r.summary.compared,r.observations.length)
  assert.equal(r.observations.length,r.summary.consistent+r.summary.different)
  output.push('| ['+r.project+'](https://github.com/'+r.project+'/tree/'+r.revision+') | '+[r.files+' / '+r.eligible,r.fixed.executed,r.summary.compared,r.summary.different,r.summary.unknown].join(' | ')+' |')
 }
 return output
}
const affected=unseen.rows.flatMap(r=>r.contracts.filter(c=>c.different))
const withheld=affected.reduce((a,c)=>a+c.different+c.consistent,0)
const out=['# Execution report','','## Interpretation','','Zero confirmed upstream defects. The frozen run produced '+unseen.totals.compared+' raw comparisons. Twelve disagreements involve URL parsing in a QuickJS guest without the URL global. The remaining disagreement involves a clipboard test with a mocked document API that isolated replay omits. Excluding all '+withheld+' comparisons for these functions, including matching outputs, leaves '+(unseen.totals.compared-withheld)+' agreements. This is a conservative review of identified runner limitations, not proof that every remaining comparison is valid. The tables and JSON below retain unadjusted results.','','The runner did not execute a complete original control on either cohort. There were 1,097 holdout cases with missing dependencies or host features and 71 with exceptions or unsupported runtime behavior. Dub had no comparable outputs. The sample contains 250 files per project. The existing reader excluded one .mts configuration in Linkwarden. After a memory failure in the shared process, the harness restarted MCP per repository, retaining the original engine and files.','','','## Ten held-out SaaS projects','','The engine, pins and sampling protocol were committed at 9b6d7cdae4b1e1e734805ba76f6c2f16c84122f1 before source download. Each sample favors pairs of tests and implementation files. All results come from isolated function calls through the local MCP. Static links, reconstructed browser fields, models and missing outputs do not count. The 60-control runner requires one unambiguous function and comparable outputs for every original vector. No deployment, provider or live customer journey was tested.','',...table(unseen),'','## Previous cohort','',...table(original),'','The 94 formatting and 226 slug examples were matched against the original unresolved case IDs. Node Intl supplies bounded locale operations. The guest loads pinned text dependencies, with one equivalent Unicode flag substitution for a locale normalization pattern. Additional unsupported test syntax is outside the linked-case counts.','','## Holdout evidence','']
for(const r of unseen.rows){
 const reasons={}
 for(const {reason} of r.unknown)reasons[reason]=(reasons[reason]??0)+1
 out.push('### '+r.project,'',r.contracts.filter(c=>c.executed).slice(0,12).map(c=>c.symbol+' in '+c.path+' ('+(c.different+c.consistent)+')').join(', ')||'No comparable outputs.','', 'Unknown cases by reason '+JSON.stringify(reasons),'')
 for(const c of r.differences.slice(0,15)){
  const [path,line]=c.site.split(':')
  out.push('* ['+c.site+'](https://github.com/'+r.project+'/blob/'+r.revision+'/'+path.split('/').map(encodeURIComponent).join('/')+'#L'+line+') · '+c.id+' · '+c.origin+' · '+(c.args?JSON.stringify(c.args)+' expected '+JSON.stringify(c.expected)+' and returned '+JSON.stringify(c.observed):'Reproduce the original assertion in its own test environment before drawing a conclusion.'))
 }
 out.push('')
}
out.push('## Reproduce','','Use a checkout containing the frozen runner, Node 24, npm dependencies and Python 3. Run python scripts/sample-projects.py, python scripts/unseen-sample.py, node scripts/catalog-cohort.mjs, node scripts/catalog-cohort.mjs --unseen and node scripts/catalog-report.mjs. The execution files include every fixed-control status and all measured case IDs.','')
writeFileSync('docs/reports/CATALOG-REPORT.md',out.join('\n'))
