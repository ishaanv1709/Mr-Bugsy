import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
const [root,group]=[process.env.BUGSY_FULL,process.env.BUGSY_UNSEEN]
assert(['42','43','45'].includes(group))
const blind=group==='45',baseline=process.argv.includes('--published')
const pins=JSON.parse(readFileSync('benchmarks/holdout'+group+'-pins.json','utf8').replace(/^\uFEFF/,''))
const reference=JSON.parse(gunzipSync(readFileSync('benchmarks/holdouts44.json.gz')))
const args=process.argv.slice(2).filter(x=>x!=='--published')
for(const i of (args.length?args.map(Number):Array.from({length:10},(_,i)=>i))){
 const saved=resolve(root,'original-'+i+'.json')
 const meta=JSON.parse(readFileSync(resolve(root,i+'.json')))
 assert.equal(meta.project,pins[i].project)
 assert.equal(meta.revision,pins[i].revision)
 const old=blind?(baseline?{meta}:JSON.parse(readFileSync(saved))):reference[(group==='42'?0:10)+i]
 const source=resolve(root,i+'.jsonl.gz')
 assert.equal(createHash('sha256').update(readFileSync(source)).digest('hex'),old.meta.digest)
 const client=new Client({name:'behavior-comparison',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
 try{
  await client.connect(new StdioClientTransport({command:process.execPath,args:['--max-old-space-size=2750',resolve(process.env.BUGSY_PACKAGE||'.','mcp.js'),'--simple']}),{timeout:120000})
  const result=await client.callTool({name:'review_saas_product',arguments:{source_type:'folder',source,replay_examples:'whole'}},{timeout:1800000})
  assert(!result.isError,result.content[0].text.slice(0,160))
  const {summary,outcomes,hypotheses:h}=result.structuredContent
  assert.equal(summary.files,old.meta.eligible)
  if(baseline){
   assert(blind)
   assert.equal(client.getServerVersion().version,'0.21.1')
   writeFileSync(saved,JSON.stringify({meta,rows:outcomes}),{flag:'wx'})
   console.log(meta.project,summary.compared,'baseline')
   continue
  }
  const current=new Map(outcomes.map(c=>[c.id,c.status]))
  assert.equal(current.size,outcomes.length)
  const previous=new Map(old.rows.map(r=>[r.id,r.status]))
  const recovered=result.structuredContent.rows.filter(r=>previous.get(r.id)==='unknown'&&r.status!=='unknown')
  for(const row of old.rows){
   assert(current.has(row.id),'Missing ID '+row.id)
   if(process.env.BUGSY_RECHECK&&row.status==='unknown')continue
   assert.equal(current.get(row.id),row.status,meta.project+' '+row.id)
  }
  const existing=new Set(old.rows.map(r=>r.id))
  const additions=result.structuredContent.rows.filter(r=>!existing.has(r.id))
  if(!process.env.BUGSY_FOLLOWUP)assert.equal(additions.length,0)
  if(additions.length)console.log('Additional authored assertions',additions.map(r=>[r.site,r.status]))

  assert.equal(h.completed,h.agrees+h.disagrees)
  assert.equal(h.rows.length,h.completed+h.unknown)
  console.log(old.meta.project,summary.compared,'authored',h.completed,'generated',h.disagrees,'conflicts',h.unknown,'unknown',h.limited?'limited':'')
  if(process.env.BUGSY_RECHECK){
   const first=JSON.parse(gunzipSync(readFileSync('benchmarks/behavior46.json.gz'))).find(p=>p.project===meta.project)
   for(const addition of first.additions)assert.equal(current.get(addition.id),addition.status)
   assert.deepEqual(h.outcomes,first.hypotheses.outcomes,'Generated results changed for '+meta.project)
   console.log('Recovered',recovered.length)
  }
  writeFileSync(resolve(root,(process.env.BUGSY_RECHECK?'recheck-':process.env.BUGSY_FOLLOWUP?'followup-':'behavior-')+i+'.json'),JSON.stringify({project:old.meta.project,revision:old.meta.revision,sourceDigest:meta.digest,additions,recovered,summary,hypotheses:h}))
 }finally{await client.close()}
}
