import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const read=file=>JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''))
function group(nums,stripped=false){
 return nums.flatMap(n=>read('benchmarks/holdout'+n+'-pins.json').map(({project,revision},i)=>{
  const get=v=>read(join(process.env.BUGSY_OUTPUT,v+'-'+n+'-'+i+(stripped?'-stripped':'')+'.json'))
  const before=get('0.22.8'),after=get('0.23.0')
  assert.equal(before.project,project)
  assert.equal(after.project,project)
  assert.equal(before.revision,after.revision)
  assert.equal(before.files,after.files)
  if(stripped){assert.equal(after.authored,0);assert.equal(after.tests,0);assert.equal(before.tests,0)}
  for(const r of [before,after]){
   r.indexHash=r.revision
   delete r.revision
   delete r.project
  }
  return {project,revision,before,after}
 }))
}
const report={prior:group([53,55,57,59,61]),fresh:group([63]),stripped:group([63],true)}
const sections=['# Mr Bugsy 0.23.0 | Behavior without test setup',
'After benchmarking, the report wording and display order changed to highlight a changed sample and distinguish generated observations from absent project assertions. The execution engine stayed frozen. The 15 earlier zero-assertion projects still have zero completed authored comparisons. Two of those projects get only plural form checks. The extra generated counts in the additional group vary with the time budget. The largest project accounts for 10,460 of 12,218 authored comparisons. wger supplied only four eligible files and yielded no execution.',
'Compare the published 0.22.8 and 0.23.0 packages on identical supported JS/TS indexes. The first 50 projects informed development. The additional ten were pinned after the package was built. Repository availability determined inclusion. This is a convenience sample. The stripped group reuses the ten additional projects after removing common test and fixture paths. It is a simulation, not ten more independent projects.',
'Authored counts isolated comparisons against existing expectations, including disagreements. Generated counts proposed rule checks, including plural form selection. Observations count input cases repeated in fresh contexts on helpers with at least two distinct outputs. They have no correctness oracle. A project with any of these is counted once in reach. A single helper or translation rule can produce many examples. Budgets can vary by machine. No production, whole-application or security assurance follows.']
for(const [name,set] of Object.entries(report)){
 sections.push('## '+name)
 const lines=['| Project | Authored old → new | Generated old → new | New observations | Budget reached |','|---|---:|---:|---:|---|']
 for(const {project,revision,before:b,after:a} of set)lines.push('| ['+project+'](https://github.com/'+project+'/tree/'+revision+') | '+b.authored+' → '+a.authored+' | '+b.generated+' → '+a.generated+' | '+a.observations+' | '+(a.limited?'yes':'no')+' |')
 for(const key of ['before','after']){
  const rows=set.map(x=>x[key])
  const sum=k=>rows.reduce((s,r)=>s+r[k],0)
  const text=rows[0].version+' · '+rows.filter(x=>x.authored||x.generated||x.observations).length+'/'+rows.length+' with any execution. '+sum('authored')+' authored comparisons across '+rows.filter(x=>x.authored).length+' projects, '+sum('different')+' disagreements, '+sum('unknown')+' unresolved. '+sum('generated')+' generated rule checks, '+sum('plural')+' plural cases, '+sum('disagreements')+' rule disagreements. '+sum('observations')+' contrast observations across '+rows.filter(x=>x.observations).length+' projects. '+sum('unavailable')+' unsupported sample calls.'
  console.log(name,text)
  sections.push(text)
 }
 sections.push(lines.join('\n'))
}
sections.push('## Reproduce','Check out v0.23.0 and run `npm ci --ignore-scripts` with Node 24. Install the two release archives separately. For each N in 53, 55, 57, 59, 61 and 63 set BUGSY_UNSEEN to N and BUGSY_FULL to a new folder named bugsy-unseenN inside BUGSY_PARENT. Run `python scripts/full41.py`. Set BUGSY_OUTPUT to an empty results directory. For each version set BUGSY_PACKAGE to its installed saas-audit-mcp directory and run `node scripts/observe63.mjs 53 55 57 59 61 63`. Run `node scripts/report63.mjs` once. Use fresh directories to avoid reusing cached runs. The index digest under each result refers to file content, while revision identifies the upstream commit.',
'[Explore all rows](https://saas-audit-mcp-demo.vercel.app/demo/#observe) · [Machine-readable results](../../public-demo/observe63.json)')
writeFileSync('docs/reports/OBSERVE-63.md',sections.join('\n\n')+'\n')
writeFileSync('public-demo/observe63.json',JSON.stringify(report,null,2)+'\n')
