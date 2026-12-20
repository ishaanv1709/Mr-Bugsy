import {readFileSync,writeFileSync,mkdtempSync,lstatSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'

const digest=x=>createHash('sha256').update(x).digest('hex')
export function runLocal(files, demo=false){
  if(Number(process.versions.node.split('.')[0])<24) throw Error('Reconcile requires Node 24+')
  if(!demo && (files.length<3||files.length>4||files.some((file,i)=>!(i===2?/^[\w-]+\.json$/:/^[\w-]+\.mjs$/).test(file))))
    throw Error('Use adjacent current.mjs approved.mjs seeds.json [normalize.mjs]')
  const read=p=>{
    const stat=lstatSync(p)
    if(!stat.isFile()||stat.size>65536)throw Error('Use small regular fixtures, up to 64 KiB each')
    return readFileSync(p,'utf8')
  }
  const [source,approved,data,normalize]=demo?
    ['current.mjs','approved.mjs','seeds.json','normalize.mjs'].map(p=>read(new URL('../examples/reconcile/'+p,import.meta.url))):files.map(read)
  const {candidate,report,tests}=execute({source,approved,data,normalize})
  const directory=mkdtempSync('bugsy-review-')
  const hashes={current:digest(source),approved:digest(approved),seeds:digest(data),candidate:digest(candidate),tests:digest(tests),...(normalize?{normalize:digest(normalize)}:{})}
  writeFileSync(join(directory,'candidate.mjs'),candidate)
  writeFileSync(join(directory,'regression.mjs'),tests)
  writeFileSync(join(directory,'report.json'),JSON.stringify({...report,hashes},null,2))
  const {examples,...summary}=report
  return {directory,...summary,firstMismatch:examples[0],next:'Review candidate.mjs against current, then run node '+directory+'/regression.mjs. Matches apply only to sampled inputs.'}
}

function execute(payload){
  const worker=fileURLToPath(new URL('./reconcile-worker.js',import.meta.url))
  const typescript=dirname(createRequire(import.meta.url).resolve('typescript/package.json'))
  const result=spawnSync(process.execPath,['--permission','--allow-fs-read='+dirname(dirname(worker)),'--allow-fs-read='+typescript,'--max-old-space-size=192',worker],{
    input:JSON.stringify(payload),encoding:'utf8',timeout:45000,maxBuffer:16*1024*1024,
    windowsHide:true,env:{SystemRoot:process.env.SystemRoot,NO_COLOR:'1'}
  })
  if(result.status!==0||result.error)throw Error('Incomplete comparison. Check valid input shapes, normalization, pure synchronous exports and execution limits. '+(result.error?.message??result.stderr.slice(0,400)))
  return JSON.parse(result.stdout)
}

import {replayProgram} from './policy-replay.js'
export function recoverLocal(files,demo=false){
 if(Number(process.versions.node.split('.')[0])<24)throw Error('Use Node 24+')
 const budget=files.length===4?Number(files.pop()):400
 if(!Number.isInteger(budget)||budget<1||budget>10000)throw Error('Choose 1–10,000 queries')
 if(demo)files=['schema.json','rules.json','approved.mjs'].map(p=>new URL('../examples/policy/'+p,import.meta.url))
 else if(files.length!==3||files.some((file,i)=>!(i===2?/^[\w-]+\.mjs$/:/^[\w-]+\.json$/).test(file))) throw Error('Supply adjacent schema.json rules.json approved.mjs')
 const [dimensions,configuration,approved]=files.map(file=>{
  const stat=lstatSync(file)
  if(!stat.isFile()||stat.size>65536)throw Error('Use regular files up to 64 KiB each')
  return readFileSync(file,'utf8')
 })
 const {candidate,replay,...report}=execute({policy:true,budget,schema:JSON.parse(dimensions),rules:JSON.parse(configuration),approved})
 const directory=mkdtempSync('bugsy-policy-')
 const save=(name,value)=>writeFileSync(join(directory,name),value)
 save('schema.json',dimensions)
 save('candidate.json',JSON.stringify(candidate,null,2))
 save('replay.json',JSON.stringify(replay))
 save('report.json',JSON.stringify({...report,hashes:{schema:digest(dimensions),rules:digest(configuration),approved:digest(approved)}},null,2))
 save('regression.mjs',replayProgram())
 return {directory,changes:report.changes.length,queries:report.queries,initialMisses:report.initialMisses,remainingMisses:report.remainingMisses,pending:report.pending,next:'Review candidate.json and report.json, then run node '+directory+'/regression.mjs. Check unresolved labels even if replay passes.'}
}