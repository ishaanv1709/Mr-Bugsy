import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {gzipSync,gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const root=process.env.BUGSY_FULL||'.'
const read=p=>JSON.parse(gunzipSync(readFileSync(join(root,p))))
const fresh=process.argv.includes('--fresh')
const archive=fresh?'fresh-0.22.2.json.gz':'paired-0.22.2.json.gz'
const pins=JSON.parse(readFileSync(fresh?'benchmarks/holdout49-pins.json':'benchmarks/holdout47-pins.json','utf8').replace(/^\uFEFF/,''))
const capture=process.argv.includes('--capture')
const data=capture?pins.map((pin,i)=>[read((fresh?'baseline49':'candidate')+'-'+i+'.gz'),read((!fresh&&i===1?'assets48/':'')+(fresh?'candidate49-':'release48-')+i+'.gz')]):read(archive)
assert.equal(data.length,pins.length)
const projects=[]
let totals=Array(8).fill(0)
const lines=['# Mr Bugsy 0.22.2 · Previously unseen projects revisited','','These projects informed the changes in this release. This is a development cohort. Only executed project assertions in isolated JS/TS helpers count. Generated checks and static observations are excluded. A different result still needs native reproduction.','','| Pinned project | Before | Now | Eligible | Added | Lost | Changed | Different now | Unknown |','|---|---:|---:|---:|---:|---:|---:|---:|---:|']
if(fresh){
 lines[0]='# Mr Bugsy 0.22.2 · Ten additional projects'
 lines[2]='These projects were selected after packaging the candidate. Both versions processed identical pinned source indexes, with no changes between runs. This measures only project-authored examples in isolated JavaScript and TypeScript helpers. It excludes generated examples and static checks. Verify differences in the native environment.'
}
for(const [i,[before,after]] of data.entries()){
 const {project,revision}=pins[i]
 for(const run of [before,after]){
  assert.equal(run.meta.project,project)
  assert.equal(run.meta.revision,revision)
  assert.equal(run.summary.files,run.meta.eligible)
  assert.equal(run.rows.length,new Set(run.rows.map(r=>r.id)).size)
  assert.equal(run.rows.length,run.summary.eligible)
  assert.equal(run.summary.compared,run.rows.filter(r=>r.attempted&&['different','consistent'].includes(r.status)).length)
 }
 assert.equal(before.version,'0.22.1')
 assert.equal(after.version,'0.22.2')
 if(fresh||i!==1)assert.equal(before.meta.digest,after.meta.digest)
 else assert.equal(after.meta.eligible,before.meta.eligible+2)
 const current=new Map(after.rows.map(r=>[r.id,r.status]))
 let added=0,lost=0,changed=0
 assert.equal(before.rows.length,current.size)
 for(const {id,status} of before.rows){
  assert(current.has(id))
  const now=current.get(id)
  if(status==='unknown'&&now!=='unknown')added++
  if(status!=='unknown'&&now==='unknown')lost++
  if(status!=='unknown'&&now!=='unknown'&&status!==now)changed++
 }
 const values=[before.summary.compared,after.summary.compared,current.size,added,lost,changed,after.summary.different,after.summary.unknown]
 const old=new Map(before.rows.map(r=>[r.id,r.status]))
 const newly=after.rows.filter(r=>old.get(r.id)==='unknown'&&r.status!=='unknown')
 const sample=newly.find(r=>r.status==='different')??newly[0]
 const reasons=new Map()
 for(const r of after.rows)if(r.status==='unknown')reasons.set(r.reason,(reasons.get(r.reason)??0)+1)
 const top=[...reasons].sort((a,b)=>b[1]-a[1])[0]
 projects.push({project,revision,before:values[0],after:values[1],eligible:values[2],added,lost,changed,unknown:values[7],different:values[6],top,sample:sample&&{site:sample.site,symbol:sample.symbol,status:sample.status}})
 totals=totals.map((n,j)=>n+values[j])
 lines.push('| ['+project+'](https://github.com/'+project+'/tree/'+revision+') | '+values.join(' | ')+' |')
}
lines.push('| Total | '+totals.join(' | ')+' |','','Evidence includes two imported JSON translation files from the same revision in addition to the original 1,346 files. All comparison IDs must be identical in both runs. A project with zero eligible examples has no demonstrated coverage.','','To recompute, download '+archive+' from the GitHub release into the repository root and run `node scripts/results48.mjs`. To include imported dictionaries for Evidence, set BUGSY_FULL to the normalized holdout47 index folder and run `python scripts/assets48.py 1` before replaying the augmented index in assets48.','')
if(fresh){
 lines[lines.length-4]='Projects with no eligible examples have no demonstrated coverage. A tie at zero is not a successful measurement.'
 lines[lines.length-2]='Download '+archive+' into the repository root and run `node scripts/results48.mjs --fresh`. To rebuild the source indexes set BUGSY_UNSEEN to 49, BUGSY_FULL to an empty folder and run `python scripts/full41.py`. Use `node scripts/run41.mjs` with BUGSY_PACKAGE pointing to each installation, BUGSY_VERSION set to 0.22.1 then 0.22.2 and BUGSY_RUN set to baseline49 then candidate49.'
}
console.log(lines.join('\n'))
if(capture)writeFileSync(join(root,archive),gzipSync(JSON.stringify(data)))
writeFileSync(fresh?'public-demo/fresh49.json':'public-demo/replay48.json',JSON.stringify({version:'0.22.2',projects},null,2)+'\n')
writeFileSync(fresh?'docs/reports/FRESH-49.md':'docs/reports/RUNTIME-48.md',lines.join('\n'))
