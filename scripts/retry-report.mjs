import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const rows=JSON.parse(readFileSync('benchmarks/async-retry.json'))
const change=JSON.parse(readFileSync('benchmarks/retry-change.json'))
assert.equal(rows.length,6)
const lines=['# Does the retry policy actually recover?','','We replayed a synthetic dependency inside six previously sampled projects. The selection was based on an exported asynchronous function accepting an operation and catching failures. These are development examples, not a blind holdout. No network requests, production data or upstream installations were needed for the replay.','','| Project and source | Immediate success | One transient failure | Persistent failure | Retry control | Original controls completed out of 60 |','| --- | --- | --- | --- | --- | --- |']
for(const r of rows){
 const target=r.retry.observations[0]
 const link=target?'['+r.project+'](https://github.com/'+r.project+'/blob/'+r.revision+'/'+target.path+'#L'+target.site.split(':').at(-1)+')':r.project
 const counts=[0,1,2].map(i=>r.retry.observations.find(x=>x.vector===i)?.retryTrace?.attempts??'unknown')
 if(r.completed.includes('integration-timeouts'))assert(!counts.includes('unknown'))
 lines.push('| '+link+' | '+counts.join(' | ')+' | '+r.retry.status+' | '+r.priorControls+' → '+r.completed.length+' |')
}
assert.equal(change.regressed.counts.regressed,1)
assert.equal(change.recovered.counts.recovered,1)
const m=rows.find(r=>r.project==='mattermost/mattermost')
const d=rows.find(r=>r.project==='midday-ai/midday')
const counts=r=>r.retry.observations.map(o=>o.retryTrace?.attempts)
assert.deepEqual(counts(m),[1,2,2])
assert.deepEqual(counts(d),[1,2,3])
lines.push('','The three columns give observed calls to the synthetic operation. The existing integration-timeouts control expects 1, 2 and 3. Its input requests zero, one or nine consecutive failures before success. Only three comparable results from the same declaration complete a control. A target that rejects this type of failure, has unmet dependencies or never settles can remain incomplete. The timer simulates callback ordering, not actual latency, browser scheduling or successful delivery.','','## Customer impact','','Mattermost’s chunk loader returns a successful receipt after one transient failure. A persistent failure stops after two attempts. The implementation explicitly retries once. That differs from the three-attempt reference, and may be intentional. Check the recovery action users see after a failed download before changing the limit.','','Midday’s retry helper returns the receipt on the second call after a transient timeout. Persistent failures stop after three attempts. In a disposable copy we lowered the default from two retries to one. Two examples were unchanged, one regressed. Restoring the original default recovered the same example. This is a controlled change to a published helper. It is not a claim about a shipped issue.','','[Source-level attempts](../../benchmarks/async-retry.json) · [Revision comparison](../../benchmarks/retry-change.json)','','## Reproduce','','From the checkout, install the locked dependencies with Node 24. Use the pinned samples described in APPLICATION-REPORT.md, SCENARIO-REPORT.md and DEPENDENCY-REPORT.md. Run node scripts/retry-cohort.mjs and node scripts/retry-proof.mjs, then node scripts/retry-report.mjs. The cohort checks file contents against stored input digests. Synthetic receipts provide no assurance about real services.','')
writeFileSync('docs/reports/RETRY-REPORT.md',lines.join('\n'))
console.log(lines.filter(x=>x.startsWith('| [')).join('\n'))
