import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const read=p=>JSON.parse(readFileSync(p))
const pins=read('benchmarks/final28-pins.json')
const frozen=read('benchmarks/final28-results.json')
const next=read('benchmarks/final28-followup.json')
assert.equal(pins.length,10)
assert.equal(frozen.length,10)
assert.equal(next.length,10)
const measured=c=>c.attempted&&['consistent','different'].includes(c.status)
function check(entry){
 const {cases,summary,controls}=entry
 assert.equal(new Set(cases.map(c=>c.id)).size,cases.length)
 assert.equal(cases.filter(measured).length,summary.compared)
 for(const name of ['consistent','different','unknown'])assert.equal(cases.filter(c=>c.status===name).length,summary[name])
 assert.equal(summary.compared+summary.unknown,cases.length)
 assert.equal(controls.length,new Set(controls).size)
}
function diff(a,b){
 const completed=s=>new Map(s.cases.filter(measured).map(c=>[c.id,c.status]))
 const x=completed(a),y=completed(b)
 const oldUnknown=a.cases.filter(c=>c.status==='unknown').map(c=>c.id)
 const retained=[...x.keys()].filter(id=>y.has(id))
 return {retained,changed:retained.filter(id=>x.get(id)!==y.get(id)),lost:[...x.keys()].filter(id=>!y.has(id)),added:[...y.keys()].filter(id=>!x.has(id)),resolved:oldUnknown.filter(id=>y.has(id)),stillUnknown:oldUnknown.filter(id=>b.cases.some(c=>c.id===id&&c.status==='unknown')),unlinked:oldUnknown.filter(id=>!b.cases.some(c=>c.id===id))}
}
const data=pins.map(({project,revision},i)=>{
 const a=frozen[i],b=next[i]
 for(const r of [a,b]){
  assert.equal(r.project,project)
  assert.equal(r.revision,revision)
  check(r.before);check(r.after)
 }
 assert.equal(a.digest,b.digest)
 assert.deepEqual(a.after,b.before)
 const file='.migration-runs/final28/'+i+'.json'
 if(existsSync(file))assert.equal(createHash('sha256').update(JSON.stringify(read(file).files)).digest('hex'),a.digest)
 const stages=[a.before,a.after,b.after]
 return {project,revision,files:a.files,eligible:a.eligible,digest:a.digest,stages:stages.map(({summary,controls})=>({...summary,controls})),blind:diff(a.before,a.after),followup:diff(a.after,b.after),overall:diff(a.before,b.after),differences:b.after.cases.filter(c=>c.status==='different')}
})
const sum=fn=>data.reduce((t,d)=>t+fn(d),0)
const series=fn=>[0,1,2].map(i=>sum(d=>fn(d.stages[i])))
const line=s=>s.join(' → ')
const totals=['compared','consistent','different','unknown','skipped','executedContracts'].map(k=>[k,series(s=>s[k])])
const controlCounts=series(s=>s.controls.length)
const positive=series(s=>Number(s.compared>0))
const projects=series(s=>Number(s.controls.length>0))
const stats=[1,2].map(i=>{
 const deltas=data.map(d=>d.stages[i].compared-d.stages[0].compared)
 return {wins:deltas.filter(n=>n>0).length,ties:deltas.filter(n=>!n).length,losses:deltas.filter(n=>n<0).length,volumeGate:positive[i]===10&&deltas.every(n=>n>=0)}
})
const table=data.map(d=>'| '+[d.project,d.files+'/'+d.eligible,...['compared','different','unknown','controls'].map(k=>line(d.stages.map(s=>k==='controls'?s.controls.length:s[k]))),d.overall.lost.length].join(' | ')+' |').join('\n')
const counts=Object.fromEntries(['blind','followup','overall'].map(k=>[k,Object.fromEntries(Object.keys(data[0][k]).map(x=>[x,sum(d=>d[k][x].length)]))]))
const report=`# Mr Bugsy • ten pinned projects

Read each sequence as baseline 255a0ba → frozen preview.6 → follow-up preview.7. The first comparison used ten unseen revisions. The last used those same inputs after investigating the misses. Only the first comparison is blind. The pre-registered volume gate was ${stats[0].volumeGate?'met':'missed'} on the blind run. On retest it was ${stats[1].volumeGate?'met':'missed'}.

| Project | Sample / eligible files | Completed | Disagree | Unknown | Original controls / 60 | Baseline IDs lost on retest |
|---|---:|---:|---:|---:|---:|---:|
${table}

## What ran

${totals.map(([k,s])=>'- '+k+'  '+line(s)).join('\n')}
- Projects with at least one completed comparison  ${line(positive)}
- Projects with a completed original control  ${line(projects)}
- Completed project-control pairs out of 600  ${line(controlCounts)}
- Distinct original categories on retest  ${[...new Set(data.flatMap(d=>d.stages[2].controls))].join(', ')}

Compared means that the local MCP invoked an isolated call and obtained a comparable output. A project assertion, a function, a test file and an original control have different denominators. Unknown includes unresolved attempts. Skipped counts parser exclusions separately. The sampler prioritizes JS/TS tests and direct dependencies, up to 600 files per project. No full application boot, database, browser session or live service was verified. Samples can omit most of a monorepo.

## Continuity

${Object.entries(counts).map(([name,c])=>'- '+name+'  '+c.retained+' IDs retained, '+c.changed+' changed outcome, '+c.lost+' dropped, '+c.added+' added. Of earlier unknowns, '+c.resolved+' completed, '+c.stillUnknown+' remained unknown and '+c.unlinked+' were absent.').join('\n')}

IDs are exact runner identities within each project. A changed setup can produce a new ID. See benchmarks/final28-delta.json for each list and benchmarks/final28-results.json and final28-followup.json for sites, reasons and outcomes.

## What changed for customers

Immich search examples now use the test's own record builders and indexed expected results. The runner refuses unsupported mutations and shared references in this path. Nested undefined values now survive result transport. Unsupported explicit global stubs are left unknown. A guest missing Intl.Segmenter may split a family emoji. Verify that behavior in the intended browser before changing application code.

Remaining disagreements are reproduction leads only.

${data.flatMap(d=>d.differences.map(c=>'- '+d.project+' '+c.site+' '+c.symbol+' '+(c.contextWarning||''))).join('\n')||'None.'}

## Historical check

The separate Midday replay used the upstream import tests from e0b6d22af1cd64f76097348c012aec194730cc95 against that revision and its parent 1a9dfdc35dff5245fa50de7a034ccf4f241c7c08. Four invalid amount inputs changed from two exceptions and two zeroes to NaN. The other 54 stayed unchanged. This reproduces an upstream correction. No new customer defect is claimed. See benchmarks/midday-pair-preview7.json.

## Reproduction

Run python scripts/final28-sample.py --fresh. From the project with dependencies installed, set BASELINE_ENTRY to the absolute path of the baseline mcp.js and CANDIDATE_ENTRY to the extracted preview.6 mcp.js. Run node scripts/final28.mjs. Then set CANDIDATE_ENTRY to the extracted preview.7 mcp.js and run node scripts/final28.mjs --followup. Run node scripts/final28-report.mjs to verify the receipts. Use an empty .migration-runs/final28 directory for a fresh run. Existing receipts cache completed pairs. These runs shared the local dependency tree. Time limits can change the number of completed calls.
`
writeFileSync('benchmarks/final28-delta.json',JSON.stringify({stats,counts,totals,controlCounts,projects,positive,data},null,2)+'\n')
writeFileSync('docs/reports/FINAL-COMPARISON.md',report)
console.log({stats,counts,totals:Object.fromEntries(totals),controlCounts,positive,projects})
