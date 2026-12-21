import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync} from 'node:fs'
import {resolve,dirname,sep} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const read=p=>JSON.parse(readFileSync(p))
const base=read('benchmarks/automatic-19-results.json').rows
const dir=mkdtempSync(resolve('.migration-runs/run-'))
const client=new Client({name:'runtime-cohort',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
const rows=[]
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve(process.argv[2]??'mcp.js'),'--simple'],env:{...process.env,OPENAI_API_KEY:'',ANTHROPIC_API_KEY:''}}))
 for(const [i,before] of base.entries()){
  const input=read('.migration-runs/automatic19/'+i+'.json')
  assert.equal(input.revision,before.revision)
  assert.equal(input.project,before.project)
  assert.equal(createHash('sha256').update(JSON.stringify(input.files)).digest('hex'),before.digest)
  const root=resolve(dir,String(i))
  for(const f of input.files){
   const path=resolve(root,f.path)
   assert(path.startsWith(root+sep)&&!/[\\:]/.test(f.path)&&!f.path.split('/').some(x=>['','.','..','.git'].includes(x.toLowerCase())))
   mkdirSync(dirname(path),{recursive:true})
   writeFileSync(path,f.content,{flag:'wx'})
  }
  const reply=await client.callTool({name:'review_saas_product',arguments:{source_type:'folder',source:root,replay_examples:'functions'}},undefined,{timeout:180000})
  const report=reply.structuredContent?.founder
  assert(report?.sandboxReplay,reply.content[0].text.slice(0,300))
  assert.equal(report.coverage.files,input.files.length)
  const {rows:cases,contracts,summary}=report.sandboxReplay
  const measured=cases.filter(c=>c.attempted&&['consistent','different'].includes(c.status))
  assert.equal(measured.length,summary.compared)
  assert.equal(new Set(measured.map(c=>c.id)).size,measured.length)
  const result={project:before.project,revision:before.revision,digest:before.digest,files:input.files.length,eligible:before.eligible,previous:before.after.replay.compared,fixedCandidates:report.coverage.matched,summary,contracts,differences:measured.filter(c=>c.status==='different'),observations:measured.map(({id,site,path,symbol,origin,status})=>({id,site,path,symbol,origin,status}))}
  rows.push(result)
  console.log(i,result.project,result.previous,measured.length,summary.different,summary.unknown)
  writeFileSync(resolve(dir,i+'.md'),reply.content[0].text)
 }
}finally{await client.close()}
const sum=fn=>rows.reduce((a,r)=>a+fn(r),0)
const totals={projects:rows.length,executed:sum(r=>Number(r.summary.compared>0)),previous:sum(r=>r.previous),compared:sum(r=>r.summary.compared),consistent:sum(r=>r.summary.consistent),different:sum(r=>r.summary.different),unknown:sum(r=>r.summary.unknown)}
console.log(dir,totals)
writeFileSync('benchmarks/runtime-cohort.json',JSON.stringify({scope:'Pinned and tuned. MCP over stdio. Source functions in QuickJS with synthetic inputs. Only calls returning comparable results counted. Static links, browser fields and models excluded.',totals,rows},null,2)+'\n')
assert.equal(totals.executed,14)
