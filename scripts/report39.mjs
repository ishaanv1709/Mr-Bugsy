import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const read=name=>JSON.parse(gunzipSync(readFileSync('benchmarks/'+name+'.json.gz')))
const baseline=read('holdout37-results'), now=read('release39')
assert.equal(now.length,10)
assert.equal(new Set(baseline.map(x=>x.project)).size,10)
const lines=[], totals={before:0,after:0,recovered:0,gained:0,unknown:0,different:0}
const projects=baseline.map((r,i)=>{
 const m=now[i]
 assert.equal(m.project,r.project)
 assert.equal(m.digest,r.digest)
 assert.equal(m.version,'0.20.0')
 const result=new Map(m.outcomes.map(c=>[c.id,c.status]))
 assert.equal(result.size,m.outcomes.length)
 assert.equal(result.size,r.current.cases.length)
 const cases=r.current.cases.map(c=>{
  const status=result.get(c.id)
  assert(['unknown','consistent','different'].includes(status))
  if(c.status==='consistent')assert.equal(status,'consistent')
  if(c.status==='different')assert.notEqual(status,'unknown')
  const detail=m.details.find(x=>x.id===c.id)
  if(status==='unknown')assert(detail?.reason)
  return {id:c.id,symbol:c.symbol,site:c.site,before:c.status,after:status,reason:detail?.reason,fixture:detail?.fixture}
 })
 const count=(p)=>cases.filter(p).length
 const stats={before:count(c=>c.before!=='unknown'),after:count(c=>c.after!=='unknown'),recovered:count(c=>c.before==='different'&&c.after==='consistent'),gained:count(c=>c.before==='unknown'&&c.after!=='unknown'),unknown:count(c=>c.after==='unknown'),different:count(c=>c.after==='different')}
 assert.equal(stats.after,m.summary.compared)
 assert.equal(stats.gained,m.delta.gained.length)
 assert.equal(stats.recovered,m.delta.recovered.length)
 for(const key in totals)totals[key]+=stats[key]
 lines.push('| '+[r.project,...Object.values(stats)].join(' | ')+' |')
 return {project:r.project,revision:r.revision,stats,cases}
})
assert.equal(totals.before,1190)
assert.equal(totals.after+totals.unknown,1595)
assert.equal(totals.recovered,17)
assert.equal(totals.different,0)
const intro='The same 1,595 linked examples were replayed through the MCP on ten frozen source samples. '+totals.after+' completed, up from 1,190. '+totals.gained+' previously unknown examples ran. All 17 earlier differences agreed after restoring test context. '+totals.different+' differences remain and '+totals.unknown+' examples still lack a result.'
const scope='Follow-up on previously seen inputs, up to 600 files each. These are isolated function comparisons. They do not count toward the 60-control catalog or establish full application behavior. No upstream application was modified.'
writeFileSync('public-demo/examples.json',JSON.stringify({version:now[0].version,intro,scope,totals,projects}))
writeFileSync('docs/reports/REPLAY-RESULTS.md',['# Mr Bugsy 0.20.0',intro,scope,'## What changed','Unleash used mocked timezone offsets. Dagster used elapsed time. Saleor grouped calendar dates with fake clocks. Canvas expected numeric locale sorting. Mr Bugsy now replays those inputs in isolation. Fixed dates use a synthetic UTC calendar. Idle time advances at the function boundary without replaying DOM events. The earlier differences were insufficient evidence of product defects.','| Project | Earlier | Now | Differences cleared | Newly measured | Unknown | Different |\n|---|---:|---:|---:|---:|---:|---:|',...lines,'','## Verify','Run node scripts/report39.mjs to check the receipts and rebuild the report. For a fresh execution use the pinned sample instructions in FUNCTIONAL-AUDIT.md and run node scripts/transport39.mjs with BUGSY_SAMPLES set. Use Node 24. The public demo links every example to its source assertion.'].join('\n\n').replaceAll('|\n\n|','|\n|')+'\n')
console.log(intro)