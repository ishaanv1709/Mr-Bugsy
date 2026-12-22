import {mkdtempSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve,dirname,sep} from 'node:path'
import {tmpdir} from 'node:os'
import {gzipSync,gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'

const root=mkdtempSync(resolve(tmpdir(),'bugsy-transport-'))
const frozen=JSON.parse(gunzipSync(readFileSync('benchmarks/holdout37-results.json.gz')))
const client=new Client({name:'functional-transport',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
const pkg=resolve(process.env.BUGSY_PACKAGE||'.')
const rows=[]
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve(pkg,'mcp.js'),'--simple']}),{timeout:120000})
 const version=client.getServerVersion().version
 assert.equal(version,JSON.parse(readFileSync(resolve(pkg,'package.json'))).version)
 console.log(version,root)
 const tools=await client.listTools()
 assert.equal(tools.tools.length,1)
 assert(tools.tools[0].inputSchema.properties.functional_baseline)
 for(const [i,ref] of frozen.entries()){
  const data=JSON.parse(readFileSync(resolve(process.env.BUGSY_SAMPLES,i+'.json')))
  assert.equal(data.revision,ref.revision)
  assert.equal(createHash('sha256').update(JSON.stringify(data.files)).digest('hex'),ref.digest)
  const source=resolve(root,String(i))
  for(const f of data.files){
   const path=resolve(source,f.path)
   assert(path.startsWith(source+sep)&&!/[\\:]/.test(f.path)&&!f.path.split('/').some(x=>['','.','..','.git'].includes(x.toLowerCase())))
   mkdirSync(dirname(path),{recursive:true})
   writeFileSync(path,f.content,{flag:'wx'})
   assert.equal(readFileSync(path,'utf8'),f.content)
  }
  const reply=await client.callTool({name:'review_saas_product',arguments:{source_type:'folder',source,replay_examples:'project',functional_baseline:ref.current.cases.map(({id,status})=>({id,status}))}},{timeout:300000})
  assert(!reply.isError,reply.content[0].text.slice(0,220))
  const {revision,mode,summary,delta,verdict,outcomes,rows:cases}=reply.structuredContent
  assert.equal(mode,'project')
  assert.equal(summary.files,ref.sampled)
  const actual=new Map(outcomes.map(x=>[x.id,x.status]))
  const old=new Map(ref.current.cases.map(x=>[x.id,x.status]))
  const differing=ref.current.cases.filter(x=>actual.get(x.id)!==x.status)
  const extra=outcomes.filter(x=>!old.has(x.id))
  assert.equal(actual.size,cases.length)
  assert.equal(cases.filter(x=>x.attempted&&x.status!=='unknown').length,summary.compared)
  assert.equal(cases.filter(x=>x.status==='unknown').length,summary.unknown)
  console.log(ref.project,summary.compared,summary.unknown,'changed/absent',differing.length,'extra',extra.length,'lost',delta.lost.length)
  assert.equal(extra.length,0)
  assert.equal(actual.size,old.size)
  assert.equal(delta.lost.length,0)
  assert.equal(delta.regressed.length,0)
  for(const id of old.keys())assert(actual.has(id))
  rows.push({version,project:ref.project,digest:ref.digest,revision,summary,delta,verdict,differing,extra,outcomes,details:cases.filter(x=>x.fixture||x.status!=="consistent")})
  writeFileSync(resolve(root,'receipts.json'),JSON.stringify(rows))
 }
}finally{await client.close()}
assert.equal(rows.length,10)
writeFileSync('benchmarks/release39.json.gz',gzipSync(JSON.stringify(rows)))
