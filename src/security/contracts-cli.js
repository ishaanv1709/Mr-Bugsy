import {cpSync,readFileSync,writeFileSync,mkdtempSync,realpathSync,lstatSync,renameSync} from 'node:fs'
import {join,relative,dirname,isAbsolute,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {createHash,randomUUID} from 'node:crypto'
import {evaluate,suite} from './execution.js'
import {scenarios} from './scenarios.js'
const hash=s=>createHash('sha256').update(s).digest('hex')
const write=(file,x)=>writeFileSync(file,JSON.stringify(x,null,2)+'\n',{flag:'wx',mode:0o600})
function safeFile(root,file){
 const p=realpathSync(join(root,file)),r=relative(root,p)
 if(isAbsolute(r)||r.startsWith('..')||!lstatSync(join(root,file)).isFile()||lstatSync(p).nlink!==1)throw Error('Expected a regular unlinked local file')
 return p
}
function run(root,output){
 const worker=fileURLToPath(new URL('./adapter-worker.mjs',import.meta.url))
 const adapter=safeFile(root,'bugsy.adapter.mjs')
 const dest=resolve(output)
 execFileSync(process.execPath,['--permission','--allow-fs-read='+root,'--allow-fs-read='+dirname(worker),'--allow-fs-write='+dest,worker,adapter,dest],
 {cwd:root,timeout:45000,windowsHide:true,stdio:'ignore',env:{NODE_ENV:'test',TZ:'UTC',SystemRoot:process.env.SystemRoot}})
 return JSON.parse(readFileSync(dest))
}
export function plan(root){
 const path=safeFile(root,'vercel.json')
 const original=readFileSync(path,'utf8')
 const config=JSON.parse(original)
 if(!config||Array.isArray(config)||typeof config!=='object'||'routes' in config||'headers' in config)throw Error('Manual review required for existing headers or routes')
 const addition={source:'/(.*)',headers:[{key:'X-Content-Type-Options',value:'nosniff'}]}
 const next=JSON.stringify({...config,headers:[addition]},null,2)+'\n'
 return {path,original,next,addition,approval:hash(JSON.stringify([root,original,next,suite,readFileSync(safeFile(root,'bugsy.adapter.mjs'),'utf8')]))}
}
function replace(path,old,next){
 if(readFileSync(path,'utf8')!==old)throw Error('Configuration changed. Refusing overwrite.')
 const temp=path+'.'+randomUUID()+'.tmp'
 writeFileSync(temp,next,{flag:'wx',mode:lstatSync(path).mode&0o777})
 renameSync(temp,path)
}
export function contracts(args){
 if(args[0]==='demo'){
  const example=mkdtempSync('bugsy-contracts-demo-')
  cpSync(fileURLToPath(new URL('../../examples/contracts/',import.meta.url)),example,{recursive:true})
  return contracts([example,'--trusted-local','--apply',plan(realpathSync(example)).approval])
 }
 if(args[0]==='vectors'){console.log(JSON.stringify({suite,scenarios},null,2));return}
 if(!args[0]||args[1]!=='--trusted-local'||Number(process.versions.node.split('.')[0])<24)throw Error('Use Node 24+ and contracts <reviewed-local-folder> --trusted-local [--plan | --apply DIGEST | --compare previous.json]')
 const root=realpathSync(args[0]),option=args[2]
 if(option&&!['--plan','--apply','--compare'].includes(option))throw Error('Unknown option')
 if(option==='--plan'){
  const {path,addition,approval}=plan(root)
  console.log(JSON.stringify({path,addition,approval,applied:false},null,2));return
 }
 const patch=option==='--apply'?plan(root):null
 if(patch&&patch.approval!==args[3])throw Error('Approval does not match this checkout and proposal')
 const directory=mkdtempSync('bugsy-contracts-')
 const prior=option==='--compare'?JSON.parse(readFileSync(args[3])):null
 const observed=run(root,join(directory,patch?'before.json':'bugsy-observations.json'))
 let report=prior?evaluate(prior,observed):evaluate(observed)
 const changes=[]
 if(patch){
  const cases=report.items.find(i=>i.id==='browser-headers').cases
  if(!cases.every(c=>['passed','failed'].includes(c.before.status)&&typeof c.before.actual?.nosniff==='boolean')||!cases.some(c=>c.before.status==='failed'))throw Error('Need a reproduced header mismatch and complete header adapter')
  writeFileSync(join(directory,'vercel.backup.json'),patch.original,{flag:'wx',mode:0o600})
  replace(patch.path,patch.original,patch.next)
  let keep=false,attemptError=false
  try{
   const after=run(root,join(directory,'attempt.json'))
   report=evaluate(observed,after)
   keep=report.items.find(i=>i.id==='browser-headers').status==='passed'&&
    report.items.every(i=>i.cases.every(c=>c.before.status==='untested'?c.after.status==='untested':
      ['passed','failed'].includes(c.after.status)&&c.change!=='regressed'))
  }catch{attemptError=true}finally{if(!keep)replace(patch.path,patch.next,patch.original)}
  changes.push({file:'vercel.json',addition:patch.addition,applied:keep,rolledBack:!keep,attemptError})
  if(!keep){
   write(join(directory,'rejected.json'),attemptError?{error:'Retest failed to execute'}:report)
   try{report=evaluate(observed,run(root,join(directory,'restored.json')))}catch{report={...evaluate(observed),error:'Original configuration restored. Verification could not run.'}}
  }
 }
 write(join(directory,'report.json'),{...report,changes})
 console.log(JSON.stringify({directory,...report.summary,changes},null,2))
 if(report.summary.passed!==report.summary.controls||changes.some(c=>c.rolledBack))process.exitCode=1
}
