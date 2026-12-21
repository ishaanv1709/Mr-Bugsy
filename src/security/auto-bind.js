import {fixedCases} from './catalog-runtime.js'
import {runtimePlan} from '../runtime-catalog.js'
import {projectExamples} from '../project-examples.js'
import {gates,gateCases} from '../workflow-gate.js'
import {bindProject} from '../bind-project.js'
import {infer,lineModel} from './infer.js'
import ts from 'typescript'
import {scenarios} from './scenarios.js'
import {createHash} from 'node:crypto'
const aliases={
 'price-integrity':['calculateTotal','calculateOrderTotal','computeTotal','calculateTotalCents','lineTotalCents','computeOrderTotal','calculateSubtotal','getTotalCents','subtotalCents'],
 'order-quantity':['isValidQuantity','validateQuantity','isQuantityAllowed'],
 'order-idempotency':['processOrders'],
 'coupon-budget':['countRedemptions'],
 'capacity-model':['simulateQueue','queueCapacity'],
 'hosting-limits':['withinConnectionBudget'],
 'idle-polling':['countPolls'],
 'spend-guard':['withinBudget','canSpend','fitsBudget'],
 'integration-timeouts':['countAttempts','retryCount'],
 'database-capacity':['paginate'],
 'state-recovery':['canCommit'],
 'payment-confirmation':['countDeliveries']
}
const hash=x=>createHash('sha256').update(x).digest('hex')
const camel=id=>id.replace(/-(.)/g,(_,c)=>c.toUpperCase())
function shape(fn,fields,id){
 if(fn.parameters.some(p=>p.dotDotDotToken||p.initializer||p.questionToken))return
 const names=fn.parameters.map(p=>p.name)
 if(names.length===1&&ts.isObjectBindingPattern(names[0])){
  const keys=names[0].elements.map(e=>e.dotDotDotToken?null:(e.propertyName??e.name).getText())
  if(keys.length&&keys.every(k=>fields.includes(k)))return {style:'object'}
 }
 if(!names.length||names.some(n=>!ts.isIdentifier(n)))return
 const keys=names.map(n=>id==="price-integrity"?({qty:"quantity",units:"quantity",unitPriceCents:"catalogCents",unitCents:"catalogCents",priceCents:"catalogCents"}[n.text]??n.text):n.text)
 if(keys.length===1&&['input','params','request','options'].includes(keys[0]))return {style:'object'}
 if(keys.every(k=>fields.includes(k)))return {style:'args',keys}
 if(fields.length===1&&keys.length===1&&['quantity','value','count'].includes(keys[0]))return {style:'args',keys:fields}
}
function candidates(file,add){
 const source=ts.createSourceFile(file.path,file.content,ts.ScriptTarget.Latest,true)
 if(source.parseDiagnostics.length)return
 const fixture=/(^|\/)(fixtures?|mocks?|test-support|test-doubles)\//i.test(file.path)
 function match(name,node,group,exportName){
  const factory=fixture&&node&&ts.isCallExpression(node)
  if(!name||(!factory&&!node?.parameters)||node.asteriskToken)return
  const inferred=factory?null:infer(node)
  for(const [id,tests] of Object.entries(scenarios)){
   const names=fixture?[id,camel(id),'simulate'+camel(id)[0].toUpperCase()+camel(id).slice(1)]:[]
   if(id!==inferred?.[0]&&![...names,...aliases[id]??[]].includes(name))continue
   const call=id===inferred?.[0]?inferred[1]:factory?{style:'object',factory:true}:shape(node,Object.keys(tests[0].input),id)
   if(call)add(id,{path:file.path,line:source.getLineAndCharacterOfPosition(node.getStart()).line+1,
    export:exportName??group??name,member:group?name:undefined,...call,digest:hash(file.content)})
  }
 }
 for(const node of source.statements){
  const defs=ts.isVariableStatement(node)?node.declarationList.declarations.map(d=>[d.name.getText(),d.initializer]):ts.isFunctionDeclaration(node)?[[node.name?.text,node]]:[]
  for(const [name,fn] of defs){
   const model=lineModel(fn)
   if(model&&name)add('price-integrity',{...model,path:file.path,line:source.getLineAndCharacterOfPosition(fn.getStart()).line+1,symbol:name,digest:hash(file.content)})
  }
  if(/\.[jt]sx$/.test(file.path))continue
  if(ts.isExpressionStatement(node)&&ts.isBinaryExpression(node.expression)&&node.expression.operatorToken.kind===ts.SyntaxKind.EqualsToken){
   const m=/^(?:module\.)?exports\.(\w+)$/.exec(node.expression.left.getText())
   if(m)match(m[1],node.expression.right)
  }
  if(!node.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword))continue
  if(node.modifiers.some(m=>m.kind===ts.SyntaxKind.DefaultKeyword)){
    if(ts.isFunctionDeclaration(node)&&node.body)match(node.name?.text,node,undefined,'default')
    continue
  }
  if(ts.isFunctionDeclaration(node)&&node.body)match(node.name?.text,node)
  if(!ts.isVariableStatement(node))continue
  for(const decl of node.declarationList.declarations){
   const init=decl.initializer
   if(!init||!ts.isIdentifier(decl.name))continue
   match(decl.name.text,init)
   if(ts.isObjectLiteralExpression(init))for(const p of init.properties){
    if(!p.name||ts.isComputedPropertyName(p.name))continue
    match(p.name.text,ts.isPropertyAssignment(p)?p.initializer:p,decl.name.text)
   }
  }
 }
}
export function bindings(files){
 const byId=new Map(Object.keys(scenarios).map(id=>[id,[]]))
 for(const file of files){
  if(!/\.(jsx?|mjs|cjs|tsx?)$/.test(file.path)||/\.d\.ts$|(?:^|\/)(?:bugsy-contracts-|node_modules\/)|\.(?:test|spec)\./.test(file.path))continue
  candidates(file,(id,c)=>byId.get(id).push(c))
 }
 const workflows=gates(files)
 for(const gate of workflows)byId.get('build-pipeline').push({...gate,cases:gateCases(gate)})
 const config=files.find(f=>f.path==='vercel.json')
 if(config){
  try{
   const v=JSON.parse(config.content)
   if(v&&typeof v==='object'&&!Array.isArray(v)&&!('routes' in v)&&(!('headers' in v)||Array.isArray(v.headers)&&v.headers.every(h=>h.source==='/(.*)'&&Array.isArray(h.headers)&&!h.has&&!h.missing)))
    byId.get('browser-headers').push({path:'vercel.json',style:'headers',digest:hash(config.content)})
  }catch{}
 }
 const direct=fixedCases(files)
 const items=Array.from(byId,([id,options])=>({id,isolated:direct.ambiguous.includes(id)?'ambiguous':direct.entries.some(c=>c.catalogId===id)?'candidate':'unmatched',status:options.length===1?'matched':options.length?'ambiguous':'unmatched',options}))
 return {executableCatalog:{candidates:runtimePlan(direct.entries),ambiguous:direct.ambiguous},runtime:runtimePlan(projectExamples(files,true).candidates),project:bindProject(files),modeled:items.filter(i=>i.status==='matched'&&['decimal-line','job-needs'].includes(i.options[0].style)).length,partial:items.filter(i=>i.status==='matched'&&i.options[0].partial).length,matched:items.filter(i=>i.status==='matched').length,ambiguous:items.filter(i=>i.status==='ambiguous').length,unmatched:items.filter(i=>i.status==='unmatched').length,items,notice:'Proposed bindings only. Review semantics and imported code before local execution. Unknowns stay untested.'}
}
