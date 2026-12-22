import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync} from 'node:fs'
import {resolve,dirname,sep} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const read=p=>JSON.parse(readFileSync(p))
const blind=true, batch=process.argv.includes('--fresh')?'context23':'paired22'
const prior=read('benchmarks/unseen-execution.json').rows
const base=blind?read('benchmarks/'+batch+'-pins.json'):prior

const verify=process.argv.includes('--verify-settings')
const out=verify?'context23-settings':batch+'-context-'+(process.env.BUGSY_ENTRY?'before':'after')
const dir=mkdtempSync(resolve('.migration-runs/run-'))
const rows=[]
let client
async function connect(){
 client=new Client({name:'runtime-cohort',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
 await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve(process.env.BUGSY_ENTRY||'mcp.js'),'--simple'],env:{...process.env,OPENAI_API_KEY:'',ANTHROPIC_API_KEY:''}}),{timeout:180000})
}
try{
 for(const [i,before] of base.entries()){
  if(verify&&i!==2)continue
  const input=read('.migration-runs/'+(blind?batch+'/':'recheck21/')+i+'.json')
  assert.equal(input.revision,before.revision)
  assert.equal(input.project,before.project)
  const digest=createHash('sha256').update(JSON.stringify(input.files)).digest('hex');if(!blind)assert.equal(createHash('sha256').update(JSON.stringify(input.files.slice(0,input.primary))).digest('hex'),before.digest)
  const root=resolve(dir,String(i))
  for(const f of input.files){
   const path=resolve(root,f.path)
   assert(path.startsWith(root+sep)&&!/[\\:]/.test(f.path)&&!f.path.split('/').some(x=>['','.','..','.git'].includes(x.toLowerCase())))
   mkdirSync(dirname(path),{recursive:true})
   writeFileSync(path,f.content,{flag:'wx'})
  }
  await connect()
  const reply=await client.callTool({name:'review_saas_product',arguments:{source_type:'folder',source:root,replay_examples:'functions'}},{timeout:300000})
  await client.close()
  const report=reply.structuredContent?.founder
  assert(report?.sandboxReplay,reply.content[0].text.slice(0,300))
  if(verify){
   const rows=report.sandboxReplay.rows
   const matches=rows.filter(r=>r.site?.includes('components/budget/util.test.ts:')&&[43,65,137,138,140].includes(+r.site.split(':').at(-1)))
   console.log('Shared settings replay',matches.map(r=>[r.site,r.status,r.setup]))
   assert.equal(matches.length,5)
   assert(matches.every(r=>r.setup?.includes('setNumberFormat')&&r.status==='consistent'))
   assert(reply.content[0].text.includes('What the examples showed'))
  }
  const excluded=[]
  assert.equal(report.sandboxReplay.files,input.files.length)
  const {rows:cases,contracts,summary,fixed}=report.sandboxReplay
  const measured=cases.filter(c=>c.attempted&&['consistent','different'].includes(c.status))
  assert.equal(measured.length,summary.compared)
  assert.equal(new Set(measured.map(c=>c.id)).size,measured.length)
  const resolved=blind?[]:before.unknown.map(c=>c.id).filter(id=>measured.some(x=>x.id===id));const result={resolved,unrecovered:blind?[]:before.unknown.filter(c=>!resolved.includes(c.id)).map(c=>c.id),unknown:cases.filter(c=>c.status==='unknown').map(({id,reason,path,symbol,site,isolatedDifference})=>({id,reason,path,symbol,site,isolatedDifference})),fixed,project:before.project,revision:before.revision,digest,excluded,files:report.sandboxReplay.files,eligible:input.eligible,previous:before.summary?.compared??null,fixedCandidates:report.coverage.matched,summary,contracts,differences:measured.filter(c=>c.status==='different'),observations:measured.map(({id,site,path,symbol,origin,status,setup,contextWarning})=>({id,site,path,symbol,origin,status,setup,contextWarning}))}
  rows.push(result)
  writeFileSync(resolve(dir,i+".json"),JSON.stringify(result))
  console.log(i,dir,result.project,result.previous,measured.length,summary.different,summary.unknown,fixed.executed)
  writeFileSync(resolve(dir,i+'.md'),reply.content[0].text)
 }
}finally{await client?.close()}
const sum=fn=>rows.reduce((a,r)=>a+fn(r),0)
const totals={fixed:sum(r=>r.fixed.executed),recovered:sum(r=>r.resolved.length),projects:rows.length,executed:sum(r=>Number(r.summary.compared>0)),previous:sum(r=>r.previous),compared:sum(r=>r.summary.compared),consistent:sum(r=>r.summary.consistent),different:sum(r=>r.summary.different),unknown:sum(r=>r.summary.unknown)}
console.log(dir,totals)
writeFileSync('benchmarks/'+out+'.json',JSON.stringify({scope:(blind?'Unseen test-enriched sample. ':'Previous cohort. ')+' MCP over stdio. Source functions in QuickJS with synthetic inputs. Only calls returning comparable results counted. Static links, browser fields and models excluded.',totals,rows},null,2)+'\n')
assert.equal(totals.projects,verify?1:base.length)
