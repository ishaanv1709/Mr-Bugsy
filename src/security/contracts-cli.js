import {existsSync} from 'node:fs'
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
function run(root,output,auto){
 const worker=fileURLToPath(new URL('./adapter-worker.mjs',import.meta.url))
 const adapter=auto?'--auto':safeFile(root,'bugsy.adapter.mjs')
 const dest=resolve(output)
 execFileSync(process.execPath,['--permission','--allow-fs-read='+root,'--allow-fs-read='+dirname(worker),'--allow-fs-write='+dest,worker,adapter,dest],
 {cwd:root,timeout:45000,windowsHide:true,input:auto?JSON.stringify(auto):'',stdio:['pipe','ignore','ignore'],env:{NODE_ENV:'test',TZ:'UTC',SystemRoot:process.env.SystemRoot}})
 return JSON.parse(readFileSync(dest))
}
export function plan(root,auto,bundle=false){
 const path=safeFile(root,'vercel.json')
 const original=readFileSync(path,'utf8')
 const config=JSON.parse(original)
 if(!config||Array.isArray(config)||typeof config!=='object'||'routes' in config||'headers' in config)throw Error('Manual review required for existing headers or routes')
 const addition={source:'/(.*)',headers:[{key:'X-Content-Type-Options',value:'nosniff'}]}
 if(bundle)addition.headers.push({key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},{key:'X-Permitted-Cross-Domain-Policies',value:'none'})
 const next=JSON.stringify({...config,headers:[addition]},null,2)+'\n'
 return {path,original,next,addition,approval:hash(JSON.stringify([root,original,next,suite,auto??readFileSync(safeFile(root,'bugsy.adapter.mjs'),'utf8')]))}
}
function replace(path,old,next){
 if(readFileSync(path,'utf8')!==old)throw Error('Configuration changed. Refusing overwrite.')
 const temp=path+'.'+randomUUID()+'.tmp'
 writeFileSync(temp,next,{flag:'wx',mode:lstatSync(path).mode&0o777})
 renameSync(temp,path)
}
export async function contracts(args,demo=false){
 if(args.length===1&&args[0].startsWith('https://github.com/')){
  const {sourceFromGithub}=await import('../../core.js')
  const {bindings}=await import('./auto-bind.js')
  const files=await sourceFromGithub(args[0])
  console.log(JSON.stringify({...bindings(files),coverage:files.coverage},null,2));return
 }
 if(args[0]==='checkout'){
  const {checkoutGithub}=await import('../../core.js')
  console.log(JSON.stringify(await checkoutGithub(args[1]),null,2));return
 }
 if(args[0]==='auto-demo'){
  const root=realpathSync(mkdtempSync('bugsy-contracts-auto-'))
  cpSync(fileURLToPath(new URL('../../examples/automatic/',import.meta.url)),root,{recursive:true})
  return contracts([root,'--trusted-local','--apply',''],true)
 }
 if(args[0]==='demo'){
  const example=mkdtempSync('bugsy-contracts-demo-')
  cpSync(fileURLToPath(new URL('../../examples/contracts/',import.meta.url)),example,{recursive:true})
  return contracts([example,'--trusted-local','--apply',plan(realpathSync(example)).approval])
 }
 if(args[0]==='vectors'){console.log(JSON.stringify({suite,scenarios},null,2));return}
 if(args.length===1)args.push('--inspect')
 if(!args[0]||!['--trusted-local','--inspect'].includes(args[1])||Number(process.versions.node.split('.')[0])<24)throw Error('Use Node 24+ and contracts <reviewed-local-folder> --trusted-local [--plan | --apply DIGEST | --compare previous.json]')
 const root=realpathSync(args[0]),option=args[2]
 const inspect=args[1]==='--inspect'
 let auto
 if(!existsSync(join(root,'bugsy.adapter.mjs'))){
  const {filesFromFolder}=await import('../../core.js')
  const {bindings}=await import('./auto-bind.js')
  const files=await filesFromFolder(root)
  auto={...bindings(files),coverage:files.coverage}
  for(const item of auto.items)if(item.status==='matched')safeFile(root,item.options[0].path)
 }
 if(inspect){console.log(JSON.stringify(auto??{adapter:'bugsy.adapter.mjs'},null,2));return}
 if(option&&!['--plan','--apply','--compare','--plan-headers','--apply-headers'].includes(option))throw Error('Unknown option')
 if(option==='--plan'||option==='--plan-headers'){
  const {path,addition,approval}=plan(root,auto,option==='--plan-headers')
  console.log(JSON.stringify({path,addition,approval,applied:false},null,2));return
 }
 const patch=['--apply','--apply-headers'].includes(option)?plan(root,auto,option==='--apply-headers'):null
 if(patch&&!demo&&patch.approval!==args[3])throw Error('Approval does not match this checkout and proposal')
 const directory=mkdtempSync('bugsy-contracts-')
 const prior=option==='--compare'?JSON.parse(readFileSync(args[3])):null
 const observed=run(root,join(directory,patch?'before.json':'bugsy-observations.json'),auto)
 let report=prior?evaluate(prior,observed):evaluate(observed)
 const changes=[]
 if(patch){
  const cases=report.items.find(i=>i.id==='browser-headers').cases
  if(!cases.every(c=>['passed','failed'].includes(c.before.status)&&typeof c.before.actual?.nosniff==='boolean')||!cases.some(c=>c.before.status==='failed'))throw Error('Need a reproduced header mismatch and complete header adapter')
  writeFileSync(join(directory,'vercel.backup.json'),patch.original,{flag:'wx',mode:0o600})
  replace(patch.path,patch.original,patch.next)
  let keep=false,attemptError=false
  try{
   const after=run(root,join(directory,'attempt.json'),auto)
   report=evaluate(observed,after)
   const saved=JSON.parse(readFileSync(patch.path,'utf8'))
   keep=JSON.stringify(saved.headers)===JSON.stringify([patch.addition])&&report.items.find(i=>i.id==='browser-headers').status==='passed'&&
    report.items.every(i=>i.cases.every(c=>c.before.status==='untested'?c.after.status==='untested':
      ['passed','failed'].includes(c.after.status)&&c.change!=='regressed'))
  }catch{attemptError=true}finally{if(!keep)replace(patch.path,patch.next,patch.original)}
  changes.push({verification:keep?'Configuration read back and nosniff cases passed. Additional headers checked as configuration only.':'Restored',file:'vercel.json',addition:patch.addition,applied:keep,rolledBack:!keep,attemptError})
  if(!keep){
   write(join(directory,'rejected.json'),attemptError?{error:'Retest failed to execute'}:report)
   try{report=evaluate(observed,run(root,join(directory,'restored.json'),auto))}catch{report={...evaluate(observed),error:'Original configuration restored. Verification could not run.'}}
  }
 }
 write(join(directory,'report.json'),{coverage:auto?{partial:auto.partial,modeled:auto.modeled,matched:auto.matched,ambiguous:auto.ambiguous,unmatched:auto.unmatched}:undefined,scope:report.scope,...report,changes,bindingPlan:auto})
 console.log(JSON.stringify({directory,...report.summary,changes},null,2))
 if(report.summary.passed!==report.summary.controls||changes.some(c=>c.rolledBack))process.exitCode=1
}
