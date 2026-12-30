import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {join} from 'node:path'
const root=process.env.BUGSY_PARENT||'.'
const capture=process.argv.includes('--capture')

const fresh=process.argv.includes('--fresh')
const archive=join(root,fresh?'additional-0.22.8.json.gz':'helpers-0.22.8.json.gz')
const read=path=>JSON.parse(gunzipSync(readFileSync(path)))
const pins=(fresh?[61]:[53,55,57,59]).flatMap(cohort=>JSON.parse(readFileSync('benchmarks/holdout'+cohort+'-pins.json','utf8')).map((p,i)=>({...p,cohort,i})))
const pairs=capture?pins.map(({cohort,i})=>(fresh?['baseline61','candidate60b']:[cohort===59?'candidate59':'candidate58','candidate60b']).map(n=>read(join(root,'bugsy-unseen'+cohort,n+'-'+i+'.gz')))):read(archive)
assert.equal(pairs.length,pins.length)
const complete=r=>r&&['consistent','different'].includes(r.status)
const projects=pairs.map(([old,now],i)=>{
 const {project,revision}=pins[i]
 assert.equal(now.meta.project,project)
 assert.equal(now.meta.revision,revision)
 assert.deepEqual(old.meta,now.meta)
 assert.equal(old.revision,now.revision)
 assert.equal(old.version,'0.22.7')
 assert.equal(now.version,'0.22.8')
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
 const evidence=added.map(r=>({site:r.site,id:r.id,symbol:r.symbol,before:prior.get(r.id)?.reason??'New example',after:r.status}))
 const remaining=unresolved.map(r=>({site:r.site,id:r.id,symbol:r.symbol,reason:r.reason??'Unresolved'}))
 const differences=now.rows.filter(r=>r.status==='different').map(({site,id,symbol})=>({site,id,symbol}))
 return {project,revision,evidence,remaining,differences,testFiles:now.summary.testFiles,parseErrors:now.summary.parseErrors,files:now.summary.files,before:old.summary.compared,after:now.summary.compared,priorUnknown:old.summary.unknown,recovered:recovered.length,newlyCompleted:added.length-recovered.length,lost:lost.length,changed:changed.length,excluded:excluded.length,removed:retired.length-excluded.length,still:still.length,unknown:unresolved.length,different:now.summary.different,top:[...top].sort((a,b)=>b[1]-a[1])[0],transitions:changed.map(r=>({site:r.site,id:r.id,before:r.status,after:current.get(r.id).status})),lostEvidence:lost.map(({site,id,status})=>({site,id,status,reason:current.get(id)?.reason??'No longer linked'})),example:recovered[0]||added[0]}
})
const keys=['before','after','priorUnknown','recovered','newlyCompleted','lost','changed','excluded','removed','still','unknown','different']
const totals=Object.fromEntries(keys.map(k=>[k,projects.reduce((n,p)=>n+p[k],0)]))
const row=p=>keys.map(k=>p[k]).join(' | ')
const lines=['# Mr Bugsy 0.22.8 · Isolated helper comparisons','','Both packages processed identical JS/TS indexes. These forty projects informed this release. Only isolated comparisons with project assertions count. Generated examples, disabled tests, and static observations do not count. No production or security conclusions follow.','','Recovered means an earlier unknown ID now completed. New completed means a newly linked ID ran. Lost and Changed track previously completed IDs. Excluded counts old IDs removed inside disabled or inverted test blocks. Other removals are separate. Still unknown follows the original unknown IDs. Unknown now includes newly linked cases. Zero completed gives no demonstrated coverage.','','| Project | Before | Now | Old unknown | Recovered | New completed | Lost | Changed | Excluded | Other removals | Still unknown | Unknown now | Different now |','|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|',...projects.map(p=>'| ['+p.project+'](https://github.com/'+p.project+'/tree/'+p.revision+') | '+row(p)+' |'),'| Total | '+row(totals)+' |','','Download helpers-0.22.8.json.gz from this release into the repository root and run `node scripts/helpers60.mjs`. To capture again use BUGSY_UNSEEN=53, 55, 57 and 59 and BUGSY_FULL pointing to each matching bugsy-unseen directory under BUGSY_PARENT. Run `python scripts/full41.py`, then `node scripts/run41.mjs` with BUGSY_PACKAGE pointing at each installation, BUGSY_VERSION 0.22.7 and 0.22.8 and BUGSY_RUN candidate58 (groups 53, 55 and 57) or candidate59 (group 59) for the baseline and candidate60b for the new release. Run `node scripts/helpers60.mjs --capture`.','']
if(fresh){
 lines[0]='# Mr Bugsy 0.22.8 / Ten additional projects'
 lines[2]=lines[2].replace('These forty projects informed this release.', 'Ten additional projects were selected after initial packaging. The final rerun includes two corrections prompted by development projects, identifier matching and Jasmine clocks. The group includes multiple languages and test frameworks. Results apply to this group only.')
 lines[lines.length-2]='Download additional-0.22.8.json.gz and run `node scripts/helpers60.mjs --fresh`. To regenerate use BUGSY_UNSEEN=61, BUGSY_FULL pointing to bugsy-unseen61 under BUGSY_PARENT and run `python scripts/full41.py`. Run `node scripts/run41.mjs` twice with BUGSY_PACKAGE pointing at each installation, BUGSY_VERSION 0.22.7 and 0.22.8 and BUGSY_RUN baseline61 and candidate60b respectively. Finish with `node scripts/helpers60.mjs --fresh --capture`.'
}
const affected=projects.filter(p=>p.lost)
assert.equal(new Set(projects.map(p=>p.project)).size,projects.length)
for(const p of projects){
 for(const row of [...p.remaining,...p.evidence,...p.differences]){
  assert.match(row.site,/^.+:[1-9]\d*$/)
  assert(row.symbol&&row.id)
 }
 assert.equal(p.remaining.length,p.unknown)
 assert.equal(p.evidence.length,p.recovered+p.newlyCompleted)
 assert.equal(p.differences.length,p.different)
}
const breadth=projects.filter(p=>p.after>0).length
lines.splice(4,0,'Completed comparisons in '+breadth+' of '+projects.length+' projects. '+projects.filter(p=>p.after===0).length+' have zero executable evidence. Newly linked tests can increase both completed and unknown counts.','')
if(affected.length){
 lines.push('## Earlier comparisons that no longer complete','')
 for(const project of affected)for(const item of project.lostEvidence)lines.push('- ['+project.project+' '+item.site+'](https://github.com/'+project.project+'/blob/'+project.revision+'/'+item.site.replace(/:(\d+)$/,'#L$1')+') was '+item.status+'. Current reason: '+item.reason+'.')
 lines.push('')
}
for(const p of projects)if(p.transitions.length){
 lines.push('## '+p.project+' changed outcomes','')
 for(const item of p.transitions)lines.push('- ['+item.site+'](https://github.com/'+p.project+'/blob/'+p.revision+'/'+item.site.replace(/:(\d+)$/,'#L$1')+') '+item.before+' to '+item.after)
 lines.push('')
}
if(!fresh){
 const food=projects.find(p=>p.project==='openfoodfacts/openfoodfacts-explorer')
 if(food){
  food.note='The original language-label tests mock Intl.DisplayNames. Replay uses Node locale data. These matching outputs do not establish equivalence with the original test harness.'
  lines.push('## Test conditions','',food.note,'','[Original test fixture](https://github.com/'+food.project+'/blob/'+food.revision+'/src/lib/languages.test.ts)','')
 }
}
if(!fresh){
 const sp=projects.find(p=>p.project==='johannesjo/super-productivity')
 if(sp){
  for(const r of sp.differences){
   if(r.symbol==='getBackupTimestamp')r.reason='The project sets a Jasmine mock date. Verify the clock value before diagnosing the formatter.'
   if(r.symbol==='readStoredBottomNavSlot')r.reason='The original test writes a navigation preference before reading it back. Check that both operations share storage.'
  }
  lines.push('## Reproduction notes','')
  for(const r of sp.differences.filter(r=>r.reason))lines.push('- ['+r.symbol+'](https://github.com/'+sp.project+'/blob/'+sp.revision+'/'+r.site.replace(/:(\d+)$/,'#L$1')+') '+r.reason)
  lines.push('')
 }
}
if(capture)writeFileSync(archive,gzipSync(JSON.stringify(pairs)))
writeFileSync(fresh?'docs/reports/FRESH-61.md':'docs/reports/HELPERS-60.md',lines.join('\n'))
writeFileSync(fresh?'public-demo/fresh61.json':'public-demo/helpers60.json',JSON.stringify({version:'0.22.8',projects,totals},null,2)+'\n')
console.log(totals)
