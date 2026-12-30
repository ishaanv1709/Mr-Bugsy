import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {gzipSync,gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const capture=process.argv.includes('--capture')
const root=process.env.BUGSY_PARENT||'.'
const json=p=>JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,''))
const read=p=>JSON.parse(gunzipSync(readFileSync(p)))
const archive=join(root,'paired-0.22.1.json.gz')
const saved=read('benchmarks/whole44.json.gz')
function restore(n){
 return read('benchmarks/delta'+n+'.json.gz').map(({updates,...metadata},i)=>{
  const p=saved[i],m=new Map(p.rows.map(x=>[x.id,x]))
  for(const row of updates)m.set(row.id,row)
  return {...metadata,meta:p.meta,rows:[...m.values()]}
 })
}
const first=restore(46),now=restore(47)
const known=read('benchmarks/behavior46.json.gz')
const blind=json('benchmarks/holdout47-pins.json')
const dir=join(root,'bugsy-unseen47','normalized')
const data=capture?{
 pairs:blind.map((_,i)=>['published','candidate'].map(k=>read(join(dir,k+'-'+i+'.gz')))),
 raw:read(join(dir,'..','raw-0.gz')),
 reruns:known.map((_,i)=>json(join(root,'bugsy-unseen'+[42,43,45][Math.floor(i/10)],'recheck-'+i%10+'.json')))
}:read(archive)
const lines=['# Mr Bugsy 0.22.1 · Project-authored comparisons','','Isolated function replay on pinned source. Only project-authored comparisons count. Generated rules, static observations and skipped tests are excluded. A different result requires native reproduction. Application servers and security checks are outside this measurement.','']
function pair(a,b){
 assert.equal(a.version,'0.22.0')
 assert.equal(b.version,'0.22.1')
 assert.deepEqual(a.meta,b.meta)
 const before=new Map(a.rows.map(r=>[r.id,r.status])),after=new Map(b.rows.map(r=>[r.id,r.status]))
 assert.equal(before.size,a.rows.length)
 assert.equal(after.size,b.rows.length)
 for(const [key,value] of before){
  assert(after.has(key),'Missing example '+key)
  if(value!=='unknown')assert.equal(after.get(key),value,'Changed result '+key)
 }
 for(const r of [a,b]){
  assert.equal(r.summary.compared,r.rows.filter(x=>x.attempted&&['consistent','different'].includes(x.status)).length)
  assert.equal(r.summary.compared+r.summary.unknown,r.rows.length)
 }
 return {project:b.meta.project,revision:b.meta.revision,summary:b.summary,prior:a.summary}
}
const all=[first.map((r,i)=>pair(r,now[i])),known.map((k,i)=>{
 const r=data.reruns[i]
 assert.equal(r.project,k.project)
 assert.equal(r.revision,k.revision)
 assert.equal(r.sourceDigest,k.sourceDigest)
 assert.deepEqual(r.hypotheses.outcomes,k.hypotheses.outcomes)
 assert.equal(r.summary.compared,k.summary.compared+r.recovered.length)
 return {...r,prior:k.summary}
}),data.pairs.map(([a,b],i)=>{
 assert.equal(a.meta.project,blind[i].project)
 assert.equal(a.meta.revision,blind[i].revision)
 return pair(a,b)
})]
assert.equal(new Set(all.flat().map(r=>r.project)).size,50)
assert.deepEqual(data.raw.rows,data.pairs[0][1].rows)
for(const [i,group] of all.entries()){
 lines.push('## '+['Original ten','Thirty previous follow-up projects','Ten fresh projects'][i],'','| Project | Files | Before | Now | Gain | Different now | Unknown now |','|---|---:|---:|---:|---:|---:|---:|')
 const totals=[0,0,0,0,0,0]
 for(const {project,revision,prior,summary:s} of group){
  const v=[s.files,prior.compared,s.compared,s.compared-prior.compared,s.different,s.unknown]
  v.forEach((x,j)=>totals[j]+=x)
  lines.push('| ['+project+'](https://github.com/'+project+'/tree/'+revision+') | '+v.join(' | ')+' |')
 }
 lines.push('| Total | '+totals.join(' | ')+' |','')
}
lines.push('## Reading these results','','The old reader split a Unicode line separator inside a source string on Wekan. The candidate handled the original archive. To measure comparable coverage both versions then received normalized JSONL with every decoded object checked for equality. Candidate outcomes matched the raw run exactly. This input fix was made after the first attempted run. The fresh comparison is not a fully blind transport benchmark.','',
 'The first and last groups retain row-by-row outcomes. The middle group records changes against established results. Its runner checks prior completed IDs and generated outcomes before saving. Some localized label properties are deferred when testing data-only fields. Logging from the bundled deprecation helper is suppressed. No production conclusions follow from these counts.','',
 'Download paired-0.22.1.json.gz from the GitHub release into the repository root. Run `node scripts/evidence47.mjs` to recompute this table. For an independent comparison of the fresh group, use separate v0.22.0 and v0.22.1 installations. Set BUGSY_UNSEEN to 47 and BUGSY_FULL to a new directory. Run `python scripts/full41.py` and `python scripts/normalize47.py`. Point BUGSY_FULL to the normalized subfolder and run `node scripts/run41.mjs` once per installation, setting BUGSY_PACKAGE, BUGSY_VERSION and distinct BUGSY_RUN labels.','')
if(capture)writeFileSync(archive,gzipSync(JSON.stringify(data)))
writeFileSync('docs/reports/RUNTIME-47.md',lines.join('\n'))
console.log(lines.filter(s=>s.startsWith('| Total')).join('\n'))
