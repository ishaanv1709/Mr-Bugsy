import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const parent='1a9dfdc35dff5245fa50de7a034ccf4f241c7c08',fix='e0b6d22af1cd64f76097348c012aec194730cc95'
mkdirSync('.migration-runs',{recursive:true})
const root=mkdtempSync(resolve('.migration-runs/midday-'))
const git=(...args)=>execFileSync('git',['-C',root,'-c','user.name=Fixture','-c','user.email=fixture@example.invalid','-c','core.autocrlf=false',...args])
git('init','-q')
mkdirSync(root+'/packages/import/src',{recursive:true})
for(const sha of [parent,fix]){
 for(const name of ['utils.ts','utils.test.ts']){
  const path='packages/import/src/'+name
  const cache='.migration-runs/history21/'+sha+'-'+name
  const data=existsSync(cache)?readFileSync(cache):await fetch('https://raw.githubusercontent.com/midday-ai/midday/'+sha+'/'+path).then(r=>{assert(r.ok);return r.text()})
  writeFileSync(root+'/'+path,data)
 }
 git('add','packages')
 git('commit','-qm',sha)
}
const client=new Client({name:'history',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve(process.env.BUGSY_ENTRY||'mcp.js'),'--simple']}),{timeout:120000})
 const result=await client.callTool({name:'review_saas_product',arguments:{source_type:'folder',source:root,replay_examples:'functions',compare_parent:true}},{timeout:180000})
 const pair=result.structuredContent?.founder?.regressionPair
 assert(pair,result.content[0].text.slice(0,300))
 console.log(root,pair.counts,pair.rows.filter(r=>r.state==='recovered').map(r=>[r.site,r.oldOutput,r.newOutput]))
 writeFileSync(process.env.BUGSY_ENTRY?root+'/result.json':'benchmarks/midday-pair.json',JSON.stringify({project:'midday-ai/midday',parent,fix,scope:pair.scope,counts:pair.counts,rows:pair.rows},null,2)+'\n')
 assert.equal(pair.rows.filter(r=>r.symbol==='formatAmountValue'&&r.state==='recovered').length,4)
 assert(result.content[0].text.includes('Did this revision fix'))
}finally{await client.close()}
