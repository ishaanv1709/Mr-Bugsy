import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import assert from 'node:assert/strict'
const dir=resolve(process.env.BUGSY_PACKAGE||'.')
const repo=mkdtempSync(join(tmpdir(),'bugsy-synthetic-'))
const git=(...args)=>execFileSync('git',args,{cwd:repo,windowsHide:true})
git('init','-q')
writeFileSync(join(repo,'receipt.ts'),'export function discount(total){return total-10}')
writeFileSync(join(repo,'receipt.test.ts'),"import {discount} from './receipt';expect(discount(50)).toBe(40)")
git('add','receipt.ts','receipt.test.ts')
git('-c','user.name=Test','-c','user.email=test@example.invalid','-c','commit.gpgsign=false','commit','-qm','fixture')
const url='https://github.com/test-owner/synthetic-cart'
const env={...process.env,GIT_ALLOW_PROTOCOL:'file',GIT_CONFIG_COUNT:'1',GIT_CONFIG_KEY_0:'url.'+pathToFileURL(repo).href+'.insteadOf',GIT_CONFIG_VALUE_0:url}
const client=new Client({name:'github-fixture',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[join(dir,'mcp.js'),'--simple'],env}))
 const run=async(source_type,source,baseline)=>{
  const r=await client.callTool({name:'review_saas_product',arguments:{source_type,source,replay_examples:'whole',functional_baseline:baseline}})
  assert(!r.isError,r.content[0].text.slice(0,200))
  return r.structuredContent
 }
 const local=await run('folder',repo)
 assert(local.summary.whole)
 assert.equal(local.summary.consistent,1)
 const cloned=await run('github',url,local.outcomes)
 assert(cloned.summary.whole)
 assert.deepEqual(local.outcomes,cloned.outcomes)
 assert.equal(cloned.delta.lost.length,0)
 assert.equal(cloned.delta.regressed.length,0)
 console.log(client.getServerVersion().version,'local and Git transport outcomes agree',cloned.outcomes)
}finally{await client.close()}
