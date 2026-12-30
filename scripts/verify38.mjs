import {gunzipSync} from 'node:zlib'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const load=k=>JSON.parse(gunzipSync(readFileSync('benchmarks/'+k+'.json.gz')))
const frozen=load('holdout37-results'),mcp=load('transport38')
assert.equal(mcp.length,10)
const lines=[]
for(const [i,ref] of frozen.entries()){
 const r=mcp[i]
 assert.equal(r.project,ref.project)
 assert.equal(r.digest,ref.digest)
 assert.equal(r.version,'0.20.0-preview.13')
 const actual=new Map(r.outcomes.map(c=>[c.id,c.status]))
 assert.equal(actual.size,r.outcomes.length)
 assert.deepEqual(actual,new Map(ref.current.cases.map(c=>[c.id,c.status])))
 for(const key of ['lost','regressed','recovered'])assert.deepEqual(r.delta[key],[])
 assert.deepEqual(new Set(r.delta.gained),new Set(ref.added))
 assert.equal(r.summary.compared,ref.current.completed)
 assert.equal(r.summary.different,ref.current.different)
 assert.equal(r.summary.unknown,ref.current.unknown)
 assert.equal(r.summary.files,ref.sampled)
 lines.push('| '+[r.project,ref.previous.completed,r.summary.compared,r.summary.different,r.summary.unknown,r.delta.gained.length,r.verdict].join(' | ')+' |')
}
const sum=k=>mcp.reduce((s,r)=>s+r.summary[k],0)
const count=mcp.reduce((s,r)=>s+r.outcomes.length,0)
console.log({count,completed:sum('compared'),matched:sum('consistent'),different:sum('different'),unknown:sum('unknown')})
const report=['# Mr Bugsy • MCP folder replay','',
'Preview.13 reproduced all '+count+' recorded case outcomes on the same ten samples used in the preview.12 blind comparison. This follow-up exercised folder loading, tool discovery, review_saas_product over stdio, and comparison with the preview.10 outcomes. It is a transport verification on the frozen inputs. See [the original blind comparison](FUNCTIONAL-AUDIT.md) for project revisions and sampling limits.','',
'| Project | Preview.10 | Preview.13 | Different | Unknown | Newly measured | Agent verdict |','|---|---:|---:|---:|---:|---:|---|',...lines,'',
'All earlier measured calls retained their outcomes. Canvas added 18 agreements. The other nine projects tied. Testing individual helpers cannot establish the behavior of a running service. The unsupported examples and output differences remain unresolved. No result from this mode counts toward the 60-control catalog.','',
'## Try it with your coding agent','',
'Ask the agent to run review_saas_product with source_type folder, the absolute project path as source and replay_examples set to project. Retain structuredContent.outcomes for the same project. After editing, repeat the call with those outcomes as functional_baseline. Request the regressions, lost examples and the first source location to check.','',
'The comparison distinguishes lost coverage from a changed output. Removing or rewriting a test can change the case ID. A lost ID can also mean the project sample changed. The caller supplies the baseline. The MCP does not store prior results itself.','',
'## Reproduction','',
'Run node scripts/verify38.mjs to verify all receipts. To rerun the MCP calls, prepare BUGSY_SAMPLES with python scripts/final28-sample.py --holdout37 and point BUGSY_PACKAGE to the extracted preview.13 folder with installed dependencies. Run node scripts/transport38.mjs. The process creates temporary folders under the system temp directory. Run node scripts/git-transport38.mjs for a local Git fixture that maps a test GitHub URL to a disposable repository using only the file protocol. This fixture does not contact GitHub.','']
writeFileSync('docs/reports/MCP-REPLAY.md',report.join('\n'))
