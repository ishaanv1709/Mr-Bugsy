import {gzipSync,gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const read=p=>JSON.parse(readFileSync(p))
const repair=process.argv.includes('--repair35')
const followup=repair||process.argv.includes('--followup')
const final=process.argv.includes('--holdout37')
const last=final||process.argv.includes('--holdout35')
assert(!(last&&followup))
const original=repair?JSON.parse(gunzipSync(readFileSync('benchmarks/holdout35-results.json.gz'))):followup?read('benchmarks/holdout33-results.json'):null
const pins=read(final?'benchmarks/holdout37-pins.json':last||repair?'benchmarks/holdout35-pins.json':'benchmarks/holdout33-pins.json')
const base=process.env.BUGSY_SAMPLES
assert(base)
const engines=[]
for(const [i,root] of [process.env.BUGSY_PREVIOUS||(last?'.migration-runs/release32/package':'.migration-runs/release30/final/package'),process.env.BUGSY_CURRENT||(final||repair?'.migration-runs/release36/package':last||followup?'.migration-runs/release34/package':'.migration-runs/release32/package')].entries()){
 const version=read(root+'/package.json').version
 assert.equal(version,'0.20.0-preview.'+(final?(i?12:10):repair?(i?12:9):last?10+i:followup&&i?11:9+i))
 const module=name=>import(pathToFileURL(resolve(root,'src',name+'.js')))
 const {projectExamples}=await module('project-examples')
 const {replayExamples}=await module('example-replay')
 engines.push(async files=>{
  const examples=projectExamples(files,true).candidates.filter(c=>!c.origin&&!c.catalogId&&!c.generated&&!c.unit&&!/(?:auth|password|crypto|token|cookie|secret|session|permission|security|attack|xss|inject|sanitize|accesscontrol|exploit|credential|encrypt|decrypt|signing|webhook|sso|jwt|csrf)/i.test(c.path+' '+c.symbol+' '+c.site))
  const ids=new Set(examples.map(c=>c.id))
  const {rows}=await replayExamples(files,{browser:false,onlyIds:ids})
  assert.equal(rows.length,ids.size)
  const cases=rows.map(({id,symbol,site,path,attempted,status,reason})=>{
   assert(ids.delete(id))
   assert(status==='unknown'||attempted&&['consistent','different'].includes(status))
   return {id,symbol,site,path,attempted,status,reason}
  })
  const done=cases.filter(x=>x.status!=='unknown')
  return {version,completed:done.length,different:done.filter(x=>x.status==='different').length,unknown:cases.length-done.length,cases}
 })
}
const receipts=[]
for(const [i,pin] of pins.entries()){
 const file=resolve(base,i+'.json')
 if(!existsSync(file))continue
 const {files,project,revision,eligible}=read(file)
 assert.equal(pin.project,project)
 assert.equal(pin.revision,revision)
 const digest=createHash('sha256').update(JSON.stringify(files)).digest('hex')
 const receipt=resolve(base,(final?'paired37-':repair?'replay36-':last?'paired35-':followup?'replay34-':'paired-')+i+'.json')
 if(!existsSync(receipt)){
  const results=[]
  if(followup){
   assert.equal(original[i].digest,digest)
   results[0]=original[i].current
  }
  for(const n of followup?[1]:i%2?[1,0]:[0,1])results[n]=await engines[n](structuredClone(files))
  const [previous,current]=results
  const measured=r=>new Map(r.cases.filter(c=>c.attempted&&c.status!=='unknown').map(c=>[c.id,c.status]))
  const a=measured(previous),b=measured(current)
  const dropped=[...a.keys()].filter(id=>!b.has(id)),added=[...b.keys()].filter(id=>!a.has(id))
  const changed=[...a.keys()].filter(id=>b.has(id)&&a.get(id)!==b.get(id))
  writeFileSync(receipt,JSON.stringify({project,revision,digest,sampled:files.length,eligible,previous,current,dropped,added,changed}),{flag:'wx'})
 }
 const row=read(receipt)
 assert.equal(row.digest,digest)
 assert.equal(row.revision,revision)
 receipts.push(row)
 console.log(project,row.previous.completed,row.current.completed,row.current.unknown,row.current.different,row.dropped.length,row.changed.length)
}
if(repair&&receipts.length===pins.length)writeFileSync('benchmarks/replay36-results.json.gz',gzipSync(JSON.stringify(receipts)))
else if(last&&receipts.length===pins.length)writeFileSync(final?'benchmarks/holdout37-results.json.gz':'benchmarks/holdout35-results.json.gz',gzipSync(JSON.stringify(receipts)))
else if(receipts.length===pins.length)writeFileSync(followup?'benchmarks/replay34-results.json':'benchmarks/holdout33-results.json',JSON.stringify(receipts)+'\n')
console.log(receipts.length,'of',pins.length)

