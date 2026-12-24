import {spawn} from 'node:child_process'
import {realpath,readFile,readdir} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash,randomUUID} from 'node:crypto'
import {snapshot} from './native/files.js'
const bundle=fileURLToPath(new URL('./native/',import.meta.url))
const digest=x=>createHash('sha256').update(x).digest('hex')
export async function engineVersion(){
 const h=createHash('sha256')
 for(const file of (await readdir(bundle)).sort())if(!file.startsWith('.')&&!file.startsWith('_'))h.update(file).update((await readFile(join(bundle,file),'utf8')).replaceAll('\r\n','\n'))
 return h.digest('hex')
}
export function docker(args,input,timeout=30000){
 const wsl=process.env.BUGSY_NATIVE_WSL
 return new Promise((resolve,reject)=>{
  const child=spawn(wsl?'wsl.exe':'docker',wsl?['-d',wsl,'--exec','docker',...args]:args,{windowsHide:true,stdio:['pipe','pipe','pipe']})
  const timer=setTimeout(()=>{child.kill();reject(Error('Native container exceeded the execution budget.'))},timeout)
  let output='',err=''
  child.on('error',()=>{clearTimeout(timer);reject(Error('Start a Linux Docker engine to run project tests.'))})
  child.stdout.on('data',b=>{output+=b.toString();if(output.length>2000000)child.kill()})
  child.stderr.on('data',b=>{err=(err+b.toString()).slice(-1500)})
  child.stdin.on('error',()=>{})
  child.stdin.end(input)
  child.on('close',status=>{
   clearTimeout(timer)
   if(status===0)resolve(output)
   else reject(Error(args[0]==='build'?'Could not prepare the native test image. Check Docker, storage and registry connectivity.':/connect|daemon|not found/i.test(err)?'Linux Docker is unavailable. Start Docker and retry.':'Native test process did not complete. No execution credited.'))
  })
 })
}
function cleanPath(s){
 return typeof s==='string'&&s.length>0&&s.length<500&&!/[\x00-\x1f\\]|^\/|(?:^|\/)\.\.(?:\/|$)/.test(s)
}
export function summarize(result){
 if(!Number.isSafeInteger(result.candidates)||result.candidates<0||!Array.isArray(result.rows)||result.rows.length>Math.min(6,result.candidates))throw Error('Invalid native result')
 const seen=new Set()
 const rows=result.rows.map(row=>{
  if(!cleanPath(row.file)||seen.has(row.file)||!['pytest','phpunit','vitest','node','mocha'].includes(row.runner)||![row.passed,row.failed,row.skipped].every(x=>Number.isSafeInteger(x)&&x>=0&&x<=100000))throw Error('Invalid test evidence')
  seen.add(row.file)
  const modules=row.modules??[]
  if(!Array.isArray(modules)||!modules.every(cleanPath))throw Error('Invalid application trace')
  const confirmed=!!row.passed&&!row.failed&&!row.reason&&modules.length>0
  return {file:row.file,runner:row.runner,passed:confirmed?row.passed:0,skipped:row.skipped,modules,examples:confirmed?(row.examples||[]).filter(x=>typeof x==='string'&&/^[a-zA-Z0-9 _.,():/-]{1,136}$/.test(x)).slice(0,3):[],...(!confirmed?{reason:String(row.reason||'No completed upstream test with application trace').slice(0,180)}:{})}
 })
 const passed=rows.reduce((a,r)=>a+r.passed,0)
 const blocked=rows.filter(r=>r.reason).length
 return {rows,candidates:result.candidates,passed,blocked,untested:result.candidates-rows.length,scope:'Project-authored tests in isolated runners. Module evidence is per file. Project mocks and partial framework setup may apply. No generated observations or whole-application assurance.'}
}
export async function runNative(input){
 const engine=await engineVersion(),cache=process.env.BUGSY_NATIVE_CACHE
 let image='mr-bugsy-native:'+engine.slice(0,16)
 const mounts=[]
 if(cache){
  const dir=process.env.BUGSY_NATIVE_RUNNER||bundle
  image='python:3.13-slim-bookworm'
  mounts.push('-v',cache+':/tools:ro','-v',dir+':/runner:ro')
 }else{
  const tag=await docker(['image','ls','--quiet',image])
  if(!tag.trim())await docker(['build','--platform=linux/amd64','--tag',image,bundle],undefined,900000)
 }
 const name='bugsy-native-'+randomUUID()
 const args=['run','--rm','-i','--name',name,'--platform=linux/amd64','--read-only','--network','none','--cap-drop','ALL','--security-opt','no-new-privileges','--user','65534:65534','--pids-limit','96','--memory','1800m','--cpus','2','--tmpfs','/tmp:rw,size=128m','--tmpfs','/work:rw,exec,size=1200m',...mounts,image,'sh','/runner/start.sh']
 try{
  const data=JSON.parse(await docker(args,input,240000))
  return {engine,sourceDigest:digest(input),...summarize(data)}
 }catch(error){
  await docker(['rm','-f',name]).catch(()=>{})
  throw error
 }
}
export async function nativeReview(folder){
 const input=await snapshot(await realpath(folder))
 const r=await runNative(input)
 const first=r.rows.find(x=>x.passed&&x.examples.length)||r.rows.find(x=>x.passed),gap=r.rows.find(x=>x.reason)
 const text=[r.passed?r.passed+' upstream test cases passed in '+(r.rows.length-r.blocked)+(r.rows.length-r.blocked===1?' file.':' files.'):'No project test file completed with application evidence.',r.scope]
 if(first)text.push('Verified example · '+(first.examples[0]?first.examples[0]+' · ':'')+first.file+' ran with '+first.modules[0]+'.')
 if(gap)text.push('First unresolved file · '+gap.file+'. '+gap.reason+'. Check the original suite before changing the product.')
 if(!r.rows.length)text.push('No supported functional test file was selected. Check the checkout and native test framework.')
 text.push(...r.rows.map(x=>x.file+' · '+(x.passed?x.passed+' passed with '+x.modules.join(', '):x.reason)),r.untested+' additional candidates outside the six-file budget. No project edits made.')
 return {content:[{type:'text',text:text.join('\n\n')}],structuredContent:r}
}
