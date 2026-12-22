import {mkdtempSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,dirname} from 'node:path'
import {createHash} from 'node:crypto'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'

const row=JSON.parse(gunzipSync(readFileSync('benchmarks/holdout37-results.json.gz'))).find(r=>r.project==='instructure/canvas-lms')
const files=[
 ['ui/shared/grading/__tests__/GradeInputHelper.test.js','4f93e0d62e3590a0b1361eb119441c91beb1742d88119293318882ec2ae13356'],
 ['ui/shared/grading/GradeInputHelper.ts','42145e3b56bbf1c339d0e64e30d722297af7374db3f3970c7791350c261678d4']
]
const source=mkdtempSync(resolve(tmpdir(),'mr-bugsy-grading-'))
for(const [path,digest] of files){
 const res=await fetch('https://raw.githubusercontent.com/'+row.project+'/'+row.revision+'/'+path,{signal:AbortSignal.timeout(30000)})
 assert(res.ok)
 const content=await res.text()
 assert.equal(createHash('sha256').update(content).digest('hex'),digest)
 const target=resolve(source,path)
 mkdirSync(dirname(target),{recursive:true})
 writeFileSync(target,content,{flag:'wx'})
}
const receipts=[]
for(const [i,dir] of [process.env.BUGSY_PREVIOUS||'.migration-runs/release32/package',process.env.BUGSY_CURRENT||'.migration-runs/release36/package'].entries()){
 const client=new Client({name:'grading-reproduction',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
 const version=JSON.parse(readFileSync(resolve(dir,'package.json'))).version
 assert.equal(version,i?row.current.version:row.previous.version)
 try{
  await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve(dir,'mcp.js'),'--simple']}),{timeout:120000})
  const r=await client.callTool({name:'review_saas_product',arguments:{source_type:'folder',source,replay_examples:'functions'}},{timeout:180000})
  const replay=r.structuredContent?.founder?.sandboxReplay
  assert.equal(replay?.files,2)
  const measured=replay.rows.filter(x=>x.attempted&&['consistent','different'].includes(x.status))
  const added=measured.filter(x=>row.added.includes(x.id)).map(({id,symbol,status,site})=>({id,symbol,status,site}))
  console.log(version,replay.summary,added.length)
  assert.equal(added.length,i?18:0)
  assert(added.every(x=>x.status==='consistent'))
  receipts.push({version,summary:replay.summary,added})
 }finally{await client.close()}
}
writeFileSync('benchmarks/canvas37.json',JSON.stringify({project:row.project,revision:row.revision,files,receipts},null,2)+'\n')

