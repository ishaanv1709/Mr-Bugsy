import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {join} from 'node:path'
const root=process.env.BUGSY_PARENT||'.'
const capture=process.argv.includes('--capture')
const fresh=process.argv.includes('--fresh')
const archive=join(root,fresh?'additional-0.22.4.json.gz':'workspace-0.22.4.json.gz')
const read=path=>JSON.parse(gunzipSync(readFileSync(path)))
const pins=(fresh?[53]:[49,51]).flatMap(cohort=>JSON.parse(readFileSync('benchmarks/holdout'+cohort+'-pins.json','utf8')).map((p,i)=>({...p,cohort,i})))
const pairs=capture?pins.map(({cohort,i})=>(fresh?['baseline53','candidate53']:['candidate'+Math.max(cohort,50),'candidate52']).map(n=>read(join(root,'bugsy-unseen'+cohort,n+'-'+i+'.gz')))):read(archive)
assert.equal(pairs.length,pins.length)
const complete=r=>r&&['consistent','different'].includes(r.status)
const projects=pairs.map(([old,now],i)=>{
 const {project,revision}=pins[i]
 assert.equal(now.meta.project,project)
 assert.equal(now.meta.revision,revision)
 assert.deepEqual(old.meta,now.meta)
 assert.equal(old.revision,now.revision)
 assert.equal(old.version,'0.22.3')
 assert.equal(now.version,'0.22.4')
 for(const run of [old,now]){
  assert.equal(run.summary.files,run.meta.eligible)
  assert.equal(run.rows.length,new Set(run.rows.map(r=>r.id)).size)
  assert.equal(run.rows.length,run.summary.eligible)
  assert(run.rows.every(r=>r.status==='unknown'||r.attempted&&complete(r)))
  for(const key of ['consistent','different','unknown'])assert.equal(run.rows.filter(r=>r.status===key).length,run.summary[key])
  assert.equal(run.rows.filter(complete).length,run.summary.compared)
 }
 assert.equal(now.summary.disabledBlocks,now.disabled.length)
 const prior=new Map(old.rows.map(r=>[r.id,r]))
 const current=new Map(now.rows.map(r=>[r.id,r]))
 const added=now.rows.filter(r=>complete(r)&&!complete(prior.get(r.id)))
 const lost=old.rows.filter(r=>complete(r)&&!complete(current.get(r.id)))
 const changed=old.rows.filter(r=>complete(r)&&complete(current.get(r.id))&&r.status!==current.get(r.id).status)
 const retired=old.rows.filter(r=>!current.has(r.id))
 const excluded=retired.filter(r=>{
  const idx=r.site.lastIndexOf(':'),line=Number(r.site.slice(idx+1))
  return now.disabled.some(x=>x.path===r.site.slice(0,idx)&&x.start<=line&&line<=x.end)
 })
 const recovered=added.filter(r=>prior.has(r.id))
 const unresolved=now.rows.filter(r=>!complete(r))
 const still=unresolved.filter(r=>prior.get(r.id)?.status==='unknown')
 assert.equal(now.summary.compared,old.summary.compared+added.length-lost.length)
 assert.equal(old.summary.unknown,still.length+recovered.length+retired.filter(r=>!complete(r)).length)
 const top=new Map()
 for(const row of unresolved)top.set(row.reason,(top.get(row.reason)||0)+1)
 return {project,revision,files:now.summary.files,before:old.summary.compared,after:now.summary.compared,priorUnknown:old.summary.unknown,recovered:recovered.length,newlyCompleted:added.length-recovered.length,lost:lost.length,changed:changed.length,excluded:excluded.length,removed:retired.length-excluded.length,still:still.length,unknown:unresolved.length,different:now.summary.different,top:[...top].sort((a,b)=>b[1]-a[1])[0],example:recovered[0]||added[0]}
})
const keys=['before','after','priorUnknown','recovered','newlyCompleted','lost','changed','excluded','removed','still','unknown','different']
const totals=Object.fromEntries(keys.map(k=>[k,projects.reduce((n,p)=>n+p[k],0)]))
const row=p=>keys.map(k=>p[k]).join(' | ')
const lines=['# Mr Bugsy 0.22.4 · Workspace replay','','Both packages processed identical JS/TS indexes. These 20 projects informed this release. Only isolated comparisons with project assertions count. Generated examples, disabled tests, and static observations do not count. No production or security conclusions follow.','','Recovered means an earlier unknown ID now completed. New completed means a newly linked ID ran. Lost and Changed track previously completed IDs. Excluded counts old IDs removed inside disabled or inverted test blocks. Other removals are separate. Still unknown follows the original unknown IDs. Unknown now includes newly linked cases. Zero completed gives no demonstrated coverage.','','| Project | Before | Now | Old unknown | Recovered | New completed | Lost | Changed | Excluded | Other removals | Still unknown | Unknown now | Different now |','|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|',...projects.map(p=>'| ['+p.project+'](https://github.com/'+p.project+'/tree/'+p.revision+') | '+row(p)+' |'),'| Total | '+row(totals)+' |','','Recompute from the release by downloading workspace-0.22.4.json.gz into the repository root and running `node scripts/workspace52.mjs`. To rebuild the inputs set BUGSY_PARENT to a new directory. For BUGSY_UNSEEN 49 and 51 set BUGSY_FULL to its respective bugsy-unseen49 or bugsy-unseen51 subdirectory. Run `python scripts/full41.py` then `node scripts/run41.mjs` for each installed BUGSY_PACKAGE. Use BUGSY_VERSION 0.22.3 and BUGSY_RUN candidate50 for 49 and candidate51 for 51. Repeat with 0.22.4 and candidate52 for both. Finish with `node scripts/workspace52.mjs --capture`.','']
if(fresh){
 lines[0]='# Mr Bugsy 0.22.4 · Ten additional projects'
 lines[2]=lines[2].replace('These 20 projects informed this release.', 'The ten additional projects were selected after the candidate package was frozen. The group includes four Nextcloud projects and two from La Suite. These are not ten independent ecosystems.')
 lines[lines.length-2]='Download additional-0.22.4.json.gz into the repository root and run `node scripts/workspace52.mjs --fresh`. For a fresh run use BUGSY_UNSEEN=53 and BUGSY_FULL pointing to bugsy-unseen53 under BUGSY_PARENT. Run `python scripts/full41.py`, then `node scripts/run41.mjs` with BUGSY_PACKAGE pointing at each installation, BUGSY_VERSION 0.22.3 and 0.22.4 and BUGSY_RUN baseline53 and candidate53 respectively. Then run `node scripts/workspace52.mjs --fresh --capture`.'
}
if(capture)writeFileSync(archive,gzipSync(JSON.stringify(pairs)))
writeFileSync(fresh?'docs/reports/FRESH-53.md':'docs/reports/WORKSPACE-52.md',lines.join('\n'))
writeFileSync(fresh?'public-demo/fresh53.json':'public-demo/workspace52.json',JSON.stringify({version:'0.22.4',projects,totals},null,2)+'\n')
console.log(totals)
