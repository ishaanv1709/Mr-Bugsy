import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
const dir=resolve(process.argv[2]),out=resolve(process.argv[3])
mkdirSync(out,{recursive:true})
const read=f=>readFileSync(join(dir,f),'utf8')
const projects=[{repo:'papra-hq/papra',revision:'8475d32791d0bc3bb5f45c8da9daf164d6ff3c0c'},...JSON.parse(read('manifest.json'))]
const runs=[]
for(const p of projects){
 const name=p.repo.split('/')[1]
 const events=read(name+'.jsonl').trim().split('\n').map(x=>JSON.parse(x))
 const calls=events.filter(x=>x.type==='item.completed'&&x.item.server==='saas-audit-mcp').map(x=>x.item)
 const first=events.find(x=>x.type==='item.started'&&['command_execution','mcp_tool_call'].includes(x.item.type))
 const main=calls.find(c=>c.tool==='review_saas_product')
 assert.equal(events.at(-1).type,'turn.completed')
 assert.equal(main.status,'completed')
 assert.equal(main.arguments.workflow,'release')
 const result=JSON.parse(main.result.content[0].text)
 assert.equal(result.receipts.length,4)
 assert(result.receipts.every(x=>x.status==='completed'))
 const nameMap=calls.map(c=>({tool:c.tool,status:c.status}))
 const run={...p,name,firstAction:first?.item.tool||first?.item.type,clientCalls:nameMap,otherCommands:events.filter(x=>x.type==='item.completed'&&x.item.type==='command_execution').length,bugsy:result}
 console.log(name,run.firstAction,nameMap.length,run.otherCommands,result.coverage.analyzed,result.observationCount,result.findings.length)
 runs.push(run)
 copyFileSync(join(dir,name+'.md'),join(out,name+'.md'))
}
const receipt={buildFingerprint:read('frozen.txt'),prompt:read('universal.txt'),mode:'Read-only Codex CLI, two concurrent runs, no named specialist calls required. All results below are the server replies. No Papra or holdout code was run.',runs}
writeFileSync(join(out,'server-evidence.json'),JSON.stringify(receipt,null,2))
const list=runs.map(r=>'| ['+r.name+'](https://github.com/'+r.repo+'/tree/'+r.revision+') | '+r.clientCalls.length+' | '+r.bugsy.receipts.length+' | '+r.bugsy.coverage.analyzed+' | '+r.bugsy.coverage.oversize+' | '+r.bugsy.observationCount+' | '+r.bugsy.findings.length+' |').join('\n')
const sections=runs.map(r=>{
 const doc=read(r.name+'.md')
 const links=r.bugsy.findings.map(f=>'- '+f.kind+' · '+f.evidence.map(ref=>{let [file,n]=ref.split(':');return '['+ref+'](https://github.com/'+r.repo+'/blob/'+r.revision+'/'+file+(n?'#L'+n:'')+')'}).join(', ')).join('\n')
 return '## '+r.name+'\n\n### Evidence locations returned by Mr Bugsy\n\n'+links+'\n\n### Original Codex response\n\n'+doc
}).join('\n\n---\n\n')
writeFileSync(join(out,'Review.md'),`# Mr Bugsy • Six-project orchestration test

The revised prompt explicitly requests one MCP entry point. The server runs four internal source-review stages for product, reliability, business rule evidence and a release decision. Stage counts are not additional client calls. All six received the same prompt. The build was frozen after development on Papra. Five public repositories were selected outside the saved benchmark lists.

| Pinned project | MCP calls | Stages | Eligible files read | Over 1 MiB | Observations | Shown |
|---|---:|---:|---:|---:|---:|---:|
${list}

### How to interpret the results

- **Papra:** The cleanup function logs item failures and still returns the input length as the deleted count. This is a real source-level accounting issue, identified previously in a manual review. User-facing loss or deletion was not demonstrated.
- **Spliit:** The cache installation explicitly tolerates missing assets. No defect established.
- **Rybbit:** The Italian message at key 3kuvZk replaces a dynamic option with a fixed label. Verify product intent in the UI. The other four language flags are not evidence of broken rendering. Repetition and ICU plural syntax account for differences.
- **Teable:** Ignoring settled results may be intentional synchronization. For example, export cleanup waits for both operations in a finally block. No customer-facing defect proven.
- **Inbox Zero:** The batch sites include cleanup and analytics. Some handle errors inside individual tasks. No customer failure proven.
- **ClassroomIO:** The visible repeated HTML ids are concentrated in prototypes. Their presence does not establish a production issue.

The spot checks above are reviewer interpretation. Server receipts and raw Codex narratives follow separately. Codex may assign speculative severity. No production app, project test suite, credentials or external account was exercised. No security assurance or release clearance follows from the counts. The server displays a maximum of 15 observations per project. Files over 1 MiB, skipped folders and unsupported formats are excluded. The business-rules stage inventories authored examples, not their correctness. The release decision requires runtime evidence.

### Prompt

${receipt.prompt}

### Test boundaries

The Codex client had the primary review tool restored for read-only use, with nine unrelated or out-of-scope tools disabled. In the earlier baseline the primary tool was disabled. The original zero-tool run is not a controlled A/B comparison. Codex can still ignore arbitrary requests. This measures response to an explicit instruction and does not prove autonomous discovery.

${sections}`)
