import assert from 'node:assert/strict'
import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve,dirname,sep} from 'node:path'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
const read=p=>JSON.parse(readFileSync(p))
const validation=process.argv.includes('--validation')
const batch=validation?'validation31':'final28'
const pins=read('benchmarks/'+batch+'-pins.json')
const entries=[process.env.BASELINE_ENTRY||'.migration-runs/baseline22/mcp.js',process.env.CANDIDATE_ENTRY||'.migration-runs/release27/check/package/mcp.js'].map(p=>resolve(p))
const dir=resolve('.migration-runs/'+batch)
assert(entries[0]!==entries[1]&&entries.every(p=>existsSync(p)))
if(validation){
 assert(!process.argv.includes('--followup'))
 for(const [i,version] of ['0.20.0-preview.8','0.20.0-preview.9'].entries())assert.equal(read(resolve(dirname(entries[i]),'package.json')).version,version)
}
const clients=[]
const followup=process.argv.includes('--followup')
const rows=[]
async function call(n,root,data){
 if(!clients[n]){
  const client=new Client({name:'paired-product-review',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
  await client.connect(new StdioClientTransport({command:process.execPath,args:[entries[n],'--simple'],env:{...process.env,OPENAI_API_KEY:'',ANTHROPIC_API_KEY:''}}),{timeout:180000})
  clients[n]=client
 }
 const reply=await clients[n].callTool({name:'review_saas_product',arguments:{source_type:'folder',source:root,replay_examples:'functions'}},{timeout:480000})
 const review=reply.structuredContent?.founder?.sandboxReplay
 assert(review,reply.content[0].text.slice(0,200))
 const {summary,files,fixed}=review
 assert.equal(files,data.files.length)
 const cases=review.rows.map(({id,path,symbol,site,origin,status,attempted,reason,scenario,contextWarning})=>({id,path,symbol,site,origin,status,attempted,reason,scenario,contextWarning}))
 assert.equal(new Set(cases.map(c=>c.id)).size,cases.length)
 assert.equal(cases.filter(c=>c.attempted&&['consistent','different'].includes(c.status)).length,summary.compared)
 assert.equal(cases.filter(c=>c.status==='unknown').length,summary.unknown)
 const controls=fixed.items.filter(c=>['consistent','different'].includes(c.status))
 assert(controls.every(c=>c.compared===c.required&&c.observations.every(o=>o.attempted&&o.status!=='unknown')))
 return {summary,cases,controls:controls.map(x=>x.id)}
}
try{
 for(const [i,pin] of pins.entries()){
  const input=resolve(dir,i+'.json')
  if(!existsSync(input))continue
  const data=read(input)
  assert.equal(data.revision,pin.revision)
  assert.equal(data.project,pin.project)
  const root=resolve(dir,'src-'+i)
  const digest=createHash('sha256').update(JSON.stringify(data.files)).digest('hex')
  const cache=resolve(dir,(followup?'followup-':'receipt-')+i+'.json')
  if(existsSync(cache)){
   const row=read(cache)
   assert.equal(row.digest,digest)
   assert.equal(row.revision,pin.revision)
   rows.push(row)
   continue
  }
  for(const f of data.files){
   const path=resolve(root,f.path)
   assert(path.startsWith(root+sep)&&!/[\\:]/.test(f.path)&&!f.path.split('/').some(x=>['','.','..','.git'].includes(x.toLowerCase())))
   if(!existsSync(path)){mkdirSync(dirname(path),{recursive:true});writeFileSync(path,f.content,{flag:'wx'})}
   assert.equal(readFileSync(path,'utf8'),f.content)
  }
  const results=[]
  if(followup){
   assert(process.env.CANDIDATE_ENTRY)
   const original=read(resolve(dir,'receipt-'+i+'.json'))
   assert.equal(original.digest,digest)
   results[0]=original.after
  }
  for(const n of (followup?[1]:i%2?[1,0]:[0,1])){
   results[n]=await call(n,root,data)
   console.log(pin.project,n?'candidate':'baseline',results[n].summary.compared,results[n].summary.unknown)
  }
  const [before,after]=results
  const row={...pin,digest,files:data.files.length,eligible:data.eligible,before,after}
  writeFileSync(cache,JSON.stringify(row))
  rows.push(row)
 }
}finally{for(const client of clients)await client?.close()}
if(rows.length===pins.length)writeFileSync(followup?'benchmarks/final28-followup.json':'benchmarks/'+batch+'-results.json',JSON.stringify(rows,null,2)+'\n')
console.log(rows.length,'of',pins.length,'verified')
