import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const read=p=>JSON.parse(readFileSync(p))
const pins=read('benchmarks/validation31-pins.json')
const rows=read('benchmarks/validation31-results.json')
assert.equal(rows.length,3)
const verified=r=>{
 const ok=r.cases.filter(c=>c.attempted&&['consistent','different'].includes(c.status))
 const map=new Map(ok.map(c=>[c.id,c]))
 assert.equal(map.size,r.summary.compared)
 assert.equal(r.cases.filter(c=>c.status==='unknown').length,r.summary.unknown)
 return map
}
const output=['# Three fresh projects • preview.8 to preview.9','','Revisions frozen in 364271b before downloading their source. The same pairs were tested through local MCP stdio, alternating order. Each sample is capped at 600 test-oriented files. This measures isolated functional calls. No application installation, production traffic or full test suite was used.','','| Repository | Completed | Unknown | Different | Exact IDs dropped | Original controls out of 60 |','|---|---:|---:|---:|---:|---:|']
const details=[]
for(const [i,row] of rows.entries()){
 const {before,after,project,revision}=row
 assert.equal(project,pins[i].project)
 assert.equal(revision,pins[i].revision)
 const sample=read('.migration-runs/validation31/'+i+'.json')
 assert.equal(row.digest,createHash('sha256').update(JSON.stringify(sample.files)).digest('hex'))
 const x=verified(before),y=verified(after)
 const lost=[...x.keys()].filter(k=>!y.has(k))
 const fields=['compared','unknown','different'].map(k=>before.summary[k]+' → '+after.summary[k])
 output.push('| '+['['+project+'](https://github.com/'+project+'/tree/'+revision+')',...fields,lost.length,before.controls.length+' → '+after.controls.length].join(' | ')+' |')
 details.push('## '+project,'',row.files+' sampled files out of '+row.eligible+' eligible. Completed original categories in preview.9 include '+(after.controls.join(', ')||'none')+'.','')
 for(const [id,c] of y){
  const change=!x.has(id)?'Added':x.get(id).status!==c.status?'Changed':c.status==='different'?'Unchanged disagreement':''
  if(change)details.push('- '+change+' · '+c.symbol+' · '+c.site+' · '+c.status)
 }
 for(const id of lost)details.push('- Lost · '+x.get(id).site+' · '+id)
 details.push('')
}
const count=rows.filter(r=>r.after.summary.compared>0&&r.after.summary.compared>=r.before.summary.compared).length
const wins=rows.filter(r=>r.after.summary.compared>r.before.summary.compared).length
output.push('',count+'/3 returned at least one result and matched or exceeded the baseline count. '+wins+'/3 increased. Additional mock observations do not count toward this total. Differences require native confirmation.','','For reproduction, run python scripts/final28-sample.py --validation. Set BASELINE_ENTRY and CANDIDATE_ENTRY to the extracted preview.8 and preview.9 mcp.js paths. Run node scripts/final28.mjs --validation and node scripts/validation31-report.mjs. Use a fresh validation31 cache for a new run.','',...details)
writeFileSync('docs/reports/VALIDATION31.md',output.join('\n').trimEnd()+'\n')
console.log(output.slice(5,10))
