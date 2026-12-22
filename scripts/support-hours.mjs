import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const entry=resolve(process.env.BUGSY_ENTRY||'mcp.js')
const data=JSON.parse(readFileSync('.migration-runs/context23/1.json'))
const pin=JSON.parse(readFileSync('benchmarks/context23-pins.json'))[1]
assert.equal(data.revision,pin.revision)
const original=data.files.find(f=>f.path.endsWith('/wizard/support/store.ts'))
const test=data.files.find(f=>f.path.endsWith('/wizard/support/store.test.ts'))
const changed=original.content.replace('hour < 17','hour < 16')
assert.notEqual(original.content,changed)
const root=mkdtempSync(resolve('.migration-runs/hours-'))
const git=(...args)=>execFileSync('git',['-C',root,'-c','user.name=Fixture','-c','user.email=fixture@example.invalid','-c','core.autocrlf=false',...args])
git('init','-q')
mkdirSync(dirname(resolve(root,original.path)),{recursive:true})
writeFileSync(resolve(root,test.path),test.content)
for(const version of [original.content,changed]){
 writeFileSync(resolve(root,original.path),version)
 git('add','src')
 git('commit','-qm',version===changed?'Simulated earlier closing time':'Pinned source')
}
const client=new Client({name:'hours',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[entry,'--simple']}),{timeout:180000})
 async function run(file){
  const response=await client.callTool({name:'review_saas_product',arguments:{source_type:'folder',source:root,replay_examples:'functions',compare_parent:true}},{timeout:240000})
  const report=response.structuredContent?.founder
  assert(report?.regressionPair,response.content[0].text.slice(0,300))
  const pair=report.regressionPair
  const rows=report.sandboxReplay.rows.filter(r=>r.symbol==='isSupportOnline')
  assert.equal(rows.length,15)
  assert(rows.every(r=>r.scenario?.clock&&r.attempted))
  assert.equal(pair.counts.unverified,0)
  assert.equal(pair.rows.length,15)
  writeFileSync(resolve(root,file+'.md'),response.content[0].text)
  console.log(root,file,pair.counts,pair.rows.filter(r=>r.state==='regressed').map(r=>r.site))
  return {counts:pair.counts,assertions:pair.rows}
 }
 const injected=await run('early-close')
 const errors=injected.assertions.filter(r=>r.state==='regressed')
 assert.equal(errors.length,2)
 assert.deepEqual(errors.map(r=>r.clockUTC),['Wednesday 16:00:00 UTC','Friday 16:00:00 UTC'])
 assert(errors.every(r=>r.oldOutput===true&&r.newOutput===false))
 git('commit','--allow-empty','-qm','Keep changed behavior as comparison base')
 writeFileSync(resolve(root,original.path),original.content)
 const restored=await run('restored')
 assert.equal(restored.counts.recovered,2)
 assert.deepEqual(restored.assertions.filter(r=>r.state==='recovered').map(r=>r.id),errors.map(r=>r.id))
 const digest=s=>createHash('sha256').update(s).digest('hex')
 const result={...pin,source:original.path,sourceDigest:digest(original.content),test:test.path,testDigest:digest(test.content),change:'Close at 16 UTC instead of 17 UTC in a disposable copy. Restore original source.',scope:'Artificial regression on upstream data. No claim that the project shipped this bug.',injected,restored}
 writeFileSync(process.env.BUGSY_ENTRY?resolve(root,'result.json'):'benchmarks/support-hours.json',JSON.stringify(result,null,2)+'\n')
}finally{await client.close()}
