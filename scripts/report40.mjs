import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const read=name=>JSON.parse(gunzipSync(readFileSync('benchmarks/'+name+'.json.gz')))
const start=read('holdout37-results'),prior=read('release39'),latest=read('release40')
const version='0.20.1'
for(const group of [start,prior,latest]){
 assert.equal(group.length,10)
 assert.equal(new Set(group.map(p=>p.project)).size,10)
}
const lines=[],totals={before:0,after:0,gained:0,consistent:0,different:0,unknown:0}
const reasons=new Map()
const projects=start.map((r,i)=>{
 const a=prior[i],b=latest[i]
 assert.equal(a.version,'0.20.0')
 assert.equal(b.version,version)
 assert.equal(a.revision,b.revision)
 for(const row of [a,b]){
  assert.equal(row.project,r.project)
  assert.equal(row.digest,r.digest)
  assert.equal(row.summary.files,r.sampled)
  assert.equal(row.outcomes.length,r.current.cases.length)
  assert.equal(new Set(row.outcomes.map(c=>c.id)).size,row.outcomes.length)
 }
 const cases=r.current.cases.map(c=>{
  const before=a.outcomes.find(x=>x.id===c.id).status,after=b.outcomes.find(x=>x.id===c.id).status
  const old=a.details.find(x=>x.id===c.id),detail=b.details.find(x=>x.id===c.id)
  assert(['unknown','consistent','different'].includes(after))
  if(before!=='unknown')assert.equal(after,before)
  if(after==='unknown'){
   assert(detail?.reason)
   reasons.set(detail.reason,(reasons.get(detail.reason)||0)+1)
  }
  return {id:c.id,symbol:c.symbol,site:c.site,original:c.status,before,after,previousReason:old?.reason,reason:detail?.reason,fixture:detail?.fixture}
 })
 const count=fn=>cases.filter(fn).length
 const stats={before:count(c=>c.before!=='unknown'),after:count(c=>c.after!=='unknown'),gained:count(c=>c.before==='unknown'&&c.after!=='unknown'),consistent:count(c=>c.after==='consistent'),different:count(c=>c.after==='different'),unknown:count(c=>c.after==='unknown')}
 assert.equal(stats.before,a.summary.compared)
 assert.equal(stats.after,b.summary.compared)
 assert.equal(stats.unknown,b.summary.unknown)
 assert.equal(stats.different,b.summary.different)
 assert.deepEqual(new Set(b.delta.gained),new Set(cases.filter(c=>c.before==='unknown'&&c.after!=='unknown').map(c=>c.id)))
 for(const key in totals)totals[key]+=stats[key]
 lines.push('| ['+r.project+'](https://github.com/'+r.project+'/tree/'+r.revision+') | '+Object.values(stats).join(' | ')+' |')
 return {project:r.project,revision:r.revision,stats,cases}
})
assert.equal(totals.before,1271)
assert.equal(totals.after-totals.before,totals.gained)
assert.equal(totals.consistent+totals.different,totals.after)
assert.equal([...reasons.values()].reduce((a,b)=>a+b,0),totals.unknown)
assert.equal(totals.after+totals.unknown,1595)
assert.equal(projects.flatMap(p=>p.cases.filter(c=>c.original==='different'&&c.after==='consistent')).length,17)
const intro='Mr Bugsy 0.20.1 completed '+totals.after+' of 1,595 examples ('+(100*totals.after/1595).toFixed(1)+'%). Version 0.20.0 completed 1,271 (79.7%). The new runtime measured '+totals.gained+' more examples and retained every earlier result. '+totals.different+' outputs differ from expectations. '+totals.unknown+' remain unknown.'
const scope='Same ten public samples, up to 600 files per project. Each was replayed through the MCP folder tool. These isolated comparisons do not start the full apps or measure the 60 security controls.'
const blockers=[...reasons].sort((a,b)=>b[1]-a[1])
writeFileSync('public-demo/examples.json',JSON.stringify({version,baseline:'0.20.0',intro,scope,totals,blockers,projects}))
writeFileSync('docs/reports/REPLAY-RESULTS.md',['# Mr Bugsy 0.20.1','',intro,'',scope,'','| Project | 0.20.0 | 0.20.1 | Added | Agreed | Different | Unknown |','|---|---:|---:|---:|---:|---:|---:|',...lines,'| **Total** | '+Object.values(totals).join(' | ')+' |','','## What changed','','Generated parsers share a runtime inside each isolated example. The runner can load more pinned packages, follow destructured and CommonJS exports, use explicit per-test settings and decode textarea values with parse5. It never counts a missing import as a passing example. The original 17 discrepancies remain resolved under the recorded test conditions.','', '## Remaining blockers','',...blockers.map(([k,v])=>'- '+v+' · '+k),'','## Verify','','[Explore individual assertions](https://saas-audit-mcp-demo.vercel.app/demo/#examples) or [download the comparison](https://saas-audit-mcp-demo.vercel.app/examples.json). Run node scripts/report40.mjs on the checkout to verify the receipts. For a new execution use Node 24, install dependencies, set BUGSY_SAMPLES to a new directory, then run python scripts/final28-sample.py --holdout37 and node scripts/transport40.mjs. The MCP replay checks each sample digest before execution. This run resumed after the first six verified projects when two Druid calls hit a deadline. The only engine change after the checkpoint added the SQL parser to the parser budget. The replay verified that the first six samples do not reference that dependency. Timing limits can change how many parser examples complete on a busy machine. A timeout is counted as unknown.',''].join('\n'))
console.log(intro)