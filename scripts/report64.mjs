import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {engineVersion} from '../src/native-review.js'
const engine=await engineVersion()
const json=p=>JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,''))
const projects=[]
for(const group of ['native64','fresh65']){
 for(const [i,p] of json('benchmarks/'+group+'-pins.json').entries()){
  const read=folder=>json(join(process.env.BUGSY_OUTPUT,folder,i+'.json'))
  const before=read('old-'+group),after=read(group)
  for(const r of [before,after]){
   assert.equal(r.project,p.project)
   assert.equal(r.revision,p.revision)
  }
  assert.equal(after.engine,engine)
  assert.equal(after.passed,after.rows.reduce((s,r)=>s+r.passed,0))
  assert(after.rows.every(r=>r.passed?(!r.reason&&r.modules.length):r.reason))
  assert.equal(after.rows.length+after.untested,after.candidates)
  const {authored,different,unknown,files}=before
  projects.push({group:group==='fresh65'?'New':i===15?'Follow-up':'Original',before:{authored,different,unknown,files},...after})
 }
}
assert.equal(new Set(projects.map(r=>r.project)).size,26)
const md=['# Mr Bugsy 0.24.0 | What ran on real projects?','',
'We ran both installed MCP packages on the same clean Git revisions. The earlier mode replays isolated JavaScript and TypeScript assertions. Native mode is an additional, separate command. Its numbers are passing upstream cases in cleanly completed files with a non-test application module trace. Only the project counts have a shared denominator. Do not add cases to assertions or call this line coverage.','',
'No generated observations, synthetic controls, failed files, skipped cases or static matches earn credit. A loaded module does not prove each test exercised it. Project mocks may be present. These results do not establish full workflows, deployed behavior, security or release readiness.','',
'| Set | 0.23.0 projects with comparisons | 0.24.0 projects with native evidence | Cases passed | Files credited / tried | Candidates outside budget |','|---|---:|---:|---:|---:|---:|']
const totals={}
for(const group of ['Original','Follow-up','New']){
 const set=projects.filter(r=>r.group===group)
 const sum=f=>set.reduce((n,r)=>n+f(r),0)
 const t=totals[group]={size:set.length,before:sum(r=>+(r.before.authored>0)),native:sum(r=>+(r.passed>0)),cases:sum(r=>r.passed),credited:sum(r=>r.rows.length-r.blocked),attempted:sum(r=>r.rows.length),outside:sum(r=>r.untested)}
 md.push('| '+[group,t.before+'/'+t.size,t.native+'/'+t.size,t.cases,t.credited+' / '+t.attempted,t.outside].join(' | ')+' |')
}
console.log(totals)
md.push('','The first 15 were selected because the earlier mode returned zero. Wger was a separate prior miss. These 16 informed development. The ten new projects were selected by the developer from untested repositories in relevant languages. Selection was not random. We froze the runner before testing them and kept every zero.','',
'| Repository at pinned revision | Earlier assertions | Native cases | Blocked files | First test with evidence or first obstacle |','|---|---:|---:|---:|---|')
for(const x of projects){
 const root='https://github.com/'+x.project, row=x.rows.find(r=>r.passed)
 md.push('| ['+x.project+']('+root+'/tree/'+x.revision+') | '+x.before.authored+' | '+x.passed+' | '+x.blocked+' | '+(row?'['+row.file+']('+root+'/blob/'+x.revision+'/'+row.file+')':x.rows[0]?.reason||'No supported functional suite selected')+' |')
}
md.push('','## Reproduce','','Use Node 24, Python 3, Git and a Linux amd64 Docker engine. Review the pinned sources before approving execution. The initial build downloads dependencies. Each run sends a filtered source snapshot to an offline container. It selects at most six functional files per repository. It excludes hidden files, vendor directories, large files and unsupported formats. Framework settings are partial. The comparison used WSL Docker and cached runner dependencies. A separate GitHub CI check builds the default image, runs a price test and requires a changed implementation to lose credit. Dependency versions can drift between image builds.','',
'For a single trusted checkout run `mr-bugsy-review . --native`. In the MCP ask “With my approval, run native project tests on this folder. Show one passing example, its source and all blockers.”','',
'For the full comparison, from this release checkout run `npm ci --ignore-scripts`. Set BUGSY_TREES and BUGSY_OUTPUT to separate scratch directories. For each GROUP (native64 and fresh65), run `python scripts/checkout64.py GROUP`. Set BUGSY_PACKAGE to the absolute installed package folder of 0.23.0 and run `node scripts/baseline64.mjs GROUP`. Then set it to the installed folder of 0.24.0 and run `node scripts/native64.mjs GROUP`. Finally run `node scripts/report64.mjs`. Use a fresh output directory to rerun from scratch.','',
'[Download every selected file, source trace, blocker and revision](public-demo/native64.json).')
writeFileSync('NATIVE-64.md',md.join('\n')+'\n')
writeFileSync('public-demo/native64.json',JSON.stringify({version:'0.24.0',totals,projects},null,2)+'\n')
