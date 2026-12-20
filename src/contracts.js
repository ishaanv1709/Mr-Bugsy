import ts from 'typescript'
import {posix} from 'node:path'
import {createHash} from 'node:crypto'
const digest=s=>createHash('sha256').update(s).digest('hex').slice(0,16)
const location=(file,n)=>file.fileName+':'+(file.getLineAndCharacterOfPosition(n.getStart(file)).line+1)
const visit=(node,fn)=>{fn(node);ts.forEachChild(node,n=>visit(n,fn))}
const method=/^(get|post|delete|patch|put)$/i
export function contracts(files){
 const units=new Map(), pending=[], skipped=[], adapters=[], routes={}, flows=[], features=[]
 for(const {path,content} of files){
  if(!/\.[cm]?[jt]sx?$/.test(path)||units.size>=180||content.length>180000){skipped.push(path);continue}
  if(/(?:^|\/)(tests?|fixtures)\//.test(path)||/\.test\./.test(path))continue
  try{
   const file=ts.createSourceFile(path,content,ts.ScriptTarget.Latest,true)
   if(file.parseDiagnostics.length){skipped.push(path);continue}
   const defs=new Map(),imports=new Map(), exported=new Set()
   units.set(path,{file,defs,imports,exported})
   for(const stmt of file.statements){
    if(ts.isImportDeclaration(stmt)){
     const binding=stmt.importClause?.namedBindings
     if(binding&&ts.isNamedImports(binding))for(const name of binding.elements)imports.set(name.name.text,[stmt.moduleSpecifier.text,name.propertyName?.text||name.name.text])
     continue
    }
    const isExport=stmt.modifiers?.some(x=>x.kind===ts.SyntaxKind.ExportKeyword)
    const list=ts.isVariableStatement(stmt)?stmt.declarationList.declarations:[stmt]
    for(const d of list){
     const fn=ts.isFunctionDeclaration(d)?d:d.initializer
     if(!fn||!ts.isFunctionLike(fn)||!d.name?.text)continue
     const name=d.name.text
     defs.set(name,fn)
     if(isExport){
      exported.add(name)
      if(method.test(name))pending.push({file,route:name.toUpperCase()+' '+path,args:[fn],node:fn})
      if(/^(handle|create|update|list|send|read|accept|remove|move|cancel|approve|invite|apply|retrieve|save|revoke|transfer|issue|archive|publish|restore|submit|assign|redeem|refund|complete|activate|disable|expire|grant|renew|reserve|join|process|share)[A-Z_]/.test(name)){
       features.push({name,at:location(file,fn),transition:name.split(/(?=[A-Z_])/)[0],state:'candidate',signature:digest(fn.getText(file))})
      }
     }
    }
   }
   visit(file,n=>{
    if(!ts.isCallExpression(n)||!ts.isPropertyAccessExpression(n.expression))return
    const verb=n.expression.name.text
    if(!method.test(verb)||!n.arguments.length||!ts.isStringLiteral(n.arguments[0])||!n.arguments[0].text.startsWith('/'))return
    pending.push({file,route:verb.toUpperCase()+' '+n.arguments[0].text,args:n.arguments.slice(1),node:n})
   })
  }catch{skipped.push(path)}
 }
 function resolve(file,name){
  const unit=units.get(file.fileName)
  if(unit.defs.has(name))return [file,unit.defs.get(name)]
  const link=unit.imports.get(name)
  if(!link||!link[0].startsWith('.'))return
  const base=posix.join(posix.dirname(file.fileName),link[0])
  for(const ext of ['','.ts','.js','.mjs','/index.ts','/index.js']){
   const next=units.get(base+ext)
   if(next?.exported.has(link[1]))return [next.file,next.defs.get(link[1])]
  }
 }
 for(const {file,route,args,node} of pending.slice(0,100)){
  const edges=[],seen=new Set(),parts=[node.getText(file)]
  function trace(f,n,from,depth){
   if(!n||seen.has(n)||seen.size>=48||depth>8)return
   seen.add(n)
   if(ts.isIdentifier(n)){
    const ref=resolve(f,n.text)
    if(ref)trace(...ref,from,depth+1)
    else edges.push({from,call:n.text,kind:'unknown'})
    return
   }
   const at=location(f,n)
   edges.push({from,to:at,kind:'resolved declaration'})
   parts.push(n.getText(f))
   visit(n,c=>{
    if(!ts.isCallExpression(c)||edges.length>=100)return
    const expr=c.expression,name=expr.getText(f).slice(0,100)
    const ref=ts.isIdentifier(expr)&&resolve(f,name)
    if(ref){trace(...ref,at,depth+1);return}
    const role=/authorize|permission|requireUser|auth|session/i.test(name)?'access check':/findMany|findFirst|findUnique|query|select|from|insert|save/i.test(name)?'data operation':/enqueue|queue|publish|dispatch/i.test(name)?'async handoff':/storage|bucket|cache|retrieve/i.test(name)?'storage or retrieval':null
    edges.push({from:at,at:location(f,c),call:name,kind:role?'inferred':'unknown',role})
   })
  }
  for(const arg of args)trace(file,arg,route,0)
  routes[route]=digest(JSON.stringify(parts))
  flows.push({route,at:location(file,node),edges,policy:'Database policy and runtime enforcement unknown'})
 }
 const tests=files.map(x=>x.path).filter(p=>/\.test\.|\.spec\.|(?:^|\/)(?:fixtures|tests)\//.test(p)).slice(0,15)
 for(const [path,{exported}] of units){
  const content=files.find(x=>x.path===path).content
  const stack=/next\/|(?:^|\n|\/)route\.[cm]?[jt]s$/.test(content+'\n'+path)?'Next.js':/express|router\./.test(content)?'Express':/supabase/i.test(content)?'Supabase':/fastify/i.test(content)?'Fastify':null
  if(!stack)continue
  const names=[...exported].filter(n=>/^[A-Za-z_$][\w$]*$/.test(n))
  const spec=JSON.stringify('./'+path)
  const diff=names.length&&/^[\w./-]+$/.test(path)&&!path.split('/').includes('..')?
   ['--- /dev/null','+++ b/bugsy-handler.mjs','@@ -0,0 +1,3 @@','+import * as app from '+spec,
   '+export const handlers = {'+names.map(n=>JSON.stringify(n)+': app.'+n).join(', ')+'}',
   '+export async function exercise(name, ...syntheticArgs) { if (!Object.hasOwn(handlers,name)) throw Error("Unknown binding"); return handlers[name](...syntheticArgs) }'].join('\n'):null
  adapters.push({stack,path,names,diff,status:diff?'review required':'unknown',fixtures:tests,warning:'Check imports and inject isolated test dependencies before local use. No module was executed.'})
 }
 return {flows,features:features.slice(0,120),routes,adapters:adapters.slice(0,12),limits:{unsupportedOrSkipped:skipped.slice(0,30),skippedCount:skipped.length,partial:pending.length>100||features.length>120,method:'Bounded JS/TS syntax and named import graph. Dynamic dispatch, middleware effects, identity and policy enforcement remain unverified.'}}
}
