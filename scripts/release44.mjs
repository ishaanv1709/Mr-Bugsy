import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {gzipSync,gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const read=p=>JSON.parse(gunzipSync(readFileSync(p)))
const old=read('benchmarks/paired43.json.gz')
const early=read('benchmarks/paired42.json.gz')
const current=read('benchmarks/whole44.json.gz')
const file='benchmarks/holdouts44.json.gz'
const capture=process.argv.includes('--capture')
const holdouts=capture?old.slice(10).map((_,i)=>read(join(i<10?process.env.BUGSY_BLIND:process.env.BUGSY_LAST,'release44-'+i%10+'.gz'))):read(file)
const runs=current.concat(holdouts)
assert.equal(runs.length,30)
assert.equal(new Set(runs.map(x=>x.meta.project)).size,30)
const lines=['# Mr Bugsy 0.21.1 · 30 project comparisons','','Each row compares isolated JavaScript and TypeScript functions with examples from the project’s own tests. We enumerated each pinned source archive and indexed supported files. We did not boot the applications, run native suites or measure security coverage. Unlinked tests are outside the denominator. Zero linked examples provide no evidence.','', 'The first holdout was measured before and after tuning. The second was frozen after those changes. The final column of results includes a later change to how test-defined mock helpers are handled. An isolated output difference requires native reproduction.','']
const rows=[]
for(let i=0;i<30;i++){
 const [base,intermediate]=old[i],now=runs[i]
 const first=i<20?early[i][1]:intermediate
 assert.equal(now.version,'0.21.1')
 assert.deepEqual(now.meta,base.meta)
 const byId=r=>new Map(r.rows.map(c=>[c.id,c]))
 const measured=c=>c?.attempted&&['consistent','different'].includes(c.status)
 const before=byId(base),after=byId(now)
 assert.equal(after.size,now.rows.length)
 assert.equal(after.size,before.size)
 const counts={gained:0,lost:0,changed:0}
 for(const [id,c] of after){
  assert(before.has(id))
  const prior=before.get(id)
  if(!measured(prior)&&measured(c))counts.gained++
  if(measured(prior)&&!measured(c))counts.lost++
  if(measured(prior)&&measured(c)&&c.status!==prior.status)counts.changed++
 }
 assert.equal(now.rows.filter(measured).length,now.summary.compared)
 assert.equal(now.summary.compared,base.summary.compared+counts.gained-counts.lost)
 assert.equal(now.rows.filter(c=>c.status==='different').length,now.summary.different)
 assert.equal(now.summary.compared+now.summary.unknown,after.size)
 rows.push({project:now.meta.project,commit:now.meta.revision,files:now.meta.eligible,linked:after.size,before:base.summary.compared,first:first.summary.compared,final:now.summary.compared,...counts,different:now.summary.different,unknown:now.summary.unknown})
}
for(let j=0;j<3;j++){
 const group=rows.slice(10*j,10*j+10)
 lines.push('## '+['Development projects','First holdout','Second holdout'][j],'','| Project | Files | Linked | 0.21.0 | First candidate | 0.21.1 | Gained | Lost | Changed prior outcome | Different | Unknown |','|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|')
 const vals=group.map(({project,commit,...stats})=>Object.values(stats))
 group.forEach(({project,commit},k)=>lines.push('| ['+project+'](https://github.com/'+project+'/tree/'+commit+') | '+vals[k].join(' | ')+' |'))
 lines.push('| Total | '+vals[0].map((_,k)=>vals.reduce((sum,v)=>sum+v[k],0)).join(' | ')+' |','')
}
lines.push('## Reproduce','','Run `node scripts/compare42.mjs`, `node scripts/compare42.mjs --tuned` and `node scripts/release44.mjs` to recount the saved runs. For a new run use a separate empty BUGSY_FULL directory for each group, set BUGSY_UNSEEN to 42 or 43 for the holdouts, and leave it unset for the first group. Run `python scripts/full41.py` then `node scripts/run41.mjs` with Node 24 and dependencies from the lockfile. Timings and runtime setup can affect results.','')
if(capture)writeFileSync(file,gzipSync(JSON.stringify(holdouts)))
writeFileSync('docs/reports/FUNCTIONAL-RESULTS.md',lines.join('\n'))
console.log(lines.filter(l=>l.startsWith('| Total')).join('\n'))
