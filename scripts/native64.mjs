import {join,resolve} from 'node:path'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {engineVersion} from '../src/native-review.js'
const group=process.argv[2]
assert(['native64','fresh65'].includes(group))
const packageRoot=resolve(process.env.BUGSY_PACKAGE||'.')
const pins=JSON.parse(readFileSync('benchmarks/'+group+'-pins.json','utf8').replace(/^\uFEFF/,''))
const output=join(process.env.BUGSY_OUTPUT,group)
mkdirSync(output,{recursive:true})
const engine=await engineVersion()
const sample=process.argv.slice(3).map(Number)
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>/^(BUGSY_NATIVE_|TEMP$|TMP$|SystemRoot$|PATH$|USERPROFILE$|HOME$|LOCALAPPDATA$|APPDATA$)/i.test(k)))
const client=new Client({name:'native-verifier',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[join(packageRoot,'mcp.js'),'--simple'],env}),{timeout:120000})
 assert.equal(client.getServerVersion().version,'0.24.0')
 for(const [index,p] of pins.entries()){
  if(sample.length&&!sample.includes(index))continue
  const source=resolve(process.env.BUGSY_TREES,group,String(index))
  const dest=join(output,index+'.json')
  const git=(...args)=>execFileSync('git',args,{encoding:'utf8',cwd:source}).trim()
  assert.equal(git('rev-parse','HEAD'),p.revision)
  assert.equal(git('status','--porcelain'),'')
  if(existsSync(dest)){const old=JSON.parse(readFileSync(dest));assert(old.engine===engine&&old.revision===p.revision);continue}
  const reply=await client.callTool({name:'review_saas_product',arguments:{source_type:'folder',source,replay_examples:'native',native_approved:true}},{timeout:1200000})
  assert(!reply.isError,reply.content[0].text.slice(0,250))
  const data=reply.structuredContent
  assert.equal(data.engine,engine)
  assert.equal(data.passed,data.rows.reduce((a,x)=>a+x.passed,0))
  for(const r of data.rows){
   assert(existsSync(join(source,r.file)))
   if(r.passed)assert(r.modules.length&&!r.reason)
   for(const file of r.modules)assert(existsSync(join(source,file)))
  }
  assert.equal(git('status','--porcelain'),'')
  writeFileSync(dest,JSON.stringify({...p,...data}))
  console.log(index,p.project,data.passed,data.blocked)
 }
}finally{await client.close()}
