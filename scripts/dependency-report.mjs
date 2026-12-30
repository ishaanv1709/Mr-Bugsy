import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const read=name=>JSON.parse(readFileSync('benchmarks/'+name+'.json'))
const delta=[]
const lines=['# What changed when Bugsy could load the missing dependencies?','','A previous review recorded 116 unknowns across PostHog and Rocket.Chat. The first recheck used the exact same files and assertions. The next added only direct source imports from the same revisions. The third compared the prior packaged MCP and the frozen candidate on two separate pinned samples. The follow-up was performed after seeing those results and adds standard browser text encoding support. It is separate from the blind comparison. Each result requires a return from the guest runtime. Static links and unknowns earn no credit.','','| Stage | Project | Compared | Differences | Unknown | Recovered IDs | Prior results lost | Completed controls out of 60 |','|---|---|---|---|---|---|---|---|']
const stages=[['Runtime only','scenario24-scenario-after','scenario24-runtime25'],['Runtime plus imports','scenario24-scenario-after','dependencies25-runtime25'],['Held out','check25-compare-before','check25-compare-after']]
stages.push(['Follow-up','check25-compare-after','check25-browser-text'])
const digest=files=>createHash('sha256').update(JSON.stringify(files)).digest('hex')
for(const [stage,left,right] of stages){
 const a=read(left),b=read(right),pins=read((stage==='Held out'||stage==='Follow-up'?'check25':'scenario24')+'-pins')
 assert.equal(a.rows.length,2)
 assert.equal(b.rows.length,2)
 for(const [i,prior] of a.rows.entries()){
  const next=b.rows[i]
  for(const r of [prior,next]){
   assert.equal(r.project,pins[i].project)
   assert.equal(r.revision,pins[i].revision)
   assert.equal(r.observations.length,r.summary.compared)
   assert.equal(r.unknown.length,r.summary.unknown)
   assert.equal(new Set([...r.observations,...r.unknown].map(o=>o.id)).size,r.summary.compared+r.summary.unknown)
   assert(r.observations.every(o=>['consistent','different'].includes(o.status)))
  }
  let extra=[]
  if(stage==='Runtime plus imports'){
   const {files}=JSON.parse(readFileSync('.migration-runs/dependencies25/'+i+'.json'))
   assert.equal(digest(files.slice(0,prior.files)),prior.digest)
   assert.equal(digest(files),next.digest)
   extra=files.slice(prior.files).map(x=>x.path)
  }else assert.equal(prior.digest,next.digest)
  const old=new Map(prior.observations.map(x=>[x.id,x])),current=new Map(next.observations.map(x=>[x.id,x]))
  const recovered=prior.unknown.filter(x=>current.has(x.id))
  const lost=prior.observations.filter(x=>!current.has(x.id))
  const changed=next.observations.filter(x=>old.has(x.id)&&old.get(x.id).status!==x.status)
  const oldUnknown=new Set(prior.unknown.map(x=>x.id))
  const newUnknown=next.unknown.filter(x=>!oldUnknown.has(x.id))
  delta.push({stage,project:prior.project,revision:prior.revision,before:prior.digest,after:next.digest,extra,recovered,lost,changed,newUnknown})
  const pair=k=>prior.summary[k]+' → '+next.summary[k]
  lines.push('| '+stage+' | ['+prior.project+'](https://github.com/'+prior.project+'/tree/'+prior.revision+') | '+['compared','different','unknown'].map(pair).join(' | ')+' | '+recovered.length+' | '+lost.length+' | '+prior.fixed.executed+' → '+next.fixed.executed+' |')
 }
}
const changed=delta.find(d=>d.stage==='Runtime only'&&d.project==='RocketChat/Rocket.Chat').changed
assert.equal(changed.filter(x=>x.symbol==='getTimezoneNames'&&x.status==='consistent').length,3)
const results=delta.filter(d=>d.stage==='Runtime plus imports')
const sum=(items,k)=>items.reduce((n,d)=>n+d[k].length,0)
lines.push('','## What the evidence means','',sum(results,'recovered')+' of the original 116 unresolved examples produced results. '+sum(results,'lost')+' previously returned cases were lost. '+sum(results,'newUnknown')+' new unknowns appeared when more code was included. [Full identity ledger](../../benchmarks/dependency25-delta.json).','','- Three Rocket.Chat time-zone assertions initially disagreed because the guest lacked the time-zone list. It now asks the host for the supported names through the bounded data bridge. The same unmodified assertions agree. No upstream defect is implied.','- Forty-four PostHog assertions depended on a rollout tolerance exported by a 288 KB source module. The original sampler excluded it. Bugsy reads larger imported sources within a 24 MB total budget, then compiles the declarations the caller uses. The tolerance comes from the project.','- Query parsing and recurrence calculations run with pinned library versions. An upstream application may use a different version, environment or test harness. Comparisons describe these samples only.','- Completed original controls and product example counts measure different things. The catalog column has a denominator of 60 per repository. No deployed behavior is established.','','## Reproduction','','Engine and held-out pins were frozen at 237c138. Use Node 24 with locked dependencies, Git and Python 3. Existing pinned inputs can be rebuilt with python scripts/scenario-sample.py --fresh. Run node scripts/dependency-cohort.mjs, python scripts/dependency-sample.py and node scripts/dependency-cohort.mjs --extended for the two rechecks. For the holdout run python scripts/check25-sample.py --fresh. Point BUGSY_ENTRY at the extracted preview.3 mcp.js and run node scripts/check25-cohort.mjs --fresh. Unset BUGSY_ENTRY, rerun that command on the frozen engine, then run node scripts/check25-cohort.mjs --fresh --browser-text with the final engine and node scripts/dependency-report.mjs. Timing limits may leave different unknowns under load.','')
writeFileSync('docs/reports/DEPENDENCY-REPORT.md',lines.join('\n'))
writeFileSync('benchmarks/dependency25-delta.json',JSON.stringify(delta,null,2)+'\n')
console.log(lines.filter(l=>l.startsWith('| ')).join('\n'))
