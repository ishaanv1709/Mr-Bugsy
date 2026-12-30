import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {gzipSync,gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const read=p=>JSON.parse(gunzipSync(readFileSync(p)))
const pins=JSON.parse(readFileSync('benchmarks/holdout37-pins.json'))
const former=read('benchmarks/release40.json.gz')
const earlier=read('benchmarks/holdout37-results.json.gz')
const archive='benchmarks/delta47.json.gz'
const previous=read('benchmarks/whole44.json.gz')
function compact(runs){
 return runs.map((run,i)=>{
  const base=previous[i]
  assert.deepEqual(run.meta,base.meta)
  const current=new Map(run.rows.map(r=>[r.id,r]))
  for(const row of base.rows){
   const next=current.get(row.id)
   assert(next,'Lost comparison '+row.id)
   if(row.status!=='unknown')assert.equal(next.status,row.status,'Changed outcome '+row.id)
   if(JSON.stringify(row)===JSON.stringify(next))current.delete(row.id)
  }
  const {summary,revision,version}=run
  return {summary,revision,version,updates:[...current.values()]}
 })
}
function restore(deltas){
 return deltas.map(({updates,...rest},i)=>{
  const base=previous[i],table=new Map(base.rows.map(r=>[r.id,r]))
  for(const row of updates)table.set(row.id,row)
  return {...rest,meta:base.meta,rows:[...table.values()]}
 })
}
const capture=process.argv.includes('--capture')
const raw=capture?pins.map((_,i)=>read(resolve(process.env.BUGSY_FULL,(process.env.BUGSY_RUN||'release')+'-'+i+'.gz'))):null
const v46=restore(read('benchmarks/delta46.json.gz'))
const deltas=capture?compact(raw):read(archive)
const runs=restore(deltas)
assert.equal(runs.length,10)
for(const [i,r] of runs.entries()){
 const m=new Map(r.rows.map(x=>[x.id,x]))
 for(const row of v46[i].rows){
  assert(m.has(row.id),'Lost ID '+row.id)
  if(row.status!=='unknown')assert.equal(m.get(row.id).status,row.status,'Prior outcome changed '+row.id)
 }
}
assert.equal(new Set(runs.map(r=>r.meta.project)).size,10)
const totals={},reasons=new Map(),lines=[],diff=[]
const measured=x=>x==='consistent'||x==='different'
const projects=runs.map(({meta,version,summary,rows,revision},i)=>{
 const {project,revision:commit}=meta
 assert.deepEqual({project,revision:commit},pins[i])
 assert.equal(version,'0.22.1')
 assert.equal(former[i].project,project)
 assert.equal(earlier[i].revision,commit)
 assert.equal(former[i].digest,earlier[i].digest)
 assert(summary.whole)
 assert.equal(summary.files,meta.eligible)
 assert.equal(summary.eligible,rows.length)
 const old=new Map(former[i].outcomes.map(c=>[c.id,c.status]))
 const existing=new Map(earlier[i].current.cases.map(c=>[c.id,c]))
 const current=new Map(rows.map(c=>[c.id,c]))
 assert.equal(current.size,rows.length)
 assert.equal(old.size,existing.size)
 const cases=[]
 for(const id of new Set([...old.keys(),...current.keys()])){
  const before=old.get(id)??'new',entry=current.get(id),after=entry?.status??'absent'
  const {site,symbol}=entry??existing.get(id)
  assert(['absent','consistent','different','unknown'].includes(after))
  if(measured(after))assert(entry.attempted)
  const reason=entry?.reason??(entry?undefined:'No longer linked in full index')
  if(after==='unknown'){
   assert(reason)
   reasons.set(reason,(reasons.get(reason)??0)+1)
  }
  if(after==='different'){
   const [path,line]=site.split(':')
   diff.push('- '+project+' · ['+symbol+' at line '+line+'](https://github.com/'+project+'/blob/'+commit+'/'+path.split('/').map(encodeURIComponent).join('/')+'#L'+line+')')
  }
  cases.push({id,before,after,symbol,site,reason,testMocks:entry?.testMocks,environment:entry?.environment})
 }
 const count=p=>cases.filter(p).length
 const stats={tree:meta.total,files:summary.files,omitted:meta.invalid,original:old.size,before:count(c=>measured(c.before)),retained:count(c=>measured(c.before)&&measured(c.after)),gained:count(c=>c.before==='unknown'&&measured(c.after)),lost:count(c=>measured(c.before)&&!measured(c.after)),changed:count(c=>measured(c.before)&&measured(c.after)&&c.before!==c.after),after:count(c=>c.before!=='new'&&measured(c.after)),remaining:count(c=>c.before!=='new'&&!measured(c.after)),newlyLinked:count(c=>c.before==='new'),extra:count(c=>c.before==='new'&&measured(c.after)),eligible:rows.length,compared:count(c=>measured(c.after)),different:count(c=>c.after==='different'),unknown:count(c=>c.after==='unknown'),absent:count(c=>c.after==='absent'),excluded:summary.excluded,skipped:summary.skipped}
 assert.equal(stats.compared,summary.compared)
 assert.equal(stats.different,summary.different)
 assert.equal(stats.unknown,summary.unknown)
 assert.equal(stats.compared,stats.after+stats.extra)
 assert.equal(stats.eligible,stats.compared+stats.unknown)
 assert.equal(stats.original,stats.after+stats.remaining)
 assert.equal(stats.after,stats.before+stats.gained-stats.lost)
 for(const key in stats)totals[key]=(totals[key]??0)+stats[key]
 lines.push('| ['+project+'](https://github.com/'+project+'/tree/'+commit+') | '+[stats.files,stats.before,stats.after,stats.remaining,stats.compared,stats.eligible,stats.different,stats.unknown].join(' | ')+' |')
 return {project,revision:commit,sourceDigest:revision,stats,cases}
})
assert.equal(totals.original,1595)
assert.equal(totals.before,1440)
assert.equal(totals.files,48182)
assert.equal(totals.tree,148708)
const t=totals,pct=(a,b)=>(100*a/b).toFixed(1)+'%'
const intro='On the original 1,595 examples, completed comparisons went from 1,440 (90.3%) to '+t.after+' ('+pct(t.after,1595)+'). '+t.gained+' of the original 155 unknowns ran. '+t.lost+' prior comparisons were lost and '+t.changed+' changed outcome.'
const scope='Across all ten pinned trees, Mr Bugsy indexed 48,182 supported source and configuration files. It completed '+t.compared+' of '+t.eligible+' linked examples ('+pct(t.compared,t.eligible)+'). '+t.different+' outputs differed and '+t.unknown+' remain unknown. Isolated function replay does not start the applications or measure the 60 security controls.'
const blockers=[...reasons].sort((a,b)=>b[1]-a[1])
const report={version:'0.22.1',baseline:'0.20.1',intro,scope,totals,blockers,projects}
if(capture)writeFileSync(archive,gzipSync(JSON.stringify(deltas)))
writeFileSync('public-demo/examples.json',JSON.stringify(report))
writeFileSync('docs/reports/REPLAY-RESULTS.md',['# Mr Bugsy 0.22.1 · Whole project replay','',intro,'',scope,'','| Project | Indexed files | Original completed before | Original completed now | Original unresolved | All completed | All linked | Different | Unknown |','|---|---:|---:|---:|---:|---:|---:|---:|---:|',...lines,'| Total | '+[t.files,t.before,t.after,t.remaining,t.compared,t.eligible,t.different,t.unknown].join(' | ')+' |','','## Reading this report','','The first comparison keeps the original IDs fixed. An absent ID counts as unresolved. The full index added '+t.newlyLinked+' distinct examples, of which '+t.extra+' completed. '+t.absent+' original IDs were absent. Only completed calls count as execution. Unknown results never count as passes.','', 'The input was the same ten public Git commits as the previous sample. The archive reader examined 148,708 files. It selected JavaScript and TypeScript source and project manifests, skipping dependency folders, declaration files, non-code assets and unsupported languages. '+t.omitted+' supported paths were unreadable or larger than 16 MiB. This measures supported linked expectations, not every test in those repositories. The replay excludes security probes, uses isolated guests, does not run repository install scripts and can omit setup, browser state and service dependencies. Timing and installed library versions can affect results.','','## Outputs to reproduce in the original test harness','','These are differences in isolated execution. None is a confirmed defect in the upstream product.','',...diff,'','## Unknowns by reason','',...blockers.map(([k,v])=>'- '+v+' · '+k),'','## Reproduce','','Use Node 24 and Python 3. Install dependencies from the lockfile. Run `node scripts/report41.mjs` to recompute the report from the published receipts. For a fresh run set BUGSY_FULL to an empty working directory, run `python scripts/full41.py`, then `node scripts/run41.mjs` and `node scripts/report41.mjs --capture`. The last command replaces the local evidence and report. Preserve the original for comparison. Each project runs through review_saas_product with replay_examples set to whole.','', '[Interactive results](https://saas-audit-mcp-demo.vercel.app/demo/#examples) · [Download all comparisons](https://saas-audit-mcp-demo.vercel.app/examples.json)',''].join('\n'))
console.log(totals)
