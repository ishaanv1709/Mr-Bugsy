import {readFileSync,writeFileSync,existsSync,mkdirSync,mkdtempSync} from 'node:fs'
import {resolve,dirname,sep} from 'node:path'
import {createHash} from 'node:crypto'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import assert from 'node:assert/strict'
const read=p=>JSON.parse(readFileSync(p))
const dir=mkdtempSync(resolve('.migration-runs/attempts-'))
const rows=[]
const cohorts=[['check25',0,'lXgqog','check25-browser-text'],['recheck21',6,'MxZv2k','recheck21-execution'],['scenario24',0,'yy8ClM','scenario24-runtime25'],['fresh21',3,'cCj2ut','fresh21-execution'],['recheck21',0,'MxZv2k','recheck21-execution'],['recheck21',3,'MxZv2k','recheck21-execution']]
const client=new Client({name:'retry-cohort',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve(process.env.BUGSY_ENTRY||'mcp.js'),'--simple']}),{timeout:180000})
 for(const [batch,i,run,file] of cohorts){
  const data=read('.migration-runs/'+batch+'/'+i+'.json')
  const prior=read('benchmarks/'+file+'.json').rows[i]
  const digest=createHash('sha256').update(JSON.stringify(data.files)).digest('hex')
  assert.equal(digest,prior.digest)
  assert.equal(data.revision,prior.revision)
  let root=resolve('.migration-runs/run-'+run,String(i))
  const cached=existsSync(root)
  if(!cached)root=resolve(dir,String(rows.length))
  for(const f of data.files){
   const path=resolve(root,f.path)
   assert(path.startsWith(root+sep)&&!/[\\:]/.test(f.path)&&!f.path.split('/').some(x=>['','.','..','.git'].includes(x.toLowerCase())))
   if(!cached){mkdirSync(dirname(path),{recursive:true});writeFileSync(path,f.content,{flag:'wx'})}
   assert.equal(readFileSync(path,'utf8'),f.content)
  }
  const reply=await client.callTool({name:'review_saas_product',arguments:{source_type:'folder',source:root,replay_examples:'functions'}},{timeout:360000})
  const review=reply.structuredContent?.founder?.sandboxReplay
  assert(review,reply.content[0].text.slice(0,150))
  assert.equal(review.files,data.files.length)
  const retry=review.fixed.items.find(x=>x.id==='integration-timeouts')
  const completed=review.fixed.items.filter(x=>['consistent','different'].includes(x.status)).map(x=>x.id)
  assert.equal(retry.required,3)
  if(completed.includes(retry.id)){
   assert.equal(retry.observations.length,3)
   assert(retry.observations.every(o=>o.attempted&&o.retryTrace&&o.retryTrace.attempts===o.observed.attempts))
   assert(reply.content[0].text.includes('What happens when an operation fails?'))
  }
  const row={project:data.project,revision:data.revision,digest,files:data.files.length,priorControls:prior.fixed.executed,completed,retry}
  rows.push(row)
  writeFileSync(resolve(dir,rows.length+'.md'),reply.content[0].text)
  writeFileSync(resolve(dir,'results.json'),JSON.stringify(rows,null,2))
  console.log(dir,row.project,row.priorControls,completed,retry.status,retry.observations.map(x=>x.observed?.attempts??'?'))
 }
}finally{await client.close()}
assert.equal(rows.length,cohorts.length)
if(!process.env.BUGSY_ENTRY)writeFileSync('benchmarks/async-retry.json',JSON.stringify(rows,null,2)+'\n')
