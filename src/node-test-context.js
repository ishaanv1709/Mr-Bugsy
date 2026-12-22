import ts from 'typescript'
import {posix} from 'node:path'

function field(obj,name){
 if(!obj||!ts.isObjectLiteralExpression(obj)||obj.properties.some(p=>ts.isSpreadAssignment(p)||p.name&&ts.isComputedPropertyName(p.name)))return
 const hits=obj.properties.filter(p=>p.name?.text===name)
 return hits.length===1&&ts.isPropertyAssignment(hits[0])?hits[0].initializer:undefined
}
function declared(file){
 const s=ts.createSourceFile(file.path,file.content,ts.ScriptTarget.Latest,true)
 if(s.parseDiagnostics.length)return false
 let expr=s.statements.find(ts.isExportAssignment)?.expression
 if(expr&&ts.isCallExpression(expr)&&expr.expression.getText()==='defineConfig')expr=expr.arguments[0]
 const config=field(expr,'test')
 const env=field(config,'environment')
 return !!env&&ts.isStringLiteral(env)&&env.text==='node'&&!['setupFiles','projects','environmentMatchGlobs'].some(key=>field(config,key))
}

export function nodeTests(files){
 const roots=new Map(),packages=new Set(),cache=new Map()
 for(const file of files){
  const dir=posix.dirname(file.path)
  if(posix.basename(file.path)==='package.json')packages.add(dir)
  if(/^vitest\.config\.[cm]?[jt]s$/.test(posix.basename(file.path)))roots.set(dir,!roots.has(dir)&&declared(file))
 }
 return (file,code)=>{
  if(!file||!code.includes('typeof ')||!roots.size||/@(?:vitest|jest)-environment|(?:stubGlobal|defineProperty)\s*\(/.test(file.content))return code
  let dir=posix.dirname(file.path)
  while(!roots.has(dir)){
   if(packages.has(dir)||dir===posix.dirname(dir))return code
   dir=posix.dirname(dir)
  }
  if(!roots.get(dir))return code
  if(!cache.has(code))cache.set(code,absenceChecks(code))
  return cache.get(code)
 }
}

// Fold only typeof checks of unbound browser names. Keep the runtime guards
// on every direct read, including reads inside try/catch.
function absenceChecks(code){
 const s=ts.createSourceFile('guest.js',code,ts.ScriptTarget.Latest,true)
 if(s.parseDiagnostics.length)return code
 const bound=new Set(),checks=[]
 function visit(n){
  if(ts.isIdentifier(n)&&['window','document'].includes(n.text)){
   const p=n.parent
   if(ts.isTypeOfExpression(p))checks.push([n.text,p.getStart(),p.end])
   if(p.name===n||ts.isBindingElement(p)||ts.isBinaryExpression(p)&&p.left===n)bound.add(n.text)
  }
  ts.forEachChild(n,visit)
 }
 visit(s)
 for(const [name,start,end] of checks.reverse())if(!bound.has(name))code=code.slice(0,start)+'"undefined"'+code.slice(end)
 return code
}
