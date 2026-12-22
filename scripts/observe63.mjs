import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {gunzipSync,gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'
const output=resolve(process.env.BUGSY_OUTPUT)
mkdirSync(output,{recursive:true})
const dir=resolve(process.env.BUGSY_PACKAGE)
const client=new Client({name:'observe',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
const version=JSON.parse(readFileSync(join(dir,'package.json'))).version
assert.ok(['0.22.8','0.23.0'].includes(version))
const hash=b=>createHash('sha256').update(b).digest('hex')
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:['--max-old-space-size=3600',join(dir,'mcp.js'),'--simple']}),{timeout:120000})
 assert.equal(client.getServerVersion().version,version)
 for(const n of process.argv.slice(2)){
  const pins=JSON.parse(readFileSync('benchmarks/holdout'+n+'-pins.json','utf8').replace(/^\uFEFF/,''))
  for(const [i,p] of pins.entries()){
   const root=join(process.env.BUGSY_PARENT,'bugsy-unseen'+n)
   const meta=JSON.parse(readFileSync(join(root,i+'.json')))
   const file=join(root,i+'.jsonl.gz')
   assert.equal(meta.project,p.project)
   assert.equal(meta.revision,p.revision)
   assert.equal(hash(readFileSync(file)),meta.digest)
   for(const stripped of n==='63'?[false,true]:[false]){
    const key=n+'-'+i+(stripped?'-stripped':'')
    const dest=join(output,version+'-'+key+'.json')
    if(existsSync(dest)&&(!stripped||JSON.parse(readFileSync(dest)).tests===0))continue
    let source=file
    if(stripped){
     const lines=gunzipSync(readFileSync(file)).toString().trimEnd().split('\n').filter(line=>!/(?:\.(?:unit|check)\.|(?:^|[./_-])(?:__tests__|tests?|testing|specs?|cypress|e2e|fixtures?|mocks?|__mocks__|stories|playwright|jest|vitest|cy)(?:[./_-]|$))/i.test(JSON.parse(line).path))
     source=join(output,version+'-'+key+'.jsonl.gz')
     writeFileSync(source,gzipSync(lines.join('\n')+'\n'))
    }
    const reply=await client.callTool({name:'review_saas_product',arguments:{source_type:'folder',source,replay_examples:'whole'}},{timeout:1800000})
    assert(!reply.isError,reply.content[0].text.slice(0,200))
    const {revision,summary,rows,hypotheses:h,samples:s}=reply.structuredContent
    if(!stripped)assert.equal(summary.files,meta.eligible)
    assert.equal(summary.compared,rows.filter(r=>r.attempted&&r.status!=='unknown').length)
    const observations=s?.rows??[]
    const helpers=[...new Set(observations.map(r=>r.site+' '+r.symbol))]
    const data={...p,version,revision,files:summary.files,tests:summary.testFiles,authored:summary.compared,different:summary.different,unknown:summary.unknown,generated:h.completed,disagreements:h.disagrees,plural:h.rows.filter(x=>x.mode==='plural'&&x.status!=='unknown').length,observations:observations.length,helpers,limited:!!(s?.limited||h.limited),unavailable:s?.unknown??0,example:observations[0]??h.rows.find(x=>x.status!=='unknown')??null}
    writeFileSync(dest,JSON.stringify(data))
    console.log(key,p.project,data.authored,data.generated,data.observations)
   }
  }
 }
}finally{await client.close()}
