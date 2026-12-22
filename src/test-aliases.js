import ts from 'typescript'
import {posix as path} from 'node:path'

// Read only literal resolve.alias declarations. Configuration programs never execute.
function aliases(file){
 const source=ts.createSourceFile(file.path,file.content,ts.ScriptTarget.Latest,true)
 const out=new Map()
 if(source.parseDiagnostics.length)return out
 const prop=(node,key)=>node&&ts.isObjectLiteralExpression(node)?node.properties.find(p=>ts.isPropertyAssignment(p)&&p.name.text===key)?.initializer:null
 const statement=source.statements.find(ts.isExportAssignment)
 let config=statement?.expression
 if(config&&ts.isCallExpression(config)&&config.expression.getText()==='defineConfig')config=config.arguments[0]
 const value=prop(prop(config,'resolve'),'alias')
 if(!value)return out
 function add(name,target){
  if(!/^[@~][\w-]*$/.test(name)||!target)return
  let raw
  if(ts.isCallExpression(target)&&/^path\.(resolve|join)$/.test(target.expression.getText())&&target.arguments.length===2){
   const [dir,rel]=target.arguments
   if(['__dirname','import.meta.dirname','path.dirname(fileURLToPath(import.meta.url))'].includes(dir.getText())&&ts.isStringLiteral(rel))raw=rel.text
  }
  if(ts.isCallExpression(target)&&target.expression.getText()==='fileURLToPath'&&target.arguments.length===1){
   const url=target.arguments[0]
   if(ts.isNewExpression(url)&&url.expression.getText()==='URL'&&url.arguments?.length===2&&url.arguments[1].getText()==='import.meta.url'&&ts.isStringLiteral(url.arguments[0]))raw=url.arguments[0].text
  }
  out.set(name,raw&&/^(?:\.\/)?[\w-]+(?:\/[\w-]+)*\/?$/.test(raw)&&!out.has(name)?raw:null)
 }
 if(ts.isArrayLiteralExpression(value)){
  for(const entry of value.elements){
   const find=prop(entry,'find')
   if(find&&ts.isStringLiteral(find))add(find.text,prop(entry,'replacement'))
  }
 }else if(ts.isObjectLiteralExpression(value)){
  for(const p of value.properties)if(ts.isPropertyAssignment(p))add(p.name.text,p.initializer)
 }
 return out
}

export function testAliases(files,locate){
 const configs=new Map(),boundaries=new Set()
 for(const file of files){
  const dir=path.dirname(file.path)
  if(path.basename(file.path)==='package.json')boundaries.add(dir)
  if(!/^(?:vite|vitest)\.config\.[cm]?[jt]s$/.test(path.basename(file.path)))continue
  const rank=path.basename(file.path).startsWith('vitest.')?2:1
  const prev=configs.get(dir)
  if(!prev||prev.rank<=rank)configs.set(dir,{rank,paths:prev?.rank===rank?new Map():aliases(file)})
 }
 return (from,spec)=>{
  if(!/^[@~][\w-]*\/[\w./-]+$/.test(spec)||spec.split('/').some(p=>!p||p==='.'||p==='..'))return
  let dir=path.dirname(from)
  while(!configs.has(dir)){
   if(boundaries.has(dir)||dir===path.dirname(dir))return
   dir=path.dirname(dir)
  }
  const [prefix,...parts]=spec.split('/')
  const paths=configs.get(dir).paths
  if(!paths.has(prefix))return
  const root=paths.get(prefix)
  if(!root)return []
  const target=path.join(dir,root,...parts)
  return locate(from,'./'+path.relative(path.dirname(from),target))??[]
 }
}
