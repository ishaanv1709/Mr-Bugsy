import ts from 'typescript'
import {createHash} from 'node:crypto'
import {scenarios} from './security/scenarios.js'

const id='integration-timeouts'
const unknown=reason=>({status:'unknown',reason})

// Require a public operation-taking function with a real control flow. A helper
// that merely calculates a retry delay cannot satisfy this path.
export function retryEntries(tree,path,statement,name,fn){
 if(!/retry|backoff/i.test(name.text)||!statement.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)||statement.modifiers.some(m=>m.kind===ts.SyntaxKind.DefaultKeyword))return
 const [op,...tail]=fn.parameters
 if(!op||!ts.isIdentifier(op.name)||tail.some(x=>!x.initializer&&!x.questionToken))return
 if(!ts.isFunctionTypeNode(op.type??{})&&!/^(operation|op|action|load|callback|fn|task|work|request|run|handler|attempt)$/i.test(op.name.text))return
 let calls=0,guard=false
 function visit(n){
  if(ts.isCallExpression(n)&&ts.isIdentifier(n.expression)&&n.expression.text===op.name.text)calls++
  if(ts.isTryStatement(n)&&n.catchClause)guard=true
  ts.forEachChild(n,visit)
 }
 visit(fn.body)
 if(!calls||!guard)return
 const site=path+':'+(tree.getLineAndCharacterOfPosition(fn.getStart()).line+1)
 return scenarios[id].map(({input,expect},vector)=>({
  id:createHash('sha256').update(JSON.stringify(['async-retry-v1',site,name.text,input,expect])).digest('hex').slice(0,16),
  path,site,vector,symbol:name.text,declaration:name.text,origin:'catalog/'+id,catalogId:id,
  args:[input],expected:expect,retry:true
 }))
}

export function runRetry(engine,program,item,end){
 const failed=item.args[0].failuresBeforeSuccess
 const profile=/\bChunkLoadError\b/.test(program)?'ChunkLoadError':'TimeoutError'
 const script=`
 let blocked=false
 function unavailable(){blocked=true;throw Error()}
 const console={log(){},debug(){},info(){},warn(){},error(){}}
 let pending=[],clock=0,scheduled=0
 function setTimeout(fn,delay=0,...args){
  if(typeof fn!=='function'||!Number.isFinite(delay)||delay<0||++scheduled>48)return unavailable()
  pending.push({fn,args,at:clock+delay,id:scheduled})
  return scheduled
 }
 function clearTimeout(id){pending=pending.filter(x=>x.id!==id)}
 function tick(){
  pending.sort((a,b)=>a.at-b.at||a.id-b.id)
  if(!pending.length)return false
  const timer=pending.shift()
  clock=timer.at
  timer.fn(...timer.args)
  return true
 }
 const __fixtureEnv=Object.create(null),exports={},module={exports}
 ;(()=>{${program}
 })()
 let attempts=0,done=false,returned=false,known=false
 const failures=new Set(),receipt=Object.freeze({})
 async function operation(){
  if(++attempts>32)return unavailable()
  if(attempts<=${failed}){
   const e=new Error("Synthetic network timeout")
   e.name=${JSON.stringify(profile)}
   failures.add(e)
   throw e
  }
  return receipt
 }
 const outcome=module.exports[${JSON.stringify(item.symbol)}](operation)
 if(!outcome||typeof outcome.then!=='function')unavailable()
 outcome.then(value=>{known=value===receipt;returned=true;done=true},e=>{known=failures.has(e);done=true})
 function answer(){
  if(!done||blocked||!known||pending.length||!attempts)return ''
  return JSON.stringify({attempts,returned,scheduled})
 }`
 const vm=engine.newContext()
 const stop=Math.min(end,Date.now()+1200)
 vm.runtime.setMemoryLimit(16*1024*1024)
 vm.runtime.setMaxStackSize(512*1024)
 vm.runtime.setInterruptHandler(()=>Date.now()>=stop)
 function evaluate(src){
  const r=vm.evalCode(src,'retry.js',{type:'global'})
  if(r.error){r.error.dispose();throw Error()}
  try{
   if(vm.typeof(r.value)==='string')return vm.getString(r.value)
   return vm.eq(r.value,vm.true)
  }finally{r.value.dispose()}
 }
 try{
  evaluate(script)
  for(let i=0;i<100&&Date.now()<stop;i++){
   const jobs=vm.runtime.executePendingJobs(16)
   if(jobs.error){jobs.error.dispose();throw Error()}
   if(vm.runtime.hasPendingJob())continue
   if(!evaluate('done')){
    if(!evaluate('tick()'))return unknown('retry operation did not settle')
    continue
   }
   const raw=evaluate('answer()')
   if(!raw)return unknown('unrecognized completion or external dependency')
   const {attempts,returned,scheduled}=JSON.parse(raw)
   if(!Number.isSafeInteger(attempts)||attempts<1||attempts>32||typeof returned!=='boolean'||returned!==(attempts>failed))return unknown('invalid callback trace')
   if(!returned&&attempts===1)return unknown('callback did not retry this synthetic error type')
   return {status:attempts===item.expected.attempts?'consistent':'different',preview:{attempts},retryTrace:{profile,failuresBeforeSuccess:failed,attempts,returned,scheduled}}
  }
  return unknown('retry run budget')
 }catch{return unknown('unsupported async dependency or exception')}
 finally{vm.dispose()}
}
