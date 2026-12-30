import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {gzipSync,gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const load=p=>JSON.parse(gunzipSync(readFileSync(p)))
const capture=process.argv.includes('--capture')
const final=process.argv.includes('--tuned')
const file=final?'benchmarks/paired43.json.gz':'benchmarks/paired42.json.gz'
const baseline=load('benchmarks/whole41.json.gz')
const holdout=JSON.parse(readFileSync('benchmarks/holdout42-pins.json','utf8').replace(/^\uFEFF/,''))
const read=(dir,prefix,i)=>load(join(dir,prefix+'-'+i+'.gz'))
const last=JSON.parse(readFileSync('benchmarks/holdout43-pins.json','utf8').replace(/^\uFEFF/,''))
const pairs=capture?[
 ...baseline.map((b,i)=>[b,read(process.env.BUGSY_FULL,final?'tuned42':'functional42',i)]),
 ...holdout.map((p,i)=>['published',final?'tuned42':'candidate'].map(v=>read(process.env.BUGSY_BLIND,v,i))),
 ...(final?last.map((p,i)=>['published','candidate'].map(v=>read(process.env.BUGSY_LAST,v,i))):[])
]:load(file)
assert.equal(pairs.length,final?30:20)
assert.equal(new Set(pairs.map(([a])=>a.meta.project)).size,pairs.length)
const lines=['# Paired functional replay','', 'Published v0.21.0 compared with the local dependency candidate. Each pair uses the same source digest and example IDs. A difference is an observation in isolation, pending reproduction in the project. No application servers were started. No security coverage is measured here.','']
const batches=[[0,'Previous projects'],[10,final?'First holdout after tuning':'First holdout before tuning']]
if(final)batches.push([20,'Second holdout before tuning'])
for(const [offset,title] of batches){
 lines.push('## '+title,'','| Project | Indexed | Linked | Before | Candidate | Gained | Lost | Different now | Unresolved |','|---|---:|---:|---:|---:|---:|---:|---:|---:|')
 const sum=Array(8).fill(0)
 for(let i=offset;i<offset+10;i++){
  const [a,b]=pairs[i],pin=offset===20?last[i-20]:offset?holdout[i-10]:baseline[i].meta
  assert.equal(a.meta.project,pin.project)
  assert.equal(a.meta.revision,pin.revision)
  assert.deepEqual(a.meta,b.meta)
  const measure=r=>r.attempted&&['consistent','different'].includes(r.status)
  for(const r of [a,b]){
   assert.equal(new Set(r.rows.map(x=>x.id)).size,r.rows.length)
   assert.equal(r.rows.length,r.summary.eligible)
   assert.equal(r.rows.filter(measure).length,r.summary.compared)
   assert.equal(r.rows.filter(x=>x.status==='different').length,r.summary.different)
   assert.equal(r.summary.unknown,r.rows.length-r.summary.compared)
  }
  const prior=new Map(a.rows.map(x=>[x.id,x]))
  let gain=0,lost=0
  for(const row of b.rows){
   const old=prior.get(row.id)
   assert(old)
   if(!measure(old)&&measure(row))gain++
   if(measure(old)&&!measure(row))lost++
  }
  assert.equal(a.rows.length,b.rows.length)
  const v=[a.meta.eligible,a.rows.length,a.summary.compared,b.summary.compared,gain,lost,b.summary.different,b.summary.unknown]
  v.forEach((n,j)=>sum[j]+=n)
  lines.push('| ['+a.meta.project+'](https://github.com/'+a.meta.project+'/tree/'+a.meta.revision+') | '+v.join(' | ')+' |')
 }
 lines.push('| Total | '+sum.join(' | ')+' |','')
}
lines.push('Zero linked examples means no usable evidence. This includes projects with unsupported languages or no compatible assertions. The denominator excludes unlinked and unsupported tests. The guest uses pinned library versions that may differ from those in the original projects.','', 'Run `node scripts/compare42.mjs'+(final?' --tuned':'')+'` to recompute these counts from the saved paired results.','')
if(capture)writeFileSync(file,gzipSync(JSON.stringify(pairs)))
writeFileSync(final?'docs/reports/FUNCTIONAL-43.md':'docs/reports/FUNCTIONAL-42.md',lines.join('\n'))
console.log(lines.filter(s=>s.startsWith('| [')||s.startsWith('| Total')).map(s=>s.replace(/\]\(.*?\)/,']')).join('\n'))
