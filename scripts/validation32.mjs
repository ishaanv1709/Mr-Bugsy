import {mkdtempSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,dirname,sep} from 'node:path'
import {createHash} from 'node:crypto'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import assert from 'node:assert/strict'
const read=p=>JSON.parse(readFileSync(p))
const baseline=read('benchmarks/validation31-results.json')
const pkg=resolve(process.env.BUGSY_PACKAGE||'.migration-runs/release32/package')
const cache=mkdtempSync(resolve(tmpdir(),'bugsy-functional-'))
console.log(cache)
const results=[]
const client=new Client({name:'functional-review',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[pkg+'/mcp.js','--simple']}),{timeout:120000})
 for(const i of [2,1,0]){
  const {files,project,revision}=read('.migration-runs/validation31/'+i+'.json')
  const prior=baseline[i]
  assert.equal(hash(files),prior.digest)
  assert.equal(revision,prior.revision)
  const source=resolve(cache,String(i))
  function materialize(items){
   for(const f of items){
    const path=resolve(source,f.path)
    assert(path.startsWith(source+sep)&&!/[\\:]/.test(f.path)&&!f.path.split('/').some(x=>['','.','..','.git'].includes(x.toLowerCase())))
    mkdirSync(dirname(path),{recursive:true})
    writeFileSync(path,f.content,{flag:'wx'})
   }
  }
  async function run(mode,added){
   const reply=await client.callTool({name:'review_saas_product',arguments:{source_type:'folder',source,replay_examples:'functions'}},{timeout:360000})
   const review=reply.structuredContent?.founder?.sandboxReplay
   assert(review,reply.content[0].text.slice(0,120))
   if(!added.length)assert.equal(review.files,files.length)
   const complete=r=>r.attempted&&['consistent','different'].includes(r.status)
   const current=new Map(review.rows.filter(complete).map(r=>[r.id,r]))
   assert.equal(current.size,review.summary.compared)
   const recovered=prior.after.cases.filter(r=>r.status==='unknown'&&current.has(r.id)).map(x=>current.get(x.id))
   const lost=prior.after.cases.filter(r=>complete(r)&&!current.has(r.id))
   const receipt={project,revision,mode,base:prior.digest,extra:hash(added),added:added.length,selected:review.files,summary:review.summary,recovered,lost,cases:review.rows.map(({id,site,symbol,status,attempted,reason})=>({id,site,symbol,status,attempted,reason}))}
   results.push(receipt)
   console.log(project,mode,review.files,review.summary.compared,review.summary.unknown,recovered.length,lost.length,review.rows.filter(r=>r.symbol==='getSmallestUnit').length)
   writeFileSync('benchmarks/validation32-results.json',JSON.stringify(results,null,2)+'\n')
  }
  materialize(files)
  await run('same',[])
  if(i===2){
   const paths=new Set(files.map(f=>f.path))
   const extra=read('.migration-runs/lib32/input.json').filter(f=>!paths.has(f.path))
   materialize(extra)
   await run('workspace',extra)
  }
 }
}finally{await client.close()}
