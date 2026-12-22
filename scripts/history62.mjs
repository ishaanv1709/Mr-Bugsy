import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtemp,readFile,writeFile,unlink,rmdir} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import {gzipSync} from 'node:zlib'
import {Client} from '@modelcontextprotocol/client'
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio'

const pins=JSON.parse(await readFile(new URL('../benchmarks/history62-pins.json',import.meta.url),'utf8'))
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const test=path=>/\.(test|spec)\.[jt]sx?$/.test(path)
const dir=await mkdtemp(join(tmpdir(),'bugsy-history-'))
const source=join(dir,'files.jsonl.gz')
const client=new Client({name:'history-replay',version:'1.0.0'},{versionNegotiation:{mode:'auto'}})
const server=resolve(process.env.BUGSY_PACKAGE||'.','mcp.js')
async function get(c,key,path){
 assert.match(c[key],/^[0-9a-f]{40}$/)
 assert.match(c.project,/^[\w.-]+\/[\w.-]+$/)
 assert(path.split('/').every(part=>/^[\w.-]+$/.test(part)&&part!=='.'&&part!=='..'))
 if(process.env.BUGSY_FIXTURE_CACHE)return readFile(join(process.env.BUGSY_FIXTURE_CACHE,c[key],path))
 const url='https://raw.githubusercontent.com/'+c.project+'/'+c[key]+'/'+path
 const res=await fetch(url,{signal:AbortSignal.timeout(30000)})
 assert.equal(res.status,200,url)
 return Buffer.from(await res.arrayBuffer())
}
async function review(files){
 await writeFile(source,gzipSync(files.map(f=>JSON.stringify(f)).join('\n')))
 const r=await client.callTool({name:'review_saas_product',arguments:{source_type:'folder',source,replay_examples:'whole'}},{timeout:120000})
 assert(!r.isError,r.content[0].text.slice(0,200))
 const {rows,summary,revision}=r.structuredContent
 assert.equal(summary.files,files.length)
 assert.equal(summary.skippedSources,0)
 assert.equal(new Set(rows.map(r=>r.id)).size,rows.length)
 return {rows,revision}
}
async function compare(c){
 const files=[],before=[],original=[],hashes={}
 for(const path of c.files){
  const b=await get(c,'fix',path)
  const previous=await get(c,'base',path)
  const a=test(path)?b:previous
  original.push({path,content:previous.toString()})
  hashes[path]=[sha(previous),sha(b)]
  assert.deepEqual(hashes[path],c.hashes[path],path)
  before.push({path,content:a.toString()})
  files.push({path,content:b.toString()})
 }
 assert(files.some((f,i)=>!test(f.path)&&f.content!==before[i].content))
 const historical=await review(original),left=await review(before),right=await review(files)
 const old=new Map(historical.rows.map(r=>[r.id,r]))
 const a=new Map(left.rows.map(r=>[r.id,r])),b=new Map(right.rows.map(r=>[r.id,r]))
 const rows=[]
 for(const id of new Set([...a.keys(),...b.keys()])){
  const x=a.get(id),y=b.get(id),r=y??x
  const pair=x&&y&&x.attempted&&y.attempted&&x.path===y.path&&x.symbol===y.symbol&&x.site===y.site&&x.status!=='unknown'&&y.status!=='unknown'
  const state=!pair?'unverified':x.status===y.status?x.status:y.status==='consistent'?'recovered':'regressed'
  const previous=old.get(id)
  const originalStatus=previous?.symbol===r.symbol&&previous.path===r.path?previous.status:'not linked'
  rows.push({id,originalStatus,site:r.site,symbol:r.symbol,path:r.path,before:x?.status??'absent',after:y?.status??'absent',state,...(state==='unverified'?{reason:x?.reason??y?.reason??'No shared completed example'}:{}),...(x?.comparison?{comparison:x.comparison}:{})})
 }
 const counts=Object.fromEntries(['recovered','regressed','consistent','different','unverified'].map(k=>[k,rows.filter(r=>r.state===k).length]))
 const result={note:c.note,original:historical.revision,project:c.project,title:c.title,fix:c.fix,base:c.base,hashes,left:left.revision,right:right.revision,counts,rows}
 console.log(c.title,JSON.stringify(counts))
 return result
}
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[server,'--simple']}))
 const version=client.getServerVersion().version
 assert.equal(version,'0.22.8','Use Mr Bugsy v0.22.8 for this historical benchmark')
 const cases=[]
 for(const c of pins)cases.push(await compare(c))
 const data={version,cases}
 if(process.argv.includes('--capture'))await writeFile('public-demo/history62.json',JSON.stringify(data,null,2)+'\n')
 else assert.deepEqual(data,JSON.parse(await readFile('public-demo/history62.json','utf8')))
 console.log('Mr Bugsy '+version+' reproduced '+cases.filter(c=>c.counts.recovered>0).length+' of '+cases.length+' selected changes.')
}finally{
 await client.close()
 await unlink(source).catch(()=>{})
 await rmdir(dir)
}
