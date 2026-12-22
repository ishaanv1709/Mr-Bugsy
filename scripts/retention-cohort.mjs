import {readFileSync,writeFileSync,existsSync,mkdirSync,mkdtempSync} from 'node:fs'
import {resolve,dirname,sep} from 'node:path'
import {createHash} from 'node:crypto'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import assert from 'node:assert/strict'
const read=p=>JSON.parse(readFileSync(p))
const dir=mkdtempSync(resolve('.migration-runs/retention-'))
const rows=[]
const settings=process.argv.includes('--settings')
const cohorts=read('benchmarks/fresh21-execution.json').rows.map((_,i)=>['fresh21',i,'cCj2ut','fresh21-execution']).filter(([,i])=>!settings||i===3)
const client=new Client({name:'retention-cohort',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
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
  const observations=[],unknown=[]
  const ids=new Set()
  for(const item of review.rows){
   const {id,site,path,symbol,origin,status,reason}=item
   assert(!ids.has(id))
   ids.add(id)
   if(status==='unknown')unknown.push({id,site,path,symbol,origin,reason})
   else{
    assert(item.attempted&&['consistent','different'].includes(status))
    observations.push({id,site,path,symbol,origin,status,withoutFlags:item.withoutFlags,testFlags:item.testFlags})
   }
  }
  assert.equal(review.summary.compared,observations.length)
  assert.equal(review.summary.unknown,unknown.length)
  const controls=review.fixed.items.filter(x=>['consistent','different'].includes(x.status))
  assert(controls.every(x=>x.observations.length===x.required&&x.observations.every(r=>r.attempted&&r.status!=='unknown')))
  const row={project:data.project,revision:data.revision,digest,files:data.files.length,summary:review.summary,controls,observations,unknown}
  rows.push(row)
  writeFileSync(resolve(dir,i+'.md'),reply.content[0].text)
  writeFileSync(resolve(dir,'results.json'),JSON.stringify(rows,null,2))
  console.log(dir,row.project,prior.summary.compared,row.summary.compared,row.summary.unknown,controls.length)
 }
}finally{await client.close()}
assert.equal(rows.length,cohorts.length)
writeFileSync(process.argv.includes('--preview7')?'benchmarks/retention28.json':settings?'benchmarks/retention-settings.json':'benchmarks/retention27.json',JSON.stringify(rows,null,2)+'\n')
