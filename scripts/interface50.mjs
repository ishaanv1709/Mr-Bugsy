import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {gzipSync,gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'

const root=process.env.BUGSY_FULL||'.'
const capture=process.argv.includes('--capture')
const read=p=>JSON.parse(gunzipSync(readFileSync(join(root,p))))
const fresh=process.argv.includes('--fresh')
const pins=JSON.parse(readFileSync(fresh?'benchmarks/holdout51-pins.json':'benchmarks/holdout49-pins.json','utf8').replace(/^\uFEFF/,''))
const archive=fresh?'fresh-0.22.3.json.gz':'interface-0.22.3.json.gz'
const pairs=capture?pins.map((_,i)=>[read((fresh?'baseline51-':'candidate49-')+i+'.gz'),read((fresh?'candidate51-':'candidate50-')+i+'.gz')]):read(archive)
assert.equal(pairs.length,pins.length)
const projects=pairs.map(([before,after],i)=>{
 const {project,revision}=pins[i]
 assert.equal(before.version,'0.22.2')
 assert.equal(after.version,'0.22.3')
 assert.deepEqual(before.meta,after.meta)
 assert.equal(after.meta.revision,revision)
 assert.equal(after.meta.project,project)
 for(const run of [before,after]){
  assert.equal(run.summary.files,run.meta.eligible)
  assert.equal(run.summary.eligible,run.rows.length)
  assert.equal(run.rows.length,new Set(run.rows.map(r=>r.id)).size)
  assert.equal(run.summary.compared,run.rows.filter(r=>r.status!=='unknown'&&r.attempted).length)
 }
 const old=new Map(before.rows.map(r=>[r.id,r.status])),now=new Map(after.rows.map(r=>[r.id,r.status]))
 let gained=0,lost=0,changed=0
 for(const [id,status] of old)if(status!=='unknown'){
  if(!now.has(id)||now.get(id)==='unknown')lost++
  else if(now.get(id)!==status)changed++
 }
 for(const [id,status] of now)if(status!=='unknown'&&(!old.has(id)||old.get(id)==='unknown'))gained++
 assert.equal(after.summary.compared,before.summary.compared+gained-lost)
 const synthetic=after.generated.filter(r=>r.status!=='unknown')
 assert.equal(new Set(synthetic.map(r=>r.id)).size,synthetic.length)
 assert(!synthetic.some(r=>now.has(r.id)))
 for(const r of synthetic){
  assert(['product','order'].includes(r.mode))
  assert.equal(r.status,JSON.stringify(r.expected)===JSON.stringify(r.actual)?'agrees':'disagrees')
 }
 const helpers=new Set(synthetic.map(r=>r.site+' '+r.symbol))
 return {project,revision,before:before.summary.compared,after:after.summary.compared,unknown:after.summary.unknown,gained,lost,changed,generated:synthetic.length,sites:helpers.size,questions:synthetic.filter(r=>r.status==='disagrees').length}
})
const order=pairs.flatMap(([,r])=>r.generated.filter(x=>x.mode==='order'&&x.status!=='unknown').map(x=>({project:r.meta.project,revision:r.meta.revision,site:x.site,helper:x.symbol,input:x.args[0].map(v=>v.id),positions:x.actual})))
const keys=['before','after','gained','lost','changed','unknown','generated','sites','questions']
const totals=Object.fromEntries(keys.map(k=>[k,projects.reduce((a,p)=>a+p[k],0)]))
const row=p=>keys.map(k=>p[k]).join(' | ')
const lines=['# Mr Bugsy 0.22.3 · Interface examples','','This revisits the ten projects previously measured in 0.22.2. They informed this change. Both packages used identical source indexes. Only comparisons against project-authored assertions contribute to Before and Now. Generated examples are separate and can repeat across different copies of a helper. A question is an observed difference from a proposed rule, not a confirmed product defect.','','| Project | Before | Now | Gained | Lost | Changed | Unknown | Generated UI examples | Helper sites | Questions |','|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|',...projects.map(p=>'| ['+p.project+'](https://github.com/'+p.project+'/tree/'+p.revision+') | '+row(p)+' |'),'| Total | '+row(totals)+' |','','## List order','','Indices refer to the original positions of the input records. A negative position means that a returned record did not match any original record. Verify caller expectations before changing sorting or storage.','','| Project | Helper | Input IDs | Returned positions |','|---|---|---|---|',...order.map(x=>'| '+x.project+' | '+x.helper+' | '+JSON.stringify(x.input)+' | '+JSON.stringify(x.positions)+' |'),'','## Recompute','','Download '+archive+' into the repository root and run `node scripts/interface50.mjs`. To rerun the isolated comparisons, set BUGSY_UNSEEN to 49 and BUGSY_FULL to a new directory. Run `python scripts/full41.py`, then `node scripts/run41.mjs` once per package using BUGSY_PACKAGE for its installation directory, BUGSY_VERSION 0.22.2 then 0.22.3, BUGSY_RUN candidate49 then candidate50 and BUGSY_PRODUCT=1. Finally run `node scripts/interface50.mjs --capture`. No application servers or production checks are involved.','']
if(fresh){
 lines[0]='# Mr Bugsy 0.22.3 · Additional pinned projects'
 lines[2]=lines[2].replace('This revisits the ten projects previously measured in 0.22.2. They informed this change.', 'These ten projects were selected after the candidate was packaged. This mixed sample includes applications and libraries. No tuning was performed on the sample.')
 lines[lines.length-2]=lines[lines.length-2].replace('interface50.mjs`','interface50.mjs --fresh`').replace('to 49','to 51').replace('candidate49 then candidate50','baseline51 then candidate51').replace('interface50.mjs --capture','interface50.mjs --fresh --capture')
 if(!order.length)lines.splice(lines.indexOf('## List order'),lines.indexOf('## Recompute')-lines.indexOf('## List order'))
}
if(capture)writeFileSync(join(root,archive),gzipSync(JSON.stringify(pairs)))
writeFileSync(fresh?'docs/reports/FRESH-51.md':'docs/reports/INTERFACE-50.md',lines.join('\n'))
writeFileSync(fresh?'public-demo/fresh51.json':'public-demo/interface50.json',JSON.stringify({version:'0.22.3',projects,totals,order},null,2)+'\n')
console.log(totals)
