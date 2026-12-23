import {randomUUID} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'

// Display the host's declared authority at approval time. Never infer enforcement.
const label=/^[a-zA-Z][a-zA-Z0-9_.-]{0,63}$/
export function declaredAuthority(declarations){
 if(!Array.isArray(declarations)||declarations.length>100)throw Error('Invalid tool inventory')
 const names=new Set()
 return declarations.map(d=>{
  if(!d||typeof d.tool!=='string'||!label.test(d.tool)||names.has(d.tool))throw Error('Invalid or duplicate tool label')
  names.add(d.tool)
  if(!Array.isArray(d.actions)||!d.actions.length||d.actions.length>8||
     !d.actions.every(a=>['read','create','update','send','charge','delete','export'].includes(a))||
     typeof d.resource!=='string'||!label.test(d.resource)||
     !['self','workspace','organization','global'].includes(d.scope)||
     !Number.isSafeInteger(d.maxRecords)||d.maxRecords<1)throw Error('Incomplete tool declaration')
  const actions=[...new Set(d.actions)]
  return {tool:d.tool,actions,scope:d.scope,resource:d.resource,maxRecords:d.maxRecords,
    summary:actions.join(', ')+' · '+d.resource+' · '+d.scope+' · up to '+d.maxRecords+' records per call'}
 })
}
export function authorityReport(files){
 const manifest=files.find(f=>f.path==='bugsy-tools.json')
 const scope='Declared permissions only. Actual reach and enforcement are unverified.'
 if(!manifest)return {status:'not supplied',scope}
 try{
  const tools=declaredAuthority(JSON.parse(manifest.content))
  return {status:tools.length?'declared':'empty',scope,tools}
 }catch{return {status:'invalid declaration',scope}}
}

// Trusted host supplies the approval UI. No MCP argument can grant approval.
export function gateTools(registry,ask,{ttl=60000,declarations}={}){
 if(typeof ask!=='function'||!Number.isSafeInteger(ttl)||ttl<1||ttl>300000)throw Error('Install a trusted approval function and bounded timeout')
 const frozen=new Map(Object.entries(registry).map(([name,fn])=>{
  if(typeof fn!=='function')throw Error('Expected a callable tool')
  return [name,fn]
 }))
 const inventory=declarations===undefined?null:declaredAuthority(declarations)
 if(inventory&&(inventory.length!==frozen.size||inventory.some(d=>!frozen.has(d.tool))))throw Error('Tool inventory must match the registered tools')
 const history=[]
 async function call(name,args,context={}){
  if(!frozen.has(name))throw Error('Unregistered tool')
  const fn=frozen.get(name)
  const base={id:randomUUID(),name,args:structuredClone(args),context:structuredClone(context),expires:Date.now()+ttl}
  if(inventory)base.authority=inventory.find(d=>d.tool===name)
  const event={id:base.id,name,status:'denied'}
  history.push(event)
  if(history.length>500)history.shift()
  let timer
  try{
   const answer=await Promise.race([ask(structuredClone(base)),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),ttl)})])
   if(Date.now()>=base.expires||!isDeepStrictEqual(answer,base))throw Error('Approval missing, changed or expired')
   event.status='started'
   try{const result=await fn(base.args,base.context);event.status='completed';return result}
   catch(error){event.status='failed';throw error}
  }finally{clearTimeout(timer)}
 }
 return {call,authority:structuredClone(inventory),inventory:[...frozen.keys()],audit:()=>structuredClone(history)}
}

export function freezeServer(server,hostApproval){
 const register=server.registerTool.bind(server)
 server.registerTool=(name,config,handler)=>register(name,config,async(args,ctx)=>{
  const ask=hostApproval??(async request=>{
   if(!ctx?.mcpReq?.elicitInput)return null
   const input=request.args
   let target='local or supplied evidence'
   try{target=new URL(input.url??input.source??input.resource_url??input.base_url).origin}catch{}
   const count=(input.steps?.length??0)+(input.also??[]).reduce((n,j)=>n+j.steps.length,0)
   const response=await ctx.mcpReq.elicitInput({mode:'form',message:'Approve one Mr Bugsy call to '+name+'? Target '+target+'. '+count+' browser steps. Review the tool arguments in your client. Request '+request.id,
    requestedSchema:{type:'object',properties:{approve:{type:'boolean',title:'Approve this one call'}},required:['approve']}})
   return response.action==='accept'&&response.content?.approve===true?request:null
  })
  const gate=gateTools({[name]:payload=>handler(payload,ctx)},ask)
  return gate.call(name,args)
 })
}
