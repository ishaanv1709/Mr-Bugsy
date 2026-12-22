import {pluralChecks} from './plural-checks.js'
import {interfaceExamples} from './interface-examples.js'
import ts from 'typescript'
import {buildSync} from 'esbuild'
import {createHash} from 'node:crypto'
import {getQuickJS} from 'quickjs-emscripten'

// Hypotheses only. These inputs are independent of test discovery and execution counts.
const names=/\b(isEmptyObject|isPlainObject|isArray|isString|isBoolean|isNumber|isInteger|isArrayOfObjects|isEmpty|isBlank|isNonEmpty|isNotEmpty|contains|includes|toggle|clamp|clampNumber|sum|average|mean|median|isEven|isOdd|capitalize|truncate|unique|uniq|deduplicate|chunk|chunkArray|slugify|kebabCase|snakeCase|camelCase|normalizeWhitespace|serialize|toQueryString|serializeQuery)\b/
const excluded=/(?:test|spec|fixtures?|examples?|stories|mocks?|generated|vendor|\.min\.|auth|password|crypto|token|cookie|secret|session|permission|security|attack|xss|inject|sanitize|accesscontrol|exploit|credential|encrypt|decrypt|signing|webhook|sso|jwt|csrf)/i
const exported=n=>n.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)
function cases(name,fn){
 const arity=fn.parameters.length
 const source=fn.body.getText()
 const type=fn.parameters[0]?.type?.getText()||''
 const out=[]
 const add=(rule,args,expected,mode='call')=>out.push({rule,args,expected,mode})
 const predicates={
  isEmptyObject:x=>x!==null&&!Array.isArray(x)&&typeof x==='object'&&Object.keys(x).length===0,
  isPlainObject:x=>x!==null&&!Array.isArray(x)&&typeof x==='object',
  isArray:Array.isArray,isString:x=>typeof x==='string',isNumber:x=>typeof x==='number',
  isInteger:Number.isInteger,isBoolean:x=>typeof x==='boolean',
  isArrayOfObjects:x=>Array.isArray(x)&&x.every(v=>!!v&&typeof v==='object')
 }
 if(arity===1&&Object.hasOwn(predicates,name)&&(!type||['any','unknown'].includes(type))&&/typeof|===|instanceof|Array\.isArray|Number\.isInteger|boolean|true|false/.test(source)){
  for(const x of [{},{label:'x'},['x'],[{id:1}],'text',3,false,null])add('Check the runtime value type',[x],predicates[name](x))
 }
 if(arity<=2&&arity>=1&&['serialize','serializeQuery','toQueryString'].includes(name)&&/encodeURIComponent|URLSearchParams/.test(source)){
  for(const input of [{title:'hello world'},{title:'blue & green',page:'2'},{}])add('Keep every key and value after query-string decoding',[input],true,'query')
 }
 if(arity===1){
  if(['isEmpty','isBlank','isNonEmpty','isNotEmpty'].includes(name)){
   const empty=!['isNonEmpty','isNotEmpty'].includes(name)
   if(!/\[\]|Array|number|Record/.test(type)&&/trim\(|typeof |\.length|string/.test(source+type)){
    add('An empty string has no content',[''],empty)
    add('Text has content',['example'],!empty)
   }
   if(/Array|\[\]/.test(source+type)&&type!=='string'){
    add('An empty list has no items',[[]],empty)
    add('A list with an item has content',[[1]],!empty)
   }
  }
  if(name==='toggle'&&/=>/.test(source)&&/!/.test(source)&&/\[/.test(source)){
   for(const b of [true,false])add('Flip the requested boolean field',['selected',{selected:b}],!b,'field')
  }else if(name==='toggle'&&/boolean/.test(type)){
   for(const b of [true,false])add('Invert a boolean',[b],!b)
  }
  if(['isEven','isOdd'].includes(name))for(const n of [0,1,2,-3])add('Integer parity',[n],(n%2===0)===(name==='isEven'))
  if(['sum','average','mean','median'].includes(name)&&/\[\]|Array|\.reduce\(|\.sort\(/.test(type+source)){
   for(const a of [[1],[3,1,8],[1,3,5,7]]){
    const v=a.reduce((s,n)=>s+n,0),b=[...a].sort((x,y)=>x-y)
    add('Numeric '+name,[/sorted|ordered/i.test(fn.parameters[0].name.getText())?b:a],name==='sum'?v:name==='median'?(b[Math.floor((a.length-1)/2)]+b[Math.floor(a.length/2)])/2:v/a.length)
   }
  }
  if(['uniq','unique','deduplicate'].includes(name)&&/Set|Array|\[\]/.test(source+type)){
   for(const a of [[],[1,1,2],[3,2,3,1]])add('Keep the first occurrence of each item',[a],[...new Set(a)])
  }
  if(['slugify','kebabCase','snakeCase','camelCase','normalizeWhitespace','capitalize'].includes(name)&&/string|replace\(|trim\(|toUpperCase\(/.test(type+source)){
   for(const input of ['two words','  one   two ','First-Second'])add('A second formatting pass should leave the first result unchanged',[input],true,'stable')
  }
 }
 if(arity===2&&['contains','includes'].includes(name)&&/\.includes\(|\.indexOf\(/.test(source)){
  if(/Array|\[\]/.test(type+source))for(const item of ['pear','lime'])add('List membership',[['pear','fig'],item],item==='pear')
  if(/string/.test(type+source)&&!/\[\]|Array/.test(type))for(const item of ['ear','lime'])add('Substring membership',['pear',item],item==='ear')
 }
 if(arity===2&&['chunk','chunkArray'].includes(name)&&/size|length|count/i.test(fn.parameters[1].name.getText())){
  add('Keep the final partial group',[[1,2,3],2],[[1,2],[3]])
  add('Group an empty list',[[],2],[])
 }
 if(arity===3&&['clamp','clampNumber'].includes(name)&&/min|lower/i.test(fn.parameters[1].name.getText())&&/max|upper/i.test(fn.parameters[2].name.getText())){
  for(const n of [-1,0,3,5,6])add('Limit a number to the inclusive range',[n,0,5],Math.min(5,Math.max(0,n)))
 }
 return out
}
function* targets(file){
 if(!/\.[cm]?[jt]sx?$/.test(file.path)||excluded.test(file.path)||file.content.length>150000||!names.test(file.content))return
 const tree=ts.createSourceFile(file.path,file.content,ts.ScriptTarget.Latest,true)
 if(tree.parseDiagnostics.length)return
 function* inspect(fn,name,owner=''){
  if(!fn?.body||!name||!names.test(name)||fn.body.getWidth()>2200||/\b(?:__behavior|subject)\b/.test(fn.body.getText())||fn.modifiers?.some(x=>x.kind===ts.SyntaxKind.AsyncKeyword)||fn.asteriskToken)return
  if(fn.parameters.some(p=>!ts.isIdentifier(p.name)||p.initializer||p.dotDotDotToken))return
  const body=fn.body.getText()
  if(excluded.test(body)||/\b(?:this|super|arguments|try|catch|await|throw|import|require|process|fetch|globalThis|Function|eval|window|navigator|document|Date|random|performance|console|constructor|prototype|__proto__)\b/.test(body))return
  const examples=cases(name,fn)
  if(!examples.length)return
  const params=fn.parameters.map(p=>p.name.text).join(',')
  const src='const subject=('+params+')=>'+body
  // Only published, pinned arithmetic/list helpers are resolved by the host.
  // All calls, including library code, stay inside the disposable guest.
  const imports=tree.statements.filter(n=>ts.isImportDeclaration(n)&&['lodash','lodash-es','big.js','bignumber.js','change-case'].includes(n.moduleSpecifier.text)&&n.importClause&&!n.importClause.isTypeOnly)
  let js=ts.transpileModule(src,{compilerOptions:{target:ts.ScriptTarget.ES2022,removeComments:true}}).outputText
  if(imports.length){
   const prelude=imports.map(n=>'import '+n.importClause.getText()+' from '+JSON.stringify(n.moduleSpecifier.text)+';').join('\n')
   try{
    const bundle=buildSync({stdin:{contents:prelude+'\n'+src+';export {subject}',loader:'ts',resolveDir:import.meta.dirname},bundle:true,format:'iife',globalName:'__behavior',platform:'browser',minify:true,write:false,logLevel:'silent'}).outputFiles[0].text
    if(bundle.length>250000)throw Error()
    js=bundle+';const subject=__behavior.subject;'
   }catch{js='throw Error();'}
  }
  yield {name,owner,line:tree.getLineAndCharacterOfPosition(fn.getStart()).line+1,examples,js}
 }
 for(const n of tree.statements){
  if(!exported(n)&&!ts.isVariableStatement(n)&&!ts.isFunctionDeclaration(n))continue
  if(ts.isFunctionDeclaration(n))yield* inspect(n,n.name?.text)
  if(ts.isVariableStatement(n))for(const v of n.declarationList.declarations){
   if(v.initializer&&(ts.isArrowFunction(v.initializer)||ts.isFunctionExpression(v.initializer)))yield* inspect(v.initializer,v.name.getText())
  }
  if(ts.isClassDeclaration(n))for(const m of n.members)if(ts.isMethodDeclaration(m)&&ts.isIdentifier(m.name)&&!m.modifiers?.length)yield* inspect(m,m.name.text,n.name?.text||'default')
 }
}
function run(engine,js,{mode,args},deadline){
 const vm=engine.newContext()
 let handle
 try{
  vm.runtime.setMemoryLimit(8*1024*1024)
  vm.runtime.setMaxStackSize(256*1024)
  const largeBundle=js.length>32000
  const end=Math.min(Date.now()+(largeBundle?1500:750),deadline)
  const started=process.cpuUsage()
  vm.runtime.setInterruptHandler(()=>{
   const cpu=process.cpuUsage(started)
   return Date.now()>=end||cpu.user+cpu.system>=(largeBundle?600000:200000)
  })
  const code=mode==='query'?'(()=>{const text=subject(...a);if(typeof text!=="string"||text.length>512)throw Error();const pairs=text.replace(/^\\?/, "").split("&").filter(Boolean).map(p=>p.split("=").map(x=>decodeURIComponent(x.replace(/\\+/g," "))));const entries=Object.entries(a[0]);return pairs.length===entries.length&&entries.every(([k,v])=>pairs.some(p=>p.length===2&&p[0]===k&&p[1]===v))})()':mode==='field'?'subject(a[0])(a[1])[a[0]]':mode==='stable'?'(()=>{const first=subject(...a);if(typeof first!=="string"||!first.length)throw Error();return subject(first)===first})()':'subject(...a)'
  const reply=vm.evalCode('(()=>{"use strict";'+js+';return (()=>{const a='+JSON.stringify(args)+';const v='+code+';if(typeof v!=="boolean"&&!(typeof v==="number"&&Number.isFinite(v))&&!Array.isArray(v))throw Error();return JSON.stringify(v)})()})()')
  handle=reply.error||reply.value
  if(reply.error)return {}
  const raw=vm.getString(handle)
  if(raw.length>256)return {}
  const actual=JSON.parse(raw)
  if(Array.isArray(actual)&&!actual.flat(Infinity).every(Number.isFinite))return {}
  return {actual}
 }catch{return {}}
 finally{handle?.dispose();vm.dispose()}
}
export async function behaviorExamples(files,baseline){
 const rows=[],seen=new Set()
 const end=Date.now()+5000
 let limited=false,engine
 const ordered=[...files].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0)
 outer:for(const discover of [targets,interfaceExamples,pluralChecks])for(const file of ordered){
  if(Date.now()>=end){limited=true;break}
  for(const {name,owner,line,examples,js} of discover(file,excluded)){
   engine??=await getQuickJS()
   for(const c of examples){
    if(rows.length>=100||Date.now()>=end){limited=true;break outer}
    const id=createHash('sha256').update(JSON.stringify([file.path,owner,name,c])).digest('hex').slice(0,16)
    if(seen.has(id))continue
    seen.add(id)
    const {actual}=run(engine,js,c,end)
    const status=actual===undefined?'unknown':JSON.stringify(actual)===JSON.stringify(c.expected)?'agrees':'disagrees'
    rows.push({id,site:file.path+':'+line,symbol:name,owner,...c,status,...(actual===undefined?{reason:'Isolated call did not return a supported value'}:{actual})})
   }
  }
 }
 const outcomes=rows.map(({id,status,actual})=>({id,status,...(status!=='unknown'?{fingerprint:createHash('sha256').update(JSON.stringify(actual)).digest('hex').slice(0,16)}:{})}))
 const delta=baseline?compareBehavior(baseline,outcomes):null
 const count=s=>rows.filter(r=>r.status===s).length
 const disagreements=behaviorDisagreements(rows)
 return {outcomes,delta,disagreements,scope:'Generated behavior hypotheses. Confirm the intended rule before changing code. Excluded from project-authored coverage.',limited,completed:rows.length-count('unknown'),agrees:count('agrees'),disagrees:count('disagrees'),unknown:count('unknown'),rows}
}

export function compareBehavior(prior,current){
 const before=new Map(prior.map(c=>[c.id,c])),now=new Map(current.map(c=>[c.id,c]))
 if(before.size!==prior.length||now.size!==current.length)throw Error('Duplicate behavior example ID')
 const delta={changed:[],lost:[],recovered:[],added:[]}
 for(const [id,a] of before){
  const b=now.get(id)
  if(a.status!=='unknown'&&(!b||b.status==='unknown'))delta.lost.push(id)
  else if(b&&b.status!=='unknown'){
   if(a.status==='unknown')delta.recovered.push(id)
   else if(a.fingerprint!==b.fingerprint||a.status!==b.status)delta.changed.push({id,from:a.status,to:b.status})
  }
 }
 for(const [id,b] of now)if(!before.has(id)&&b.status!=='unknown')delta.added.push(id)
 return delta
}

export function behaviorDisagreements(rows){
 const groups=new Map()
 for(const row of rows){
  if(row.status==='unknown')continue
  const key=JSON.stringify([row.symbol,row.args,row.mode,row.rule])
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(row)
 }
 const result=[]
 for(const group of groups.values()){
  if(new Set(group.map(r=>JSON.stringify(r.actual))).size<2)continue
  const {symbol,args,rule}=group[0]
  const observed=group.map(({site,actual})=>({site,actual}))
  const question=symbol==='median'?'For even lists, should each caller use the lower middle, upper middle, or average?':'Should these callers return the same result, or are their rules different?'
  result.push({symbol,args,rule,observed,question,acceptance:'Confirm the intended result for each caller and save this input as a regression case.'})
 }
 return result
}
