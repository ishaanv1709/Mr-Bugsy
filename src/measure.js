import {readFileSync,writeFileSync,realpathSync,mkdtempSync,rmSync,lstatSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {operations} from './behavior-operators.mjs'
import {createHash} from 'node:crypto'
const digest=s=>createHash('sha256').update(s).digest('hex')
const perTrial=process.platform==='win32'?15000:3500
export function trial(dir,timeout=perTrial,diagnostic={}){
 const result=spawnSync(process.execPath,['--permission','--allow-fs-read='+dir,'--max-old-space-size=128','regression.mjs'],{
  cwd:dir,timeout,maxBuffer:262144,windowsHide:true,encoding:'utf8',
  env:{SystemRoot:process.env.SystemRoot,NO_COLOR:'1'}
 })
 if(result.signal||result.error){diagnostic.reason=result.error?.code==='ETIMEDOUT'?'time limit reached':'process did not finish';return 'unknown'}
 if(result.status===0)return 'survived'
 if(/\b(?:ERR_ASSERTION|AssertionError)\b/.test(result.stderr+result.stdout))return 'caught'
 diagnostic.reason='no assertion result'
 return 'unknown'
}
// The CLI requires explicit opt-in. Never expose execution as an MCP tool.
export function measure(files,{limit=100}={}){
 if(Number(process.versions.node.split('.')[0])<24)throw Error('Use Node 24 or newer for the permission-limited runner')
 if(!Array.isArray(files)||files.length<2||files.length>20||new Set(files).size!==files.length||!files.includes('regression.mjs')||!files.every(x=>/^[\w-]+\.mjs$/.test(x)))throw Error('Name regression.mjs and one or more adjacent .mjs fixtures')
 const dir=mkdtempSync(join(realpathSync.native(tmpdir()),'bugsy-assertions-'))
 try{
  const digests={},edits=[],observations=[]
  for(const name of files){
   const stat=lstatSync(name)
   if(!stat.isFile()||stat.size>100000)throw Error('Use small synthetic files only')
   const code=readFileSync(name,'utf8')
   writeFileSync(join(dir,name),code)
   digests[name]=digest(code)
   if(name!=='regression.mjs')edits.push(...operations(code,{metadataOnly:true}).map(e=>({...e,name,original:code})))
  }
  const baseline={}
  const initial=trial(dir,perTrial,baseline)
  if(initial==='unknown')throw Error('Baseline incomplete ('+baseline.reason+'). No edits measured. Check the fixture and retry when the machine is idle.')
  if(initial!=='survived')throw Error('Baseline suite did not pass. Run and fix it before measuring.')
  const start=Date.now()
  for(const {name,pos,end,original,...edit} of edits.slice(0,limit)){
   const remaining=90000-(Date.now()-start)
   if(remaining<=0)break
   const path=join(dir,name)
   writeFileSync(path,original.slice(0,pos)+edit.to+original.slice(end))
   const diagnostic={}
   const status=trial(dir,Math.min(remaining,perTrial),diagnostic)
   writeFileSync(path,original)
   observations.push({name,...edit,status,...diagnostic})
  }
  const count=status=>observations.filter(x=>x.status===status).length
  return {scope:'Reviewed local synthetic fixtures. Surviving changes may be behaviorally equivalent. Inspect them before adding tests.',
   digests,observed:observations.length,omitted:edits.length-observations.length,caught:count('caught'),survived:count('survived'),unknown:count('unknown'),observations}
 }finally{rmSync(dir,{recursive:true,force:true})}
}
