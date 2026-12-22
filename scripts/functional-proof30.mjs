import {readFileSync,writeFileSync} from 'node:fs'
import {resolve,sep} from 'node:path'
import {createHash} from 'node:crypto'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const read=p=>JSON.parse(readFileSync(p))
const pkg=resolve(process.env.BUGSY_PACKAGE||'.migration-runs/release30/final/package')
const {replayExamples}=await import(pathToFileURL(resolve(pkg,'src/example-replay.js')))
const report={version:read(pkg+'/package.json').version,node:process.version,icu:process.versions.icu,projects:[]}
const client=new Client({name:'product-evidence',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[pkg+'/mcp.js','--simple']}),{timeout:120000})
 for(const [batch,i,root] of [['fresh21',0,'run-cCj2ut/0'],['fresh21',8,'run-cCj2ut/8'],['final28',5,'final28/src-5']]){
  const {project,revision,files}=read('.migration-runs/'+batch+'/'+i+'.json')
  const source=resolve('.migration-runs/'+root)
  const prior=read('benchmarks/'+(batch==='fresh21'?'retention28':'final28-followup')+'.json')[i]
  const digest=createHash('sha256').update(JSON.stringify(files)).digest('hex')
  assert.equal(digest,prior.digest)
  assert.equal(revision,prior.revision)
  for(const f of files){
   const path=resolve(source,f.path)
   assert(path.startsWith(source+sep))
   assert.equal(readFileSync(path,'utf8'),f.content)
  }
  const r=await client.callTool({name:'review_saas_product',arguments:{source_type:'folder',source,replay_examples:'functions'}},{timeout:240000})
  const review=r.structuredContent?.founder?.sandboxReplay
  assert.equal(review?.files,files.length)
  const before=prior.after??prior
  const done=x=>x.attempted&&['different','consistent'].includes(x.status)
  const rows=review.rows.filter(done)
  assert.equal(rows.length,review.summary.compared)
  const previous=before.observations??before.cases.filter(done)
  const ids=new Set(rows.map(x=>x.id))
  const gained=rows.filter(x=>!previous.some(y=>y.id===x.id))
  const lost=previous.filter(x=>!ids.has(x.id))
  const focus=rows.filter(x=>x.status==='different'||/json.test.ts:(30|55)$|string.test.ts:(18|77)$|WidgetPropsUtils.test.tsx:52$/.test(x.site))
  const compact=({site,symbol,id,status,absentIntl,environment,formatterComparison})=>({site,symbol,id,status,absentIntl,environment,formatterComparison})
  report.projects.push({project,revision,digest,before:before.summary,after:review.summary,gained:gained.map(compact),lost:lost.map(compact),focus:focus.map(compact)})
  console.log(project,before.summary.compared,review.summary.compared,review.summary.different)
  if(i===0)assert.equal(focus.filter(x=>x.symbol==='parseJsonPrioritised'&&x.status==='consistent').length,2)
  if(i===5)assert.equal(focus.filter(x=>x.symbol==='getFirstCharacter'&&x.status==='consistent').length,2)
  if(i!==8)continue
  assert(focus.some(x=>x.symbol==='getDraggingSpacesFromBlocks'&&x.status==='consistent'))
  const issue=focus.find(x=>x.symbol==='getGroupSeparator'&&x.status==='different')
  assert(issue)
  assert.match(r.content[0].text,/Where a mock hides a different result/)
  assert.match(r.content[0].text,/1,234,560\.981/)
  assert(review.rows.find(x=>x.site.endsWith('utilities.test.ts:38')&&x.symbol==='formatCurrencyNumber')?.formatterComparison?.masked)
  assert(issue.formatterComparison?.masked)
  assert.equal(review.rows.filter(x=>x.site.split(':')[0]===issue.site.split(':')[0]&&done(x)).length,10)
  const subject=files.find(f=>f.path===issue.path)
  const test=files.find(f=>f.path===issue.site.split(':')[0])
  assert.equal(subject.content.split('const numberWithDecimalSeparator = 1000.1;').length,2)
  const changed={...subject,content:subject.content.replace('const numberWithDecimalSeparator = 1000.1;','const numberWithDecimalSeparator = 10000.1;')}
  const probe=n=>new Intl.NumberFormat('it').formatToParts(n)
  const beforeParts=probe(1000.1),afterParts=probe(10000.1)
  assert(!beforeParts.some(p=>p.type==='group'))
  assert.equal(afterParts.find(p=>p.type==='group').value,'.')
  const trials=[]
  for(const src of [subject,changed,subject]){
   const t=await replayExamples([src,test],{browser:false})
   assert.equal(t.summary.compared,10)
   assert.equal(t.summary.unknown,0)
   assert.equal(t.rows.filter(x=>x.formatterComparison?.status==='consistent').length,8)
   const group=t.rows.filter(x=>x.symbol==='getGroupSeparator')
   assert.equal(group.length,2)
   assert(group.every(done))
   trials.push({summary:t.summary,cases:t.rows.map(compact)})
  }
  assert.deepEqual(trials.map(t=>t.summary.consistent),[8,9,8])
  const outcomes=trials.map(t=>t.cases.find(x=>x.id===issue.id)?.status)
  assert.deepEqual(outcomes,['different','consistent','different'])
  for(const c of trials[0].cases.filter(x=>x.status==='consistent'))assert(trials[1].cases.some(x=>x.id===c.id&&x.status==='consistent'))
  report.repair={project,revision,source:issue.path,site:issue.site,scope:'In-memory proposal only. Original, proposed, original. No upstream writes.',beforeParts,afterParts,outcomes,trials}
 }
}finally{await client.close()}
writeFileSync('benchmarks/functional-proof30.json',JSON.stringify(report,null,2)+'\n')
