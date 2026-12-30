import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {scenarios} from '../src/security/scenarios.js'
const read=name=>JSON.parse(readFileSync('benchmarks/'+name+'.json'))
const baseline=read('unseen-execution').rows
const pins=read('fresh21-pins')
const cohorts=[read('recheck21-execution'),read('fresh21-execution')]
const freeze='255a0ba95cfd5a9e78e34c461a6ca3b3a23ca087'
const report=['# Application replay on twenty SaaS repositories','',
'The second cohort was pinned with the engine and sampler before source download in commit '+freeze+'. No repository installs or live service tests. Results reflect sampled source code, guest dependencies and synthetic input. An unresolved call counts as neither a pass nor a failure. Coverage of linked calls is distinct from coverage of all project features.','','## Read the numbers','','The fixed suite has 60 original controls. The table identifies any completed controls. Display encoding uses the original three strings and compares parsed text after a React static render. A calibration marker selects a text surface before any scored cases run. This verifies that surface alone. CSS imports may be omitted, and isolated JSX leaves are identified explicitly. This does not verify the surrounding app or deployed behavior. All static links, inferred models and browser field reconstructions are excluded.','']
const source=(r,site)=>{
 const cut=site.lastIndexOf(':')
 return 'https://github.com/'+r.project+'/blob/'+r.revision+'/'+site.slice(0,cut).split('/').map(encodeURIComponent).join('/')+'#L'+site.slice(cut+1)
}
const verified=[]
for(const [idx,{rows,totals:t}] of cohorts.entries()){
 assert.equal(rows.length,10)
 const sum=fn=>rows.reduce((v,r)=>v+fn(r),0)
 const ids=new Set(),modes={},reasons={}
 const lines=[]
 for(const [i,r] of rows.entries()){
  const original=(idx?pins:baseline)[i]
  assert.equal(r.project,original.project)
  assert.equal(r.revision,original.revision)
  const measured=new Set(r.observations.map(x=>x.id))
  assert.equal(measured.size,r.summary.compared)
  assert.equal(r.summary.linked,r.summary.compared+r.unknown.length)
  assert.equal(r.summary.compared,r.summary.consistent+r.summary.different)
  assert.equal(r.fixed.items.length,Object.keys(scenarios).length)
  if(!idx){
   assert.deepEqual(original.unknown.filter(x=>measured.has(x.id)).map(x=>x.id),r.resolved)
   assert.equal(r.unrecovered.length+r.resolved.length,original.unknown.length)
  }
  const complete=r.fixed.items.filter(x=>['consistent','different'].includes(x.status))
  assert.equal(complete.length,r.fixed.executed)
  for(const c of complete){
   ids.add(c.id)
   const v=scenarios[c.id]
   assert.equal(c.observations.length,v.length)
   for(const [j,o] of c.observations.entries()){
    assert.equal(o.vector,j)
    assert(o.attempted&&measured.has(o.id))
    assert.deepEqual(o.expected,v[j].expect)
    if(c.id==='display-encoding')assert.deepEqual(o.args,[v[j].input.label])
    if(o.status==='consistent')assert.deepEqual(o.observed,o.expected)
   }
   const mode=c.observations[0].origin
   modes[mode]=(modes[mode]??0)+1
  }
  for(const o of r.unknown)reasons[o.reason]=(reasons[o.reason]??0)+1
  const checks=complete.map(c=>{const o=c.observations[0];return '['+c.id+' ('+o.origin+')]('+source(r,o.site)+')'}).join(', ')||'None'
  lines.push('| ['+r.project+'](https://github.com/'+r.project+'/tree/'+r.revision+') | '+[r.files+' / '+r.eligible,idx?'n/a':original.summary.compared, r.summary.compared,r.summary.different,r.summary.unknown,idx?'n/a':r.resolved.length+' / '+original.unknown.length, checks].join(' | ')+' |')
  verified.push({project:r.project,completed:complete.map(c=>c.id),comparisons:r.summary.compared})
 }
 const linked=sum(r=>r.summary.linked)
 report.push(idx?'## Ten new projects':'## Ten previous projects','',
 t.compared+' of '+linked+' linked calls returned comparisons ('+(100*t.compared/linked).toFixed(1)+'%). '+t.consistent+' agreed, '+t.different+' differed and '+t.unknown+' could not be compared. '+sum(r=>Number(r.fixed.executed>0))+' projects completed at least one original control, covering '+ids.size+' distinct controls across the cohort. '+sum(r=>r.summary.skipped)+' additional unsupported cases or syntax instances were skipped during extraction.','',
 ...(idx?[]:[t.recovered+' of the 1,168 prior unknown IDs returned outputs. '+(1168-t.recovered)+' prior IDs remain unverified. Prior samples are retained byte for byte and augmented with dependencies and UI files.','']),
 '| Project | Sample / eligible files | Before | Compared | Different | Unknown | Recovered | Completed control and source |','|---|---:|---:|---:|---:|---:|---:|---|',...lines,'','### Execution modes','',...Object.entries(modes).map(([k,v])=>'* '+k+' ('+v+')'),'','### Missing results','',...Object.entries(reasons).map(([k,v])=>'* '+k+' ('+v+')'),'')
 for(const r of rows)if(r.differences.length)report.push('### '+r.project+' discrepancies','',...r.differences.map(x=>'* ['+x.site+']('+source(r,x.site)+') · '+x.symbol+' · '+x.id+' · check the original test harness before attributing this result to the upstream project.'),'')
}
report.push('## Reproduction','','Use the source checkout containing these scripts, Node 24 and Python 3. Install the pinned project dependencies with npm ci --ignore-scripts. The Python sampler reads source archives as text. Every project gets its own MCP process. The sampler prioritizes JS and TS test pairs, relevant components and their imports, with a cap of 600 files. The MCP function replay path runs local examples without a network or provider. Dependency versions supplied by Bugsy may differ from upstream. A successful comparison is not an upstream test suite run.','','~~~sh','python scripts/unseen-sample.py','python scripts/application-sample.py','node scripts/application-cohort.mjs','python scripts/application-sample.py --fresh','node scripts/application-cohort.mjs --fresh','node scripts/application-report.mjs','~~~','')
writeFileSync('docs/reports/APPLICATION-REPORT.md',report.join('\n'))
console.log(verified.length,'verified reports')
