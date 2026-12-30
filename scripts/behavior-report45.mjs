import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const groups=[42,43,45]
const capture=process.argv.includes('--capture')
const followup=process.argv.includes('--followup')
const archive=followup?'benchmarks/behavior46.json.gz':'benchmarks/behavior45.json.gz'
const pins=groups.flatMap(n=>JSON.parse(readFileSync('benchmarks/holdout'+n+'-pins.json','utf8').replace(/^\uFEFF/,'')))
const runs=capture?pins.map((_,i)=>JSON.parse(readFileSync(join(process.env.BUGSY_PARENT,'bugsy-unseen'+groups[Math.floor(i/10)],(followup?'followup-':'behavior-')+i%10+'.json')))):JSON.parse(gunzipSync(readFileSync(archive)))
assert.equal(runs.length,30)
assert.equal(new Set(runs.map(r=>r.project)).size,30)
const lines=['# Generated checks and project tests','',followup?'Follow-up after tuning on all three groups. [See the earlier blind results](BEHAVIOR-RESULTS.md).':'First comparison, before the final fixture updates.','',
 'The MCP calls supported JavaScript and TypeScript helpers in isolation. It proposes inputs for ordinary behaviors such as numeric bounds and list membership. A proposed rule can be wrong. Agreement is not evidence of product readiness, and a disagreement needs human review. These checks never increase the counts of project-authored comparisons. No application servers were started.','',
 'The first two groups were available during development. The third group was frozen separately. Zeroes are included. Each paired run requires exact agreement with the previous project-authored outcome IDs and statuses before writing a result.','']
for(let i=0;i<30;i+=10){
 const group=runs.slice(i,i+10)
 lines.push('## '+['Development group A','Development group B','Fresh comparison'][i/10],'','| Project | Indexed files | Authored comparisons | Generated calls completed | Proposed rule disagrees | Generated unknowns |','|---|---:|---:|---:|---:|---:|')
 const counts=group.map((r,k)=>{
  const h=r.hypotheses
  assert.equal(r.project,pins[i+k].project)
  assert.equal(r.revision,pins[i+k].revision)
  assert.equal(h.rows.length,new Set(h.rows.map(x=>x.id)).size)
  assert.equal(h.completed,h.rows.filter(x=>['agrees','disagrees'].includes(x.status)).length)
  assert.equal(h.disagrees,h.rows.filter(x=>x.status==='disagrees').length)
  assert.equal(h.unknown,h.rows.length-h.completed)
  const values=[r.summary.files,r.summary.compared,h.completed,h.disagrees,h.unknown]
  lines.push('| ['+r.project+'](https://github.com/'+r.project+'/tree/'+r.revision+') | '+values.join(' | ')+' |')
  return values
 })
 lines.push('| Total | '+counts[0].map((_,j)=>counts.reduce((a,c)=>a+c[j],0)).join(' | ')+' |','')
}
lines.push('## Inputs and observed results','')
for(const r of runs){
 for(const d of r.hypotheses.disagreements||[]){
  lines.push('### '+r.project+' · Same input, different behavior','',d.symbol+' with input '+JSON.stringify(d.args)+'. '+d.question,'')
  for(const o of d.observed){
   const [path,line]=o.site.split(':')
   lines.push('- ['+path.split('/').at(-1)+' line '+line+'](https://github.com/'+r.project+'/blob/'+r.revision+'/'+path+'#L'+line+') returned '+JSON.stringify(o.actual))
  }
  lines.push('',d.acceptance,'')
 }
 if(!r.hypotheses.rows.length&&!r.additions?.length)continue
 lines.push('### '+r.project,'')
 for(const c of r.additions||[])lines.push('- Additional authored assertion · '+c.site+' · '+c.status)
 for(const c of r.hypotheses.rows){
  const [path,line]=c.site.split(':')
  const href='https://github.com/'+r.project+'/blob/'+r.revision+'/'+path.split('/').map(encodeURIComponent).join('/')+'#L'+line
  lines.push('- ['+c.symbol+']('+href+') · '+c.rule+' · input `'+JSON.stringify(c.args)+'` · expected `'+JSON.stringify(c.expected)+'` · observed `'+(c.status==='unknown'?'unknown':JSON.stringify(c.actual))+'`')
 }
 lines.push('')
}
lines.push('Run `node scripts/behavior-report45.mjs` to recount the stored results. For fresh runs, set BUGSY_UNSEEN to 42, 43 or 45 and BUGSY_FULL to a separate empty directory per group. Run `python scripts/full41.py`, then `node scripts/behavior45.mjs`. For group 45 run `node scripts/behavior45.mjs --published` first with BUGSY_PACKAGE set to the installed v0.21.1 package directory. Clear BUGSY_PACKAGE before measuring the current checkout.','')
if(followup){
 const sample=runs.find(r=>r.project==='stirling-tools/stirling-pdf')
 const proof=sample.hypotheses.disagreements.find(x=>x.symbol==='median')
 assert.deepEqual(proof.observed.map(x=>x.actual).sort(),[3,4,5,5])
 writeFileSync('public-demo/behavior-proof.json',JSON.stringify({project:sample.project,revision:sample.revision,...proof},null,2)+'\n')
}
if(capture)writeFileSync(archive,gzipSync(JSON.stringify(runs)))
writeFileSync(followup?'docs/reports/BEHAVIOR-FOLLOWUP.md':'docs/reports/BEHAVIOR-RESULTS.md',lines.join('\n').replace('scripts/behavior-report45.mjs',followup?'scripts/behavior-report45.mjs --followup':'scripts/behavior-report45.mjs').replace('Clear BUGSY_PACKAGE',followup?'Set BUGSY_FOLLOWUP to 1. Clear BUGSY_PACKAGE':'Clear BUGSY_PACKAGE').replace('Fresh comparison',followup?'Third group after tuning':'Fresh comparison'))
console.log(lines.filter(x=>x.startsWith('| Total')).join('\n'))
