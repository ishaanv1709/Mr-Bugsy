import {existsSync,readFileSync,writeFileSync,mkdtempSync,mkdirSync} from 'node:fs'
import {dirname,resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const source={"project":"midday-ai/midday","revision":"51587319f26a0ffaa9dfccab1920373cb65689b7"}
const path='packages/documents/src/utils/retry.ts'
const cache='.migration-runs/recheck21/6.json'
let content
if(existsSync(cache)&&!process.argv.includes('--download')){
 const saved=JSON.parse(readFileSync(cache))
 assert.equal(saved.revision,source.revision)
 content=saved.files.find(f=>f.path===path)?.content
}else{
 const response=await fetch('https://raw.githubusercontent.com/'+source.project+'/'+source.revision+'/'+path,{redirect:'error',signal:AbortSignal.timeout(30000)})
 if(!response.ok)throw Error('Could not read the pinned public example. HTTP '+response.status)
 content=await response.text()
}
assert.equal(createHash('sha256').update(content).digest('hex'),'6e81c7520614840dd42682f0dccd9c1c8d7c6a1f3cec8d51d21dbec600b6866d','The upstream sample differs from the verified bytes.')
mkdirSync('.migration-runs',{recursive:true})
const file={path,content}
const changed=file.content.replace('maxRetries = 2','maxRetries = 1')
assert.notEqual(changed,file.content)
const root=mkdtempSync(resolve('.migration-runs/retry-change-'))
const git=(...args)=>execFileSync('git',['-C',root,'-c','user.name=Fixture','-c','user.email=fixture@example.invalid','-c','core.autocrlf=false',...args])
git('init','-q')
const target=resolve(root,file.path)
mkdirSync(dirname(target),{recursive:true})
for(const [i,text] of [file.content,changed].entries()){
 writeFileSync(target,text)
 git('add','packages')
 git('commit','-qm','fixture '+i)
}
const client=new Client({name:'retry-change',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve(process.env.BUGSY_ENTRY||'mcp.js'),'--simple']}),{timeout:180000})
 async function verify(label){
  const result=await client.callTool({name:'review_saas_product',arguments:{source_type:'folder',source:root,replay_examples:'functions',compare_parent:true}},{timeout:120000})
  const report=result.structuredContent?.founder
  assert(report?.regressionPair,result.content[0].text.slice(0,160))
  const retry=report.sandboxReplay.fixed.items.find(x=>x.id==='integration-timeouts')
  const pair=report.regressionPair
  assert.equal(pair.counts[label],1)
  assert.equal(pair.counts.unchanged,2)
  assert.equal(pair.counts.unverified,0)
  assert.equal(retry.compared,3)
  assert(result.content[0].text.includes('Persistent failure'))
  writeFileSync(resolve(root,label+'.md'),result.content[0].text)
  console.log(root,label,retry.observations.map(o=>o.observed.attempts))
  return {counts:pair.counts,rows:pair.rows,observations:retry.observations}
 }
 const regressed=await verify('regressed')
 git('commit','--allow-empty','-qm','keep changed policy as comparison base')
 writeFileSync(target,file.content)
 const recovered=await verify('recovered')
 assert.equal(regressed.rows.find(r=>r.state==='regressed').id,recovered.rows.find(r=>r.state==='recovered').id)
 writeFileSync(process.env.BUGSY_ENTRY?resolve(root,'receipts.json'):'benchmarks/retry-change.json',JSON.stringify({project:source.project,revision:source.revision,path:file.path,scope:'Simulated local change of maxRetries from 2 to 1 followed by restoration. No external operation was performed.',regressed,recovered},null,2)+'\n')
}finally{await client.close()}
