import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {gzipSync,gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
const root=process.env.BUGSY_FULL
const unseen=['42','43','47','49','51','53','55','57','59','61','63'].includes(process.env.BUGSY_UNSEEN)
const baseline=unseen?null:JSON.parse(gunzipSync(readFileSync('benchmarks/release40.json.gz')))
const pins=JSON.parse(readFileSync(unseen?'benchmarks/holdout'+process.env.BUGSY_UNSEEN+'-pins.json':'benchmarks/holdout37-pins.json','utf8').replace(/^\uFEFF/,''))
for(const i of (process.argv.length>2?process.argv.slice(2).map(Number):pins.map((_,i)=>i))){
 const source=resolve(root,i+'.jsonl.gz'),dest=resolve(root,(process.env.BUGSY_RUN||'release')+'-'+i+'.gz')
 if(!existsSync(source))throw Error('Missing pinned index '+source)
 if(existsSync(dest))throw Error('Result already exists. Choose an empty output directory or specify remaining project numbers.')
 const meta=JSON.parse(readFileSync(resolve(root,i+'.json')))
 assert.equal(meta.project,pins[i].project)
 assert.equal(meta.revision,pins[i].revision)
 if(!unseen)assert.equal(meta.project,baseline[i].project)
 assert.equal(createHash('sha256').update(readFileSync(source)).digest('hex'),meta.digest)
 const client=new Client({name:'whole-index',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
 try{
  await client.connect(new StdioClientTransport({command:process.execPath,args:['--max-old-space-size=2750',resolve(process.env.BUGSY_PACKAGE||'.','mcp.js'),'--simple']}),{timeout:120000})
  const version=client.getServerVersion().version
  assert.equal(version,process.env.BUGSY_VERSION||'0.22.1')
  console.log('Start',i,meta.project,meta.eligible)
  const reply=await client.callTool({name:'review_saas_product',arguments:{source_type:'folder',source,replay_examples:'whole',...(unseen?{}:{functional_baseline:baseline[i].outcomes})}},{timeout:1800000})
  assert(!reply.isError,reply.content[0].text.slice(0,220))
  const {summary,rows,revision,delta,hypotheses,disabled}=reply.structuredContent
  assert(summary.whole)
  assert.equal(summary.files,meta.eligible)
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length)
  assert.equal(summary.compared,rows.filter(r=>r.attempted&&r.status!=='unknown').length)
  console.log('Finished',i,summary,delta?.lost.length??0,'lost',delta?.regressed.length??0,'regressed')
  writeFileSync(dest,gzipSync(JSON.stringify({version,meta,summary,revision,disabled,...(process.env.BUGSY_PRODUCT==='1'?{generated:hypotheses.rows.filter(r=>['order','product'].includes(r.mode))}:{}),rows:rows.map(({id,site,symbol,status,attempted,reason,testMocks,environment})=>({id,site,symbol,status,attempted,reason,testMocks,...(environment?.includes('Localized descriptor')?{environment}:{})}))})))
 }finally{await client.close()}
}