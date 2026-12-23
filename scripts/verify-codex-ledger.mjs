import {readFileSync,writeFileSync,mkdirSync,copyFileSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
const [base,out]=process.argv.slice(2).map(p=>resolve(p))
mkdirSync(out,{recursive:true})
const attempts=[]
for(const suffix of ['','b','c']){
 const root=base+suffix,read=file=>readFileSync(join(root,file),'utf8')
 const projects=[{repo:'papra-hq/papra',revision:'8475d32791d0bc3bb5f45c8da9daf164d6ff3c0c'},...JSON.parse(read('manifest.json'))]
 const runs=[]
 for(const {repo,revision} of projects){
  const name=repo.split('/')[1]
  const events=read(name+'.jsonl').trim().split('\n').map(JSON.parse)
  const calls=events.filter(x=>x.type==='item.completed'&&x.item.server==='saas-audit-mcp').map(x=>x.item)
  const data=tool=>{const call=calls.find(c=>c.tool===tool);if(!call||call.status!=='completed')return;try{return JSON.parse(call.result.content[0].text)}catch{}}
  const report=data('review_saas_product'),follow=data('generate_regression_tests')
  const ok=events.at(-1)?.type==='turn.completed'&&report?.receipts?.length===4&&report.receipts.every(r=>r.status==='completed')&&Object.keys(report.routes||{}).length===26&&Object.entries(report.routes).every(([key,value])=>value!=='call next'||data(key)?.revision===report.revision)
  const startupTimeout=read(name+'.err').split('\n').some(x=>x.includes('startup failed')&&x.includes('saas-audit-mcp')&&x.includes('timed out'))
  runs.push({name,repo,revision,ok:!!ok,startupTimeout,calls:calls.map(c=>({name:c.tool,status:c.status})),report,follow:follow&&{revision:follow.revision,cases:follow.cases}})
  if(suffix==='c'&&existsSync(join(root,name+'.md')))copyFileSync(join(root,name+'.md'),join(out,name+'.md'))
 }
 const stats={success:runs.filter(r=>r.ok).length,missing:runs.filter(r=>!r.ok).map(r=>r.name),timeout:runs.filter(r=>r.startupTimeout).map(r=>r.name),calls:runs.reduce((n,r)=>n+r.calls.length,0)}
 attempts.push({prompt:read('universal.txt'),fingerprint:read('frozen.txt'),stats,runs})
 console.log(stats)
}
writeFileSync(join(out,'codex-runs.json'),JSON.stringify(attempts,null,2))
writeFileSync(join(out,'universal.txt'),attempts.at(-1).prompt)
const times=file=>readFileSync(join(base,file+'-startup.txt'),'utf8').trim().split('\n').map(JSON.parse)
writeFileSync(join(out,'startup.json'),JSON.stringify({before:times('old'),after:times('new')},null,2))
const last=attempts.at(-1).runs
const summary=['# Mr Bugsy local verification','', 'Three waves of separate read-only Codex CLI sessions on the same 11 public snapshots. All 26 tools registered in the configuration. The release workflow covers product, reliability, authored examples and release recommendation. Offline tests exclude remote services and security assessments. Submission to a public project was never attempted.','','| Project | Original prompt | Explicit lookup | Deferred imports | Files in final run | Observations |','|---|---|---|---|---:|---:|',...last.map((r,i)=>'| ['+r.name+'](https://github.com/'+r.repo+'/tree/'+r.revision+') | '+attempts.map(a=>a.runs[i].ok?'Complete':a.runs[i].startupTimeout?'Timeout':'Incomplete').join(' | ')+' | '+(r.report?.coverage.analyzed??'—')+' | '+(r.report?.observationCount??'—')+' |'),'','Complete means four handler receipts and any requested follow-up with matching revision. No findings does not establish absence of defects. Each adjacent Markdown file is the Codex response for the last wave. The JSON ledger contains machine results.','','## Evidence',...last.flatMap(r=>(r.report?.findings||[]).map(f=>'- '+r.name+' · '+f.kind+' · '+f.evidence.map(e=>'['+e+'](https://github.com/'+r.repo+'/blob/'+r.revision+'/'+e.replace(/:(\d+)$/,'#L$1')+')').join(', ')))]
writeFileSync(join(out,'Review.md'),summary.join('\n')+'\n')
if(last.some(r=>!r.ok))process.exitCode=1
