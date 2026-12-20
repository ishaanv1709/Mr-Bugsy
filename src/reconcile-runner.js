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
  const worker=fileURLToPath(new URL('./reconcile-worker.js',import.meta.url))
  const typescript=dirname(createRequire(import.meta.url).resolve('typescript/package.json'))
  const result=spawnSync(process.execPath,['--permission','--allow-fs-read='+dirname(dirname(worker)),'--allow-fs-read='+typescript,'--max-old-space-size=192',worker],{
    input:JSON.stringify({source,approved,data,normalize}),encoding:'utf8',timeout:45000,maxBuffer:16*1024*1024,
    windowsHide:true,env:{SystemRoot:process.env.SystemRoot,NO_COLOR:'1'}
  })
  if(result.status!==0||result.error)throw Error('Incomplete comparison. Check valid input shapes, normalization, pure synchronous exports and execution limits. '+(result.error?.message??result.stderr.slice(0,400)))
  const {candidate,report,tests}=JSON.parse(result.stdout)
  const directory=mkdtempSync('bugsy-review-')
  const hashes={current:digest(source),approved:digest(approved),seeds:digest(data),candidate:digest(candidate),tests:digest(tests),...(normalize?{normalize:digest(normalize)}:{})}
  writeFileSync(join(directory,'candidate.mjs'),candidate)
  writeFileSync(join(directory,'regression.mjs'),tests)
  writeFileSync(join(directory,'report.json'),JSON.stringify({...report,hashes},null,2))
  const {examples,...summary}=report
  return {directory,...summary,firstMismatch:examples[0],next:'Review candidate.mjs against current, then run node '+directory+'/regression.mjs. Matches apply only to sampled inputs.'}
}
